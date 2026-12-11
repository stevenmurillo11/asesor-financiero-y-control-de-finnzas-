"""Pruebas de skills/app-celular/scripts/presupuesto-a-app.py (el plugin) con el limites.csv de ejemplo.

Correr: python3 -m unittest discover -s app/pruebas -p 'test_*.py'
"""
import importlib.util
import json
import pathlib
import subprocess
import sys
import unittest

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = RAIZ / 'plugins' / 'asesor-financiero' / 'skills' / 'app-celular' / 'scripts' / 'presupuesto-a-app.py'

LIMITES = """# asesor-financiero: limites v1
# simbolo=$
# miles=.
# inicio=1
# ingreso=3200000
categoria;bloque;tipo;limite
Arriendo;necesidad;fijo;900000
Servicios;necesidad;fijo;120000
Internet y celular;necesidad;fijo;90000
Tarjeta de crédito;necesidad;cuota;250000
Mercado;necesidad;variable;450000
Transporte;necesidad;variable;200000
Streaming;gusto;fijo;45000
Comida fuera y domicilios;gusto;variable;260000
Salidas y entretenimiento;gusto;variable;175000
Gastos del año o únicos;apartado;anual;71000
"""


def modulo():
    spec = importlib.util.spec_from_file_location('presupuesto_a_app', SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Categorias(unittest.TestCase):
    def setUp(self):
        self.doc = modulo().armar(LIMITES, 'COP', '2026-12-10')
        self.por_id = {c['id']: c for c in self.doc['categorias']}

    def test_fijo_y_variable(self):
        self.assertEqual(self.por_id['arriendo'], {'id': 'arriendo', 'nombre': 'Arriendo', 'limite': 900000, 'clase': 'fijo', 'bloque': 'necesidad'})
        self.assertEqual(self.por_id['mercado']['clase'], 'dia')

    def test_bloque_de_cada_categoria(self):
        self.assertEqual(self.por_id['streaming']['bloque'], 'gusto')
        self.assertEqual(self.por_id['gastos-del-ano-o-unicos']['bloque'], 'apartado')

    def test_cuota_y_anual_son_fijos_e_ids_sin_tildes(self):
        self.assertEqual(self.por_id['tarjeta-de-credito']['clase'], 'fijo')
        self.assertEqual(self.por_id['gastos-del-ano-o-unicos']['clase'], 'fijo')
        self.assertEqual(len(self.doc['categorias']), 10)

    def test_documento(self):
        self.assertEqual(self.doc['moneda'], 'COP')
        self.assertEqual(self.doc['inicio'], '2026-12-10')
        self.assertEqual(self.doc['origen'], 'asesor')
        self.assertEqual(self.doc['insistencia'], 'normal')
        self.assertEqual(self.doc['fijos'], [])
        self.assertEqual(self.doc['ingresos'], [])

    def test_miles_con_coma(self):
        texto = "# miles=,\ncategoria;bloque;tipo;limite\nRent;necesidad;fijo;1,250.50\n"
        self.assertEqual(modulo().armar(texto, 'USD', '2026-12-10')['categorias'][0]['limite'], 1250.5)


class Insistencia(unittest.TestCase):
    def test_palabras_del_perfil(self):
        armar = modulo().armar
        for perfil, app in [('alta', 'normal'), ('muy alta', 'muy'), ('suave', 'suave'), ('normal', 'normal'), (None, 'normal')]:
            self.assertEqual(armar(LIMITES, 'COP', '2026-12-10', insistencia=perfil)['insistencia'], app, perfil)


class Sueldo(unittest.TestCase):
    def test_quincenal_reparte_en_dos(self):
        doc = modulo().armar(LIMITES, 'COP', '2026-12-10', sueldo='3200000;quincenal;15,30')
        self.assertEqual(doc['ingresos'], [{'id': 's-sueldo', 'nombre': 'Sueldo', 'monto': 1600000, 'frecuencia': 'quincenal', 'dias': [15, 30], 'ancla': '2026-12-15'}])

    def test_mensual(self):
        doc = modulo().armar(LIMITES, 'USD', '2026-12-10', sueldo='2400;mensual;30')
        self.assertEqual(doc['ingresos'][0]['monto'], 2400)
        self.assertEqual(doc['ingresos'][0]['ancla'], '2026-12-30')

    def test_mensual_dia_31_en_febrero(self):
        doc = modulo().armar(LIMITES, 'USD', '2027-02-03', sueldo='2400;mensual;31')
        self.assertEqual(doc['ingresos'][0]['ancla'], '2027-02-28')

    def test_cada_dos_semanas_no_se_carga(self):
        self.assertEqual(modulo().armar(LIMITES, 'USD', '2026-12-10', sueldo='1200;cada dos semanas;')['ingresos'], [])


class Fijos(unittest.TestCase):
    def test_solo_los_que_tienen_dia(self):
        doc = modulo().armar(LIMITES, 'COP', '2026-12-10', dias_fijos='Arriendo=5')
        self.assertEqual(doc['fijos'], [{'id': 'f-arriendo', 'nombre': 'Arriendo', 'monto': 900000, 'dia': 5, 'categoria': 'arriendo'}])


class Linea(unittest.TestCase):
    def test_escribe_json(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / 'limites.csv'
            p.write_text(LIMITES, encoding='utf-8')
            r = subprocess.run([sys.executable, str(SCRIPT), str(p), '--moneda', 'COP', '--hoy', '2026-12-10', '--insistencia', 'muy alta'],
                               capture_output=True, text=True, check=True)
            doc = json.loads(r.stdout)
            self.assertEqual(doc['insistencia'], 'muy')
            self.assertEqual(len(doc['categorias']), 10)


if __name__ == '__main__':
    unittest.main()
