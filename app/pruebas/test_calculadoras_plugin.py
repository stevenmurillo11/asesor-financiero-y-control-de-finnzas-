"""Pruebas de las tres calculadoras del plugin (scripts de bash), con datos inventados.

- estado-mes.sh: cómo va el mes frente al presupuesto.
- chequeo-pendiente.sh: qué días faltan por registrar en el chequeo diario.
- resumen-movimientos.sh: las sumas por mes y categoría de los extractos.

Correr: python3 -m unittest discover -s app/pruebas -p 'test_*.py'
ASESOR_PLUGIN=/ruta/al/plugin prueba otra copia del plugin.
"""
import os
import pathlib
import subprocess
import tempfile
import unittest

RAIZ = pathlib.Path(__file__).resolve().parents[2]
PLUGIN = pathlib.Path(os.environ.get('ASESOR_PLUGIN') or RAIZ / 'plugins' / 'asesor-financiero').resolve()
ESTADO = PLUGIN / 'skills' / 'registro' / 'scripts' / 'estado-mes.sh'
CHEQUEO = PLUGIN / 'skills' / 'chequeo-diario' / 'scripts' / 'chequeo-pendiente.sh'
RESUMEN = PLUGIN / 'skills' / 'extractos' / 'scripts' / 'resumen-movimientos.sh'


def correr(script, *args, env=None):
    e = {'PATH': os.environ.get('PATH', '/usr/bin:/bin'), 'HOME': os.environ.get('HOME', '/tmp')}
    e.update(env or {})
    return subprocess.run(['bash', str(script), *map(str, args)], capture_output=True, text=True, env=e, timeout=30)


def datos(linea):
    """'nivel=bien pct=67 ...' -> {'nivel': 'bien', 'pct': '67', ...}"""
    return dict(par.split('=', 1) for par in linea.split())


