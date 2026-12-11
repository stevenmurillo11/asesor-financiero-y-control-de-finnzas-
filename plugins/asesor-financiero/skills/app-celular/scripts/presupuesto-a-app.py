#!/usr/bin/env python3
"""Arma el presupuesto que la app del celular carga al empezar, desde limites.csv y unos datos del perfil.

Uso:
    python3 presupuesto-a-app.py <limites.csv> --moneda COP --hoy AAAA-MM-DD
        [--insistencia "alta"] [--sueldo "3200000;quincenal;15,30"] [--dias-fijos "Arriendo=5;Internet y celular=10"]

- limites.csv: el que escribe la skill presupuesto (filas categoria;bloque;tipo;limite; "# miles=" dice el
  separador de miles). variable -> día a día; fijo, cuota y anual -> fijo. El bloque (necesidad, gusto o apartado)
  va en cada categoría: con él la pestaña Ayuda sabe cuánto son los gastos necesarios.
- --insistencia: la palabra del perfil (suave, normal, alta, muy alta).
- --sueldo: monto mensual neto;frecuencia;días. Mensual y quincenal se cargan (en quincenal, la mitad cada día);
  cada dos semanas o semanal no (piden la fecha de un pago real: se agregan en la app, en Más).
- --dias-fijos: día del mes de cada pago fijo, por el nombre de su categoría. Sin día, no se carga como pago fijo.

Salida (JSON): {moneda, categorias, fijos, ingresos, insistencia, inicio, origen: "asesor"}.
"""
import argparse
import calendar
import json
import sys
import unicodedata

CLASE = {'variable': 'dia', 'fijo': 'fijo', 'cuota': 'fijo', 'anual': 'fijo'}
BLOQUES = {'necesidad', 'gusto', 'apartado'}
INSISTENCIA = {'suave': 'suave', 'normal': 'normal', 'alta': 'normal', 'muy alta': 'muy'}


def _clave(texto):
    sin_tildes = unicodedata.normalize('NFKD', texto).encode('ascii', 'ignore').decode('ascii')
    return ' '.join(sin_tildes.casefold().split())


def _id(nombre):
    return '-'.join(''.join(c if c.isalnum() else ' ' for c in _clave(nombre)).split())


def _monto(texto, miles):
    t = texto.strip().replace(' ', '')
    if miles == '.':
        t = t.replace('.', '').replace(',', '.')
    else:
        t = t.replace(',', '')
    n = round(float(t), 2)
    return int(n) if n == int(n) else n


def _numero(n):
    n = round(n, 2)
    return int(n) if n == int(n) else n


def _fecha_del_mes(hoy, dia):
    y, m = int(hoy[:4]), int(hoy[5:7])
    return f'{y:04d}-{m:02d}-{min(dia, calendar.monthrange(y, m)[1]):02d}'


def _categorias(texto):
    miles, filas = '.', []
    for linea in texto.splitlines():
        l = linea.strip()
        if not l:
            continue
        if l.startswith('#'):
            if l[1:].strip().startswith('miles='):
                miles = l.split('=', 1)[1].strip() or '.'
            continue
        if l.lower().startswith('categoria;'):
            continue
        f = l.split(';')
        if len(f) < 4:
            raise ValueError(f'Fila sin las cuatro columnas: {l}')
        nombre, bloque, tipo = f[0].strip(), _clave(f[1]), f[2].strip().lower()
        fila = {'id': _id(nombre), 'nombre': nombre, 'limite': _monto(f[3], miles), 'clase': CLASE.get(tipo, 'dia')}
        if bloque in BLOQUES:
            fila['bloque'] = bloque
        filas.append(fila)
    return filas


def _ingresos(sueldo, hoy):
    if not sueldo:
        return []
    partes = [p.strip() for p in sueldo.split(';')] + ['', '']
    monto, frecuencia, dias = float(partes[0]), _clave(partes[1]), [int(d) for d in partes[2].replace(' y ', ',').split(',') if d.strip().isdigit()]
    if frecuencia == 'mensual' and dias:
        return [{'id': 's-sueldo', 'nombre': 'Sueldo', 'monto': _numero(monto), 'frecuencia': 'mensual', 'ancla': _fecha_del_mes(hoy, dias[0])}]
    if frecuencia == 'quincenal' and len(dias) >= 2:
        d = sorted(dias[:2])
        return [{'id': 's-sueldo', 'nombre': 'Sueldo', 'monto': _numero(monto / 2), 'frecuencia': 'quincenal', 'dias': d, 'ancla': _fecha_del_mes(hoy, d[0])}]
    return []


def _fijos(categorias, dias_fijos):
    if not dias_fijos:
        return []
    dias = {}
    for par in dias_fijos.split(';'):
        if '=' in par:
            nombre, dia = par.rsplit('=', 1)
            if dia.strip().isdigit() and 1 <= int(dia) <= 31:
                dias[_clave(nombre)] = int(dia)
    return [{'id': 'f-' + c['id'], 'nombre': c['nombre'], 'monto': c['limite'], 'dia': dias[_clave(c['nombre'])], 'categoria': c['id']}
            for c in categorias if c['clase'] == 'fijo' and _clave(c['nombre']) in dias]


def armar(texto_csv, moneda, hoy, insistencia=None, sueldo=None, dias_fijos=None):
    categorias = _categorias(texto_csv)
    return {
        'moneda': moneda,
        'categorias': categorias,
        'fijos': _fijos(categorias, dias_fijos),
        'ingresos': _ingresos(sueldo, hoy),
        'insistencia': INSISTENCIA.get(_clave(insistencia or ''), 'normal'),
        'inicio': hoy,
        'origen': 'asesor',
    }


def main():
    a = argparse.ArgumentParser(description='Presupuesto para la app del celular.')
    a.add_argument('limites')
    a.add_argument('--moneda', required=True)
    a.add_argument('--hoy', required=True)
    a.add_argument('--insistencia')
    a.add_argument('--sueldo')
    a.add_argument('--dias-fijos')
    o = a.parse_args()
    with open(o.limites, encoding='utf-8') as f:
        doc = armar(f.read(), o.moneda, o.hoy, o.insistencia, o.sueldo, o.dias_fijos)
    json.dump(doc, sys.stdout, ensure_ascii=False, indent=2)
    print()


if __name__ == '__main__':
    main()
