"""Pruebas de skills/extractos/scripts/pagos-fijos.py (el plugin), con movimientos ficticios.

Correr: python3 -m unittest discover -s app/pruebas -p 'test_*.py'
"""
import importlib.util
import pathlib
import subprocess
import sys
import tempfile
import unittest

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = RAIZ / 'plugins' / 'asesor-financiero' / 'skills' / 'extractos' / 'scripts' / 'pagos-fijos.py'

spec = importlib.util.spec_from_file_location('pagos_fijos', SCRIPT)
PF = importlib.util.module_from_spec(spec)
spec.loader.exec_module(PF)

CUENTA, TARJETA = 'Cuenta Andina', 'Tarjeta Cóndor'
MESES5 = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11']


def fila(mes, dia, desc, monto, tipo='gasto', cat='Otros', cuenta=CUENTA):
    return f'{mes}-{dia:02d};{mes};{desc};{monto};{tipo};{cat};{cuenta}'


def csv(filas):
    return 'fecha;mes;descripcion;monto;tipo;categoria;cuenta\n' + '\n'.join(filas) + '\n'


def base():
    f = []
    for i, m in enumerate(MESES5):
        f.append(fila(m, 1, 'Nómina Servicios Andinos', 2150000, 'ingreso', 'Sueldo'))
        f.append(fila(m, 3, 'Arriendo (transferencia a Jorge)', 1200000, cat='Vivienda'))
        f.append(fila(m, 5, 'Cuota carro', 650000, 'cuota', 'Préstamo del carro'))
        # Colegio: todos los meses, pero el monto cambia.
        f.append(fila(m, 16, 'Transferencia a Pedro (colegio)', [150000, 180000, 400000, 150000, 160000][i], cat='Educación'))
        # Ropa: 4 de 5 meses y montos sueltos.
        if m != '2026-07':
            f.append(fila(m, 20, 'ZARA 0091', [0, 89900, 45000, 310000, 120000][i], cat='Ropa y compras'))
        # Gimnasio: falta en octubre y la cuenta sí tiene extracto ese mes.
        if m != '2026-10':
            f.append(fila(m, 8, 'Gimnasio Forma', 90000, cat='Salud'))
        # La tarjeta no tiene extracto de septiembre: ni una fila ese mes.
        if m != '2026-09':
            f.append(fila(m, 12, 'Plan celular Movil', 55000, cat='Internet y celular', cuenta=TARJETA))
            f.append(fila(m, 22, ['NETFLIX 4432', 'Netflix (plan estándar)'][(i + 1) % 2], 38900, cat='Suscripciones', cuenta=TARJETA))
            f.append(fila(m, 27, 'Pago tarjeta Cóndor', 600000, 'excluido', 'Pago de tarjeta'))
    return f


