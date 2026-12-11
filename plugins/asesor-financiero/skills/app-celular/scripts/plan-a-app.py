#!/usr/bin/env python3
"""Arma los datos para afinar los consejos de la pestaña Ayuda de la app del celular, desde perfil.md.

Uso:
    python3 plan-a-app.py <perfil.md> --hoy AAAA-MM-DD [--limites limites.csv]

Lee del perfil (formato de skills/bienvenida/references/formato-perfil.md):
- "Total disponible para emergencias" -> ahorro (con la fecha de hoy).
- La tabla de "Deudas" -> deudas: nombre, tipo (tarjeta, consumo, vehiculo, estudio, vivienda, informal u otra),
  saldo, cuota, tasa anual (null si es desconocida; una tasa mensual se pasa a anual × 12) y, en tarjetas, si
  paga el total (null si no lo dice).
- "Otros ingresos en el hogar" y "Dependientes" -> otroIngreso y dependientes (null si no se sabe).
- "Perfil" del perfil de inversión -> conservador, moderado o arriesgado (null si está pendiente).
- --limites: el bloque de cada categoría (necesidad, gusto o apartado), por el id de la categoría.

Salida (JSON): {ahorro, ahorroFecha, deudas, otroIngreso, dependientes, perfil, bloques?, fuente: "asesor", actualizado}.
"""
import argparse
import json
import re
import sys
import unicodedata

BLOQUES = {'necesidad', 'gusto', 'apartado'}
PERFILES = {'conservador': 'conservador', 'moderado': 'moderado', 'arriesgado': 'arriesgado', 'agresivo': 'arriesgado'}
NO_SE = ('desconocid', 'pendiente', 'no se', 'no sabe', 'por definir')


def _clave(texto):
    sin_tildes = unicodedata.normalize('NFKD', texto or '').encode('ascii', 'ignore').decode('ascii')
    return ' '.join(sin_tildes.casefold().split())


def _id(nombre):
    return '-'.join(''.join(c if c.isalnum() else ' ' for c in _clave(nombre)).split())


def _numero(n):
    n = round(n, 2)
    return int(n) if n == int(n) else n


def _monto(texto, miles):
    """El primer monto del texto ('$ 293.000 (pago mínimo)' -> 293000). None si no hay o no se sabe."""
    t = texto or ''
    if any(x in _clave(t) for x in NO_SE):
        return None
    m = re.search(r'\d[\d.,]*', t)
    if not m:
        return None
    s = m.group(0).rstrip('.,')
    s = s.replace('.', '').replace(',', '.') if miles == '.' else s.replace(',', '')
    try:
        return _numero(float(s))
    except ValueError:
        return None


def _tasa(texto):
    t = _clave(texto)
    if not t or any(x in t for x in NO_SE):
        return None
    m = re.search(r'\d+(?:[.,]\d+)?', t)
    if not m:
        return None
    v = float(m.group(0).replace(',', '.'))
    return _numero(v * 12 if 'mensual' in t else v)


def _campo(texto, nombre):
    """El valor de una línea '- Nombre: valor'. None si no está."""
    m = re.search(r'^\s*-\s*' + re.escape(nombre) + r'\s*:\s*(.*)$', texto, re.M | re.I)
    return m.group(1).strip() if m else None


def _seccion(texto, titulo):
    m = re.search(r'^##\s+' + re.escape(titulo) + r'\b.*?$(.*?)(?=^##\s|\Z)', texto, re.M | re.S | re.I)
    return m.group(1) if m else ''


def _miles(texto):
    f = _clave(_campo(texto, 'Formato de números') or '')
    if f.startswith('punto para miles'):
        return '.'
    if f.startswith('coma para miles'):
        return ','
    moneda = (_campo(texto, 'Moneda') or '').upper()
    return '.' if any(m in moneda for m in ('COP', 'CLP', 'ARS', 'EUR', 'BRL', 'PYG', 'UYU')) else ','


def _si_no(valor):
    v = _clave(valor or '')
    if not v or any(x in v for x in NO_SE):
        return None
    if v.startswith('si'):
        return True
    if v.startswith('no') or v.startswith('ningun'):
        return False
    return None


