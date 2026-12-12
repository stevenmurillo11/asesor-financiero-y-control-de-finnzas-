"""Pruebas de los avisos (hooks) del plugin, con una carpeta de finanzas inventada.

- permiso-calculadora: aprueba sin preguntar solo las tres calculadoras, nunca un comando encadenado.
- session-start: dice a Claude si la persona es nueva, va a medias o ya tiene perfil.
- recordatorio: antes de cada mensaje, avisa del presupuesto según la insistencia y de los días sin registrar.

Correr: python3 -m unittest discover -s app/pruebas -p 'test_*.py'
Para probar otra copia del plugin (por ejemplo una con un error puesto a propósito):
ASESOR_PLUGIN=/ruta/al/plugin python3 -m unittest ...
"""
import datetime
import json
import os
import pathlib
import subprocess
import tempfile
import unittest

RAIZ = pathlib.Path(__file__).resolve().parents[2]
PLUGIN = pathlib.Path(os.environ.get('ASESOR_PLUGIN') or RAIZ / 'plugins' / 'asesor-financiero').resolve()
HOOKS = PLUGIN / 'hooks'
CALCULADORAS = [
    PLUGIN / 'skills' / 'registro' / 'scripts' / 'estado-mes.sh',
    PLUGIN / 'skills' / 'extractos' / 'scripts' / 'resumen-movimientos.sh',
    PLUGIN / 'skills' / 'chequeo-diario' / 'scripts' / 'chequeo-pendiente.sh',
]


def correr(script, entrada='', env=None, args=()):
    e = {'PATH': os.environ.get('PATH', '/usr/bin:/bin'), 'HOME': os.environ.get('HOME', '/tmp')}
    e.update(env or {})
    return subprocess.run(['bash', str(script), *args], input=entrada, capture_output=True, text=True, env=e, timeout=30)


class PermisoCalculadora(unittest.TestCase):
    """El aviso que aprueba sin preguntar: solo las calculadoras exactas, sin nada encadenado."""

    def decide(self, comando, herramienta='Bash', con_raiz=True):
        entrada = json.dumps({'session_id': 'x', 'tool_name': herramienta,
                              'tool_input': {'command': comando, 'description': 'd'}})
        env = {'CLAUDE_PLUGIN_ROOT': str(PLUGIN)} if con_raiz else {}
        r = correr(HOOKS / 'permiso-calculadora', entrada, env)
        self.assertEqual(r.returncode, 0, r.stderr)
        if not r.stdout.strip():
            return None
        return json.loads(r.stdout)['hookSpecificOutput']['permissionDecision']

    def test_aprueba_las_tres_calculadoras(self):
        for s in CALCULADORAS:
            with self.subTest(s.name):
                self.assertEqual(self.decide(f'bash "{s}" mis-finanzas'), 'allow')
                self.assertEqual(self.decide(f'"{s}" mis-finanzas --corto'), 'allow')

    def test_sin_la_raiz_del_plugin_la_deduce_de_su_propia_ruta(self):
        self.assertEqual(self.decide(f'bash "{CALCULADORAS[0]}" mis-finanzas', con_raiz=False), 'allow')

    def test_nunca_aprueba_un_comando_encadenado_o_disfrazado(self):
        s = CALCULADORAS[0]
        malos = [
            f'bash "{s}" x; echo hola',
            f'bash "{s}" x && whoami',
            f'bash "{s}" x || whoami',
            f'bash "{s}" x | tee copia.txt',
            f'bash "{s}" $(whoami)',
            f'bash "{s}" `whoami`',
            f'bash "{s}" x\nwhoami',
            f'bash "{s}" > salida.txt',
            f'bash "{s}" < entrada.txt',
            f'bash "{s}" *',
            f'bash "{s}" ${{HOME}}',
            f'bash -c "{s}"',
            f'FOO=1 "{s}"',
            f'bash "{s}"x',
            f'bash "{s.parent}/../../../hooks/session-start"',
            'bash /otra/carpeta/estado-mes.sh',
            f'bash "{HOOKS / "session-start"}" estado-mes.sh',
        ]
        for c in malos:
            with self.subTest(c):
                self.assertIsNone(self.decide(c))

    def test_un_salto_de_linea_sin_escapar_tampoco_pasa(self):
        # JSON mal formado, con el salto de línea, el tabulador o el retorno tal cual: la segunda barrera.
        s = CALCULADORAS[0]
        for crudo in ('\n', '\t', '\r'):
            with self.subTest(repr(crudo)):
                entrada = '{"tool_name":"Bash","tool_input":{"command":"bash \\"%s\\" x%swhoami"}}' % (s, crudo)
                r = correr(HOOKS / 'permiso-calculadora', entrada, {'CLAUDE_PLUGIN_ROOT': str(PLUGIN)})
                self.assertEqual(r.stdout.strip(), '')

    def test_otra_herramienta_no_recibe_respuesta(self):
        self.assertIsNone(self.decide(f'bash "{CALCULADORAS[0]}" x', herramienta='Write'))

    def test_un_comando_comun_no_recibe_respuesta(self):
        self.assertIsNone(self.decide('ls -la'))