class PagosFijos(unittest.TestCase):
    def setUp(self):
        self.r = PF.analizar(csv(base()))
        self.fijos = {f['descripcion']: f for f in self.r['fijos']}

    def test_meses_revisados(self):
        self.assertEqual(self.r['meses'], MESES5)
        self.assertIsNone(self.r['aviso'])

    def test_fijo_en_todos_los_meses_con_el_mismo_monto(self):
        a = self.fijos['Arriendo (transferencia a Jorge)']
        self.assertEqual((a['tipo'], a['categoria'], a['cuenta'], a['monto'], a['dia'], a['vistos'], a['sin_extracto']),
                         ('gasto', 'Vivienda', CUENTA, 1200000, 3, 5, 0))

    def test_las_cuotas_de_deudas_tambien(self):
        self.assertEqual(self.fijos['Cuota carro']['tipo'], 'cuota')

    def test_un_mes_sin_extracto_de_su_cuenta_no_cuenta_en_contra(self):
        c = self.fijos['Plan celular Movil']
        self.assertEqual((c['vistos'], c['sin_extracto'], c['monto'], c['cuenta']), (4, 1, 55000, TARJETA))

    def test_descripciones_con_cifras_o_parentesis_son_el_mismo_pago(self):
        n = [f for f in self.r['fijos'] if f['categoria'] == 'Suscripciones']
        self.assertEqual(len(n), 1)
        self.assertEqual((n[0]['vistos'], n[0]['monto']), (4, 38900))

    def test_falta_un_mes_con_extracto_no_es_fijo(self):
        self.assertNotIn('Gimnasio Forma', self.fijos)

    def test_lo_que_no_es_de_cada_mes_no_es_fijo(self):
        self.assertFalse(any(f['categoria'] == 'Ropa y compras' for f in self.r['fijos']))
        self.assertFalse(any(f['categoria'] == 'Ropa y compras' for f in self.r['montos_distintos']))

    def test_cada_mes_pero_con_montos_distintos_va_aparte(self):
        self.assertNotIn('Transferencia a Pedro (colegio)', self.fijos)
        self.assertEqual([(d['descripcion'], d['minimo'], d['maximo'], d['vistos']) for d in self.r['montos_distintos']],
                         [('Transferencia a Pedro (colegio)', 150000, 400000, 5)])

    def test_ingresos_y_excluidos_no_son_pagos_fijos(self):
        self.assertEqual(sorted(self.fijos), ['Arriendo (transferencia a Jorge)', 'Cuota carro', 'Netflix (plan estándar)', 'Plan celular Movil'])

    def test_dos_cobros_en_un_mes_no_son_un_pago_fijo(self):
        f = base() + [fila(m, 9, 'Apps Varias', 20, cat='Suscripciones') for m in MESES5] + [fila('2026-09', 25, 'Apps Varias', 20, cat='Suscripciones')]
        r = PF.analizar(csv(f))
        self.assertNotIn('Apps Varias', [x['descripcion'] for x in r['fijos']])

    def test_un_pago_a_tarjeta_sin_extracto_no_es_un_pago_fijo(self):
        f = base() + [fila(m, 28, 'Pago Tarjeta Puma', 300000, cat='Pago de tarjeta sin detalle') for m in MESES5]
        r = PF.analizar(csv(f))
        self.assertNotIn('Pago Tarjeta Puma', [x['descripcion'] for x in r['fijos'] + r['montos_distintos']])

    def test_con_6_meses_basta_5(self):
        f = base() + [fila('2026-06', 1, 'Nómina Servicios Andinos', 2150000, 'ingreso', 'Sueldo'),
                      fila('2026-06', 3, 'Arriendo (transferencia a Jorge)', 1200000, cat='Vivienda'),
                      fila('2026-06', 8, 'Gimnasio Forma', 90000, cat='Salud')]
        r = PF.analizar(csv(f))
        self.assertEqual(len(r['meses']), 6)
        self.assertIn('Gimnasio Forma', [x['descripcion'] for x in r['fijos']])

    def test_solo_los_ultimos_6_meses(self):
        f = base() + [fila(m, 3, 'Arriendo (transferencia a Jorge)', 1200000, cat='Vivienda') for m in ['2026-04', '2026-05', '2026-06']]
        self.assertEqual(PF.analizar(csv(f))['meses'], ['2026-06'] + MESES5)

    def test_con_menos_de_3_meses_no_hay_como_saber(self):
        r = PF.analizar(csv([fila(m, 3, 'Arriendo', 1200000, cat='Vivienda') for m in ['2026-10', '2026-11']]))
        self.assertEqual(r['fijos'], [])
        self.assertIn('3 meses', r['aviso'])

    def test_la_terminal_imprime_las_dos_listas(self):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / 'movimientos.csv'
            p.write_text(csv(base()), encoding='utf-8')
            out = subprocess.run([sys.executable, str(SCRIPT), str(p)], capture_output=True, text=True, check=True).stdout
        self.assertIn('2026-07 a 2026-11 (5)', out)
        self.assertIn('Plan celular Movil;gasto;Internet y celular;Tarjeta Cóndor;55000;12;4;1', out)
        self.assertIn('Transferencia a Pedro (colegio);Educación;Cuenta Andina;150000;400000;5', out)


if __name__ == '__main__':
    unittest.main()
