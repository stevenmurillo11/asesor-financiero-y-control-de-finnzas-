"""Pruebas de skills/app-celular/scripts/plan-a-app.py (el plugin) con los perfiles ficticios de ejemplos/.

Correr: python3 -m unittest discover -s app/pruebas -p 'test_*.py'
"""
import importlib.util
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = RAIZ / 'plugins' / 'asesor-financiero' / 'skills' / 'app-celular' / 'scripts' / 'plan-a-app.py'
LUIS = RAIZ / 'ejemplos' / 'luis' / 'perfil.md'
VALERIA = RAIZ / 'ejemplos' / 'valeria' / 'perfil.md'
HOY = '2026-12-11'


def modulo():
    spec = importlib.util.spec_from_file_location('plan_a_app', SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Luis(unittest.TestCase):
    def setUp(self):
        self.plan = modulo().armar(LUIS.read_text(encoding='utf-8'), HOY)

    def test_ahorro_y_hogar(self):
        self.assertEqual(self.plan['ahorro'], 5000)
        self.assertEqual(self.plan['ahorroFecha'], HOY)
        self.assertIs(self.plan['dependientes'], False)
        self.assertIsNone(self.plan['otroIngreso'])  # su perfil no tiene la línea
        self.assertEqual(self.plan['perfil'], 'conservador')
        self.assertEqual(self.plan['fuente'], 'asesor')
        self.assertEqual(self.plan['actualizado'], HOY)
        self.assertNotIn('bloques', self.plan)

    def test_deudas(self):
        self.assertEqual(self.plan['deudas'], [
            {'id': 'a1', 'nombre': 'Tarjeta de crédito', 'tipo': 'tarjeta', 'saldo': 15000, 'cuota': 1200, 'tasa': 60, 'pagaTotal': False, 'fecha': HOY},
            {'id': 'a2', 'nombre': 'Crédito Coppel', 'tipo': 'consumo', 'saldo': 4000, 'cuota': 500, 'tasa': None, 'pagaTotal': None, 'fecha': HOY},
        ])


class Valeria(unittest.TestCase):
    def setUp(self):
        self.plan = modulo().armar(VALERIA.read_text(encoding='utf-8'), HOY)

    def test_miles_con_punto_y_tasa_con_coma(self):
        self.assertEqual(self.plan['ahorro'], 4310209)
        d = self.plan['deudas']
        self.assertEqual([x['nombre'] for x in d], ['Tarjeta de crédito Cóndor Visa', 'Crédito de libre inversión'])
        self.assertEqual((d[0]['saldo'], d[0]['cuota'], d[0]['tasa'], d[0]['pagaTotal']), (3447570, 293000, 27.4, False))
        self.assertEqual((d[1]['tipo'], d[1]['tasa']), ('consumo', None))

    def test_perfil_pendiente_es_null(self):
        self.assertIsNone(self.plan['perfil'])


class Casos(unittest.TestCase):
    def test_hogar_y_deudas_varias(self):
        perfil = """# Perfil financiero
## Ubicación y moneda
- Moneda: USD ($)
- Formato de números: coma para miles, punto para decimales
## Hogar
- Dependientes: su hermano (le paga el colegio)
- Otros ingresos en el hogar: no
## Deudas
| Tipo | Saldo | Cuota mensual | Tasa anual | ¿Cara? |
|---|---|---|---|---|
| Préstamo del carro | $15,200.50 | $410 | 6.9% | no |
| Tarjeta de crédito (paga el total) | $800 | $800 | 24% | no |
| Préstamo de un familiar | $1,000 | $100 | 0% | sí |
| Hipoteca | desconocido | $1,200 | 2% mensual | no |
## Ahorros e inversiones actuales
- Total disponible para emergencias: desconocido
## Perfil de inversión
- Perfil: arriesgado
"""
        p = modulo().armar(perfil, HOY)
        self.assertIs(p['dependientes'], True)
        self.assertIs(p['otroIngreso'], False)
        self.assertIsNone(p['ahorro'])
        self.assertIsNone(p['ahorroFecha'])
        self.assertEqual(p['perfil'], 'arriesgado')
        self.assertEqual([(d['tipo'], d['saldo'], d['tasa'], d['pagaTotal']) for d in p['deudas']],
                         [('vehiculo', 15200.5, 6.9, None), ('tarjeta', 800, 24, True), ('informal', 1000, 0, None)])

    def test_sin_es_no(self):
        perfil = "## Hogar\n- Dependientes: sin dependientes\n- Otros ingresos en el hogar: sin otros ingresos\n"
        p = modulo().armar(perfil, HOY)
        self.assertIs(p['dependientes'], False)
        self.assertIs(p['otroIngreso'], False)

    def test_sin_deudas(self):
        perfil = "## Deudas\n| Tipo | Saldo | Cuota mensual | Tasa anual | ¿Cara? |\n|---|---|---|---|---|\n| ninguna | | | | |\n"
        self.assertEqual(modulo().armar(perfil, HOY)['deudas'], [])

    def test_bloques_desde_limites_y_linea_de_comandos(self):
        limites = "# miles=.\ncategoria;bloque;tipo;limite\nMercado;necesidad;variable;450000\nComida fuera y domicilios;gusto;variable;260000\nGastos del año o únicos;apartado;anual;71000\nRaro;otro;variable;1\n"
        with tempfile.TemporaryDirectory() as d:
            ruta = pathlib.Path(d) / 'limites.csv'
            ruta.write_text(limites, encoding='utf-8')
            r = subprocess.run([sys.executable, str(SCRIPT), str(LUIS), '--hoy', HOY, '--limites', str(ruta)], capture_output=True, text=True, check=True)
        p = json.loads(r.stdout)
        self.assertEqual(p['bloques'], {'mercado': 'necesidad', 'comida-fuera-y-domicilios': 'gusto', 'gastos-del-ano-o-unicos': 'apartado'})
        self.assertEqual(p['perfil'], 'conservador')


if __name__ == '__main__':
    unittest.main()