def _dependientes(valor):
    v = _clave(valor or '')
    if not v or any(x in v for x in NO_SE):
        return None
    if v.startswith('no') or v.startswith('ningun'):
        return False
    return True


def _tipo(nombre):
    t = _clave(nombre)
    if 'tarjeta' in t:
        return 'tarjeta'
    if re.search(r'hipotec|vivienda', t):
        return 'vivienda'
    if re.search(r'carro|auto|moto|vehiculo', t):
        return 'vehiculo'
    if re.search(r'estudi|universidad|icetex|educativ', t):
        return 'estudio'
    if re.search(r'familiar|amigo|informal|gota a gota|prestamista|natillera', t):
        return 'informal'
    if re.search(r'credito|libre inversion|consumo|personal|coppel|tienda|nomina', t):
        return 'consumo'
    return 'otra'


def _paga_total(nombre):
    t = _clave(nombre)
    if re.search(r'no paga|paga el minimo|pago minimo|solo el minimo', t):
        return False
    if re.search(r'paga el total|paga completa|paga todo', t):
        return True
    return None


def _deudas(texto, miles, hoy):
    out = []
    for linea in _seccion(texto, 'Deudas').splitlines():
        l = linea.strip()
        if not l.startswith('|') or re.match(r'^\|[\s|:-]+\|$', l):
            continue
        c = [x.strip() for x in l.strip('|').split('|')]
        if len(c) < 4 or _clave(c[0]) == 'tipo':
            continue
        saldo = _monto(c[1], miles)
        if saldo is None:
            continue
        nombre = re.sub(r'\s*\(.*?\)\s*', ' ', c[0]).strip() or c[0]
        tipo = _tipo(c[0])
        out.append({'id': f'a{len(out) + 1}', 'nombre': nombre, 'tipo': tipo, 'saldo': saldo, 'cuota': _monto(c[2], miles) or 0,
                    'tasa': _tasa(c[3]), 'pagaTotal': _paga_total(c[0]) if tipo == 'tarjeta' else None, 'fecha': hoy})
    return out


def _bloques(texto_csv):
    out = {}
    for linea in texto_csv.splitlines():
        l = linea.strip()
        if not l or l.startswith('#') or l.lower().startswith('categoria;'):
            continue
        f = l.split(';')
        if len(f) >= 2 and _clave(f[1]) in BLOQUES:
            out[_id(f[0].strip())] = _clave(f[1])
    return out


def armar(texto, hoy, texto_limites=None):
    miles = _miles(texto)
    ahorro = _monto(_campo(_seccion(texto, 'Ahorros') or texto, 'Total disponible para emergencias') or '', miles)
    palabras = _clave(_campo(_seccion(texto, 'Perfil de inversión'), 'Perfil') or '').split()
    perfil = PERFILES.get(palabras[0] if palabras else '')
    hogar = _seccion(texto, 'Hogar')
    plan = {
        'ahorro': ahorro,
        'ahorroFecha': hoy if ahorro is not None else None,
        'deudas': _deudas(texto, miles, hoy),
        'otroIngreso': _si_no(_campo(hogar, 'Otros ingresos en el hogar')),
        'dependientes': _dependientes(_campo(hogar, 'Dependientes')),
        'perfil': perfil,
        'fuente': 'asesor',
        'actualizado': hoy,
    }
    if texto_limites is not None:
        plan['bloques'] = _bloques(texto_limites)
    return plan


def main():
    a = argparse.ArgumentParser(description='Datos para la pestaña Ayuda de la app del celular.')
    a.add_argument('perfil')
    a.add_argument('--hoy', required=True)
    a.add_argument('--limites')
    o = a.parse_args()
    with open(o.perfil, encoding='utf-8') as f:
        texto = f.read()
    limites = None
    if o.limites:
        with open(o.limites, encoding='utf-8') as f:
            limites = f.read()
    json.dump(armar(texto, o.hoy, limites), sys.stdout, ensure_ascii=False, indent=2)
    print()


if __name__ == '__main__':
    main()
