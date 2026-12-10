"""Pruebas de herramientas/csv-a-app.py con datos ficticios.

Correr: python3 -m unittest discover -s prototipos/app-celular/pruebas -p 'test_*.py'
"""
import importlib.util
import json
import pathlib
import subprocess
import sys
import unittest

AQUI = pathlib.Path(__file__).resolve().parent
HERRAMIENTA = AQUI.parent / 'herramientas' / 'csv-a-app.py'
CSV = AQUI / 'movimientos-ficticios.csv'
PRESUPUESTO = AQUI / 'presupuesto-ficticio.json'


def cargar_modulo():
    spec = importlib.util.spec_from_file_location('csv_a_app', HERRAMIENTA)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def convertir():
    mod = cargar_modulo()
    presupuesto = json.loads(PRESUPUESTO.read_text(encoding='utf-8'))
    return mod.convertir(CSV.read_text(encoding='utf-8'), presupuesto)


def por_nota(salida, nota):
    return [g for g in salida['gastos'].values() if g['nota'] == nota]


class LeerFilas(unittest.TestCase):
    def test_descripcion_con_punto_y_coma_se_lee_entera(self):
        g, = por_nota(convertir(), 'Súper; tienda 12')
        self.assertEqual(g['monto'], 85.5)
        self.assertEqual(g['categoria'], 'mercado')
        self.assertEqual(g['fecha'], '2026-07-03')

    def test_cada_movimiento_lleva_origen_extracto_mes_e_id_estable(self):
        salida = convertir()
        for id_, g in salida['gastos'].items():
            self.assertEqual(g['origen'], 'extracto')
            self.assertEqual(g['id'], id_)
            self.assertRegex(id_, r'^x-\d{8}-\d+$')
            self.assertRegex(g['mes'], r'^\d{4}-\d{2}$')
        self.assertEqual(sorted(k for k in salida['gastos'] if k.startswith('x-20260803-')),
                         ['x-20260803-1', 'x-20260803-2'])
        self.assertEqual(salida, convertir())

    def test_el_mes_sale_de_la_columna_mes_no_de_la_fecha(self):
        g, = por_nota(convertir(), 'Seguro del carro')
        self.assertEqual((g['fecha'], g['mes']), ('2026-07-31', '2026-08'))


class Tipos(unittest.TestCase):
    def test_excluido_no_entra_salvo_la_transferencia_propia_como_ahorro(self):
        salida = convertir()
        self.assertEqual(por_nota(salida, 'Pago tarjeta B'), [])
        self.assertEqual(por_nota(salida, 'Dinero de un amigo'), [])
        g, = por_nota(salida, 'Transferencia a ahorros')
        self.assertEqual((g['tipo'], g['categoria'], g['monto']), ('ahorro', 'ahorro', 1000.0))

    def test_cuota_entra_como_gasto(self):
        g, = por_nota(convertir(), 'Cuota carro')
        self.assertEqual((g['tipo'], g['categoria']), ('gasto', 'carro'))

    def test_ingreso_entra_con_categoria_ingreso(self):
        gs = por_nota(convertir(), 'Nómina Empresa Ficticia')
        self.assertEqual({(g['tipo'], g['categoria']) for g in gs}, {('ingreso', 'ingreso')})

    def test_devolucion_queda_negativa(self):
        g, = por_nota(convertir(), 'Devolución tienda')
        self.assertEqual((g['tipo'], g['monto']), ('gasto', -20.0))


class Categorias(unittest.TestCase):
    def test_alias_del_presupuesto(self):
        salida = convertir()
        esperado = {'Colegio': 'estudio', 'Veterinario': 'cuidado', 'Seguro del carro': 'anual',
                    'Comisión extranjera': 'otros', 'Cuota carro': 'carro'}
        for nota, cat in esperado.items():
            g, = por_nota(salida, nota)
            self.assertEqual(g['categoria'], cat, nota)

    def test_mismo_nombre_sin_importar_mayusculas(self):
        g, = por_nota(convertir(), 'Camisa')
        self.assertEqual(g['categoria'], 'compras')

    def test_categoria_desconocida_va_al_resto_y_avisa(self):
        mod = cargar_modulo()
        presupuesto = json.loads(PRESUPUESTO.read_text(encoding='utf-8'))
        avisos = []
        salida = mod.convertir(CSV.read_text(encoding='utf-8'), presupuesto, avisar=avisos.append)
        g, = por_nota(salida, 'Algo raro')
        self.assertEqual(g['categoria'], 'otros')
        self.assertEqual(len(avisos), 1)
        self.assertIn('Categoría nueva', avisos[0])


class Totales(unittest.TestCase):
    def test_totales_por_mes(self):
        t = convertir()['totales']
        self.assertEqual(t['2026-07'], {'entro': 2000.0, 'salio': 625.5, 'ahorro': 1000.0, 'resultado': 1374.5})
        self.assertEqual(t['2026-08'], {'entro': 2000.0, 'salio': 690.1, 'ahorro': 0.0, 'resultado': 1309.9})

    def test_meses_entran_confirmados_desde_extractos_sin_limites(self):
        meses = convertir()['meses']
        self.assertEqual(sorted(meses), ['2026-07', '2026-08'])
        for doc in meses.values():
            self.assertEqual(doc, {'confirmado': True, 'fuente': 'extractos', 'fijosAnotados': []})


class LineaDeComandos(unittest.TestCase):
    def test_escribe_json_y_avisos_aparte(self):
        r = subprocess.run([sys.executable, str(HERRAMIENTA), str(CSV), str(PRESUPUESTO)],
                           capture_output=True, text=True, check=True)
        salida = json.loads(r.stdout)
        self.assertEqual(len(salida['gastos']), 12)
        self.assertIn('Categoría nueva', r.stderr)


if __name__ == '__main__':
    unittest.main()