class EstadoMes(unittest.TestCase):
    """Margen de $600 para el día a día: Mercado $400 y Restaurantes $200; el arriendo es fijo."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.mf = pathlib.Path(self.tmp.name)
        (self.mf / 'registro').mkdir()
        (self.mf / 'limites.csv').write_text(
            '# simbolo=$\n# miles=,\n# inicio=1\n# ingreso=3000\n'
            'categoria;bloque;tipo;limite\n'
            'Mercado;necesidades;variable;400\nRestaurantes;gustos;variable;200\nArriendo;necesidades;fijo;1000\n',
            encoding='utf-8')

    def tearDown(self):
        self.tmp.cleanup()

    def registrar(self, *filas):
        (self.mf / 'registro' / '2026-12.csv').write_text(
            'fecha;descripcion;monto;tipo;categoria;cuenta;fuente;ref\n'
            '2026-12-01;Arriendo;1000;gasto;Arriendo;Cuenta;chat;\n'
            + ''.join(f'{f};Cuenta;chat;\n' for f in filas), encoding='utf-8')

    def corto(self):
        r = correr(ESTADO, self.mf, '2026-12-10', '--corto')
        self.assertEqual(r.returncode, 0, r.stderr)
        linea, frase = r.stdout.rstrip('\n').split('\n')
        return datos(linea), frase

    def test_el_nivel_sube_con_lo_gastado(self):
        for gasto, nivel in ((300, 'bien'), (420, 'atencion'), (480, 'cuidado'), (600, 'pasado')):
            with self.subTest(gasto=gasto):
                self.registrar(f'2026-12-02;Supermercado;{gasto};gasto;Mercado')
                d, _ = self.corto()
                self.assertEqual(d['nivel'], nivel)

    def test_lo_fijo_no_cuenta_para_el_margen(self):
        self.registrar('2026-12-02;Supermercado;150;gasto;Mercado')
        d, frase = self.corto()
        self.assertEqual(d['pct'], '25')
        self.assertEqual(d['queda'], '450.00')
        self.assertIn('llevas $150 de $600', frase)

    def test_un_pago_de_tarjeta_excluido_no_es_gasto(self):
        self.registrar('2026-12-02;Supermercado;150;gasto;Mercado', '2026-12-03;Pago tarjeta;500;excluido;Mercado')
        d, _ = self.corto()
        self.assertEqual(d['queda'], '450.00')

    def test_una_devolucion_resta(self):
        self.registrar('2026-12-02;Supermercado;150;gasto;Mercado', '2026-12-04;Devolución;-50;gasto;Mercado')
        d, _ = self.corto()
        self.assertEqual(d['queda'], '500.00')

    def test_dice_que_categoria_se_paso_y_por_cuanto(self):
        self.registrar('2026-12-05;Pizzería;250;gasto;Restaurantes')
        d, frase = self.corto()
        self.assertEqual(d['pasadas'], '1')
        self.assertIn('Restaurantes (+$50)', frase)

    def test_cuenta_los_dias_sin_registrar(self):
        self.registrar('2026-12-05;Pizzería;20;gasto;Restaurantes')
        d, _ = self.corto()
        self.assertEqual((d['ultimo'], d['dias_sin_registro'], d['dia'], d['dias']), ('2026-12-05', '5', '10', '31'))

    def test_sin_registro_todavia_no_falla(self):
        d, _ = self.corto()
        self.assertEqual((d['nivel'], d['pct']), ('bien', '0'))

    def test_sin_carpeta_o_sin_limites_explica_y_sale_con_error(self):
        r = correr(ESTADO, self.mf / 'no-existe')
        self.assertEqual(r.returncode, 1)
        self.assertIn('Uso:', r.stderr)
        (self.mf / 'limites.csv').unlink()
        r = correr(ESTADO, self.mf)
        self.assertEqual(r.returncode, 2)
        self.assertIn('límites', r.stderr)


class ChequeoPendiente(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.mf = pathlib.Path(self.tmp.name)
        (self.mf / 'registro').mkdir()
        (self.mf / 'perfil.md').write_text(
            '# Perfil\n\n## Preferencias del asesor\n- Chequeo diario: 21:00 (America/Bogota), todos los días\n',
            encoding='utf-8')
        self.chequeos('# desde=2026-12-07\n- 2026-12-07: sin gastos.\n- 2026-12-08 a 2026-12-09: 2 gastos.\n')

    def tearDown(self):
        self.tmp.cleanup()

    def chequeos(self, texto):
        (self.mf / 'registro' / 'chequeos.md').write_text(texto, encoding='utf-8')

    def a_las(self, ahora):
        r = correr(CHEQUEO, self.mf, env={'ASESOR_AHORA': ahora})
        self.assertEqual(r.returncode, 0, r.stderr)
        linea, frase = r.stdout.rstrip('\n').split('\n')
        return datos(linea), frase

    def test_antes_de_la_hora_hoy_no_falta(self):
        d, frase = self.a_las('2026-12-10 20:00')
        self.assertEqual((d['pendiente'], d['faltan'], d['hoy_falta']), ('no', '0', 'no'))
        self.assertIn('No falta ningún día', frase)

    def test_despues_de_la_hora_hoy_falta(self):
        d, _ = self.a_las('2026-12-10 21:30')
        self.assertEqual((d['pendiente'], d['faltan'], d['dias']), ('si', '1', '2026-12-10'))

    def test_ningun_dia_se_olvida(self):
        d, frase = self.a_las('2026-12-12 22:00')
        self.assertEqual((d['faltan'], d['dias'], d['ayer_falta']), ('3', '2026-12-10..2026-12-12', 'si'))
        self.assertIn('faltan 3 días: 2026-12-10 a 2026-12-12', frase)

    def test_un_dia_pendiente_sigue_faltando(self):
        self.chequeos('# desde=2026-12-07\n- 2026-12-07 a 2026-12-09: sin gastos.\n- 2026-12-10: pendiente: espera el extracto.\n')
        d, _ = self.a_las('2026-12-10 22:00')
        self.assertEqual((d['faltan'], d['esperan_datos']), ('1', '1'))

    def test_sin_chequeo_en_el_perfil(self):
        (self.mf / 'perfil.md').write_text('# Perfil\n', encoding='utf-8')
        r = correr(CHEQUEO, self.mf, env={'ASESOR_AHORA': '2026-12-10 22:00'})
        self.assertEqual(r.stdout.split('\n')[0], 'configurado=no')


class ResumenMovimientos(unittest.TestCase):
    CSV = ('fecha;mes;descripcion;monto;tipo;categoria;cuenta\n'
           '2026-08-01;2026-08;Sueldo;1000;ingreso;Ingreso;Cuenta\n'
           '2026-08-03;2026-08;Mercado;200;gasto;Mercado;Cuenta\n'
           '2026-08-09;2026-08;Devolución mercado;-50;gasto;Mercado;Cuenta\n'
           '2026-08-10;2026-08;Cuota moto;100;cuota;Deudas;Cuenta\n'
           '2026-08-15;2026-08;Ahorro;80;ahorro;Ahorro;Cuenta\n'
           '2026-08-20;2026-08;Pago tarjeta;300;excluido;Pagos;Cuenta\n'
           '2026-09-01;2026-09;Sueldo;1000;ingreso;Ingreso;Cuenta\n'
           '2026-09-05;2026-09;Restaurante;120;gasto;Comida fuera;Cuenta\n'
           '2026-10-01;2026-10;Sueldo;1000;ingreso;Ingreso;Cuenta\n')

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.csv = pathlib.Path(self.tmp.name) / 'movimientos.csv'
        self.csv.write_text(self.CSV, encoding='utf-8')

    def tearDown(self):
        self.tmp.cleanup()

    def resumen(self, *args):
        r = correr(RESUMEN, self.csv, *args)
        self.assertEqual(r.returncode, 0, r.stderr)
        return r.stdout

    def test_suma_cada_mes_con_devoluciones_y_sin_los_no_contados(self):
        t = self.resumen()
        self.assertIn('| 2026-08 | $1,000 | $150 | $100 | $80 | $670 |', t)
        self.assertIn('| 2026-09 | $1,000 | $120 | $0 | $0 | $880 |', t)
        self.assertIn('| **Promedio mensual** | **$1,000** | **$90** | **$33** | **$27** | **$850** |', t)
        self.assertIn('| Pagos | $300 |', t)

    def test_un_rango_deja_fuera_los_meses_incompletos(self):
        t = self.resumen(',', '$', '2026-09', '2026-09')
        self.assertIn('- Meses: 1 (2026-09 a 2026-09)', t)
        self.assertIn('7 movimientos de 2026-08, 2026-10', t)
        self.assertNotIn('| 2026-08 |', t)

    def test_otro_separador_y_otra_moneda(self):
        self.assertIn('| 2026-08 | 1.000 | 150 |', self.resumen('.', ''))

    def test_un_mes_mal_escrito_se_rechaza(self):
        r = correr(RESUMEN, self.csv, ',', '$', '2026-9')
        self.assertEqual(r.returncode, 1)
        self.assertIn('AAAA-MM', r.stderr)


if __name__ == '__main__':
    unittest.main()