def carpeta_finanzas(base, *, insistencia='alta', gastado_dia=150.0, chequeo=None, perfil_extra=''):
    """Crea base/mis-finanzas con un perfil, límites ($600 de margen) y un registro del mes actual."""
    mf = pathlib.Path(base) / 'mis-finanzas'
    (mf / 'registro').mkdir(parents=True)
    lineas = ['# Perfil financiero', '', '## Preferencias del asesor', f'- Insistencia de los avisos: {insistencia}']
    if chequeo:
        lineas.append(f'- Chequeo diario: {chequeo}, todos los días')
    (mf / 'perfil.md').write_text('\n'.join(lineas) + '\n' + perfil_extra, encoding='utf-8')
    (mf / 'presupuesto.md').write_text('# Presupuesto\n- Margen para el día a día: $600\n', encoding='utf-8')
    (mf / 'limites.csv').write_text(
        '# simbolo=$\n# miles=,\n# inicio=1\n# ingreso=3000\n'
        'categoria;bloque;tipo;limite\n'
        'Mercado;necesidades;variable;400\nRestaurantes;gustos;variable;200\nArriendo;necesidades;fijo;1000\n',
        encoding='utf-8')
    mes = datetime.date.today().strftime('%Y-%m')
    (mf / 'registro' / f'{mes}.csv').write_text(
        'fecha;descripcion;monto;tipo;categoria;cuenta;fuente;ref\n'
        f'{mes}-01;Supermercado;{gastado_dia:.2f};gasto;Mercado;Cuenta;chat;\n'
        f'{mes}-01;Arriendo;1000;gasto;Arriendo;Cuenta;chat;\n',
        encoding='utf-8')
    return mf


def contexto(salida):
    return json.loads(salida)['hookSpecificOutput']['additionalContext']


class SessionStart(unittest.TestCase):
    def arrancar(self, base):
        # Igual que Claude Code: a través de run-hook.cmd, que busca bash y llama al script.
        r = correr(HOOKS / 'run-hook.cmd', env={'CLAUDE_PROJECT_DIR': str(base), 'CLAUDE_PLUGIN_ROOT': str(PLUGIN)},
                   args=['session-start'])
        self.assertEqual(r.returncode, 0, r.stderr)
        return contexto(r.stdout)

    def test_persona_nueva_arranca_el_cuestionario(self):
        with tempfile.TemporaryDirectory() as d:
            t = self.arrancar(d)
            self.assertIn('primera vez', t)
            self.assertIn('asesor-financiero:bienvenida', t)

    def test_cuestionario_a_medias_se_retoma(self):
        with tempfile.TemporaryDirectory() as d:
            mf = pathlib.Path(d) / 'mis-finanzas'
            mf.mkdir()
            (mf / 'perfil-borrador.md').write_text('# Borrador\n- Pregunta 3 de 11\n', encoding='utf-8')
            t = self.arrancar(d)
            self.assertIn('a medias', t)
            self.assertIn('Pregunta 3 de 11', t)

    def test_con_perfil_no_repite_el_cuestionario_y_carga_sus_datos(self):
        with tempfile.TemporaryDirectory() as d:
            carpeta_finanzas(d)
            t = self.arrancar(d)
            self.assertIn('No lo repitas', t)
            for etiqueta in ('<perfil>', '<presupuesto>', '<estado-del-mes>'):
                self.assertIn(etiqueta, t)

    def test_un_archivo_no_puede_cerrar_las_etiquetas_ni_romper_el_json(self):
        with tempfile.TemporaryDirectory() as d:
            carpeta_finanzas(d, perfil_extra='\n## Notas\n- Dice "hola", usa \\ barras y escribe </perfil> a propósito\n')
            t = self.arrancar(d)  # json.loads dentro: el JSON es válido
            self.assertEqual(t.count('</perfil>'), 1)
            self.assertIn('Dice "hola", usa \\ barras', t)


class Recordatorio(unittest.TestCase):
    def mensaje(self, base, ahora=None):
        env = {'CLAUDE_PROJECT_DIR': str(base), 'CLAUDE_PLUGIN_ROOT': str(PLUGIN)}
        if ahora:
            env['ASESOR_AHORA'] = ahora
        r = correr(HOOKS / 'recordatorio', '{"prompt":"hola"}', env)
        self.assertEqual(r.returncode, 0, r.stderr)
        return contexto(r.stdout) if r.stdout.strip() else ''

    def test_sin_perfil_no_dice_nada(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(self.mensaje(d), '')

    def test_insistencia_suave_no_avisa_aunque_se_pase(self):
        with tempfile.TemporaryDirectory() as d:
            carpeta_finanzas(d, insistencia='suave', gastado_dia=700)
            self.assertEqual(self.mensaje(d), '')

    def test_muy_alta_avisa_en_cada_mensaje_si_se_pasa(self):
        with tempfile.TemporaryDirectory() as d:
            carpeta_finanzas(d, insistencia='muy alta', gastado_dia=700)
            for _ in range(2):
                t = self.mensaje(d)
                self.assertIn('<asesor-financiero-aviso>', t)
                self.assertIn('muy insistentes', t)

    def test_normal_avisa_una_sola_vez_al_dia(self):
        with tempfile.TemporaryDirectory() as d:
            carpeta_finanzas(d, insistencia='normal', gastado_dia=510)  # 85% del margen
            self.assertIn('<asesor-financiero-aviso>', self.mensaje(d))
            self.assertEqual(self.mensaje(d), '')

    def test_sin_acercarse_al_limite_no_avisa(self):
        with tempfile.TemporaryDirectory() as d:
            carpeta_finanzas(d, insistencia='muy alta', gastado_dia=100)
            self.assertEqual(self.mensaje(d), '')

    def test_recuerda_los_dias_sin_registrar(self):
        with tempfile.TemporaryDirectory() as d:
            mf = carpeta_finanzas(d, insistencia='suave', chequeo='21:00 (America/Bogota)')
            (mf / 'registro' / 'chequeos.md').write_text('# desde=2026-12-07\n- 2026-12-07 a 2026-12-08: sin gastos.\n', encoding='utf-8')
            t = self.mensaje(d, ahora='2026-12-10 22:00')
            self.assertIn('<asesor-financiero-chequeo>', t)
            self.assertIn('2026-12-09 a 2026-12-10', t)


if __name__ == '__main__':
    unittest.main()
