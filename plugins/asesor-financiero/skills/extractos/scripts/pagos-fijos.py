#!/usr/bin/env python3
"""Lista los pagos fijos de movimientos.csv: los que se repiten cada mes con el mismo monto.

Uso:
    python3 pagos-fijos.py <movimientos.csv>

La regla: un pago es fijo si sale en al menos 5 de los últimos 6 meses (con menos meses, en todos, y en al menos 3),
con el mismo monto ±10 % cada mes. Un mes en que su cuenta no tiene ningún movimiento (falta ese extracto) no cuenta en
contra. Lo que no se repite cada mes (ropa, salidas, compras sueltas) no es fijo: es del día a día.

- movimientos.csv: el de la skill extractos (fecha;mes;descripcion;monto;tipo;categoria;cuenta, con encabezado).
  Cuentan los tipos gasto y cuota, salvo los pagos a tarjetas sin extracto (no se sabe en qué se fue esa plata) y los
  gastos del año o únicos. El mismo pago se reconoce por su descripción sin cifras, tildes ni paréntesis.
- Imprime los meses revisados, los pagos fijos y, aparte, los que salen cada mes pero con montos distintos.
Solo lee el archivo; no escribe nada.
"""
import re
import statistics
import sys
import unicodedata

TIPOS = {'gasto', 'cuota'}
FUERA = ('sin detalle', 'gastos del ano')
TOLERANCIA = 0.10
MESES = 6


def _clave(texto):
    t = unicodedata.normalize('NFKD', texto).encode('ascii', 'ignore').decode('ascii').casefold()
    t = re.sub(r'\([^)]*\)', ' ', t)
    t = re.sub(r'[^a-z]+', ' ', t)
    return ' '.join(t.split())


def _numero(n):
    n = round(n, 2)
    return int(n) if n == int(n) else n


def _filas(texto):
    lineas = [l for l in texto.splitlines() if l.strip()]
    if not lineas:
        return []
    cab = [c.strip().lower() for c in lineas[0].split(';')]
    filas = []
    for l in lineas[1:]:
        f = l.split(';')
        extra = len(f) - len(cab)
        if extra > 0 and 'descripcion' in cab:  # una descripción con ";": se une de nuevo
            d = cab.index('descripcion')
            f = f[:d] + [','.join(f[d:d + extra + 1])] + f[d + extra + 1:]
        filas.append({k: (f[i].strip() if i < len(f) else '') for i, k in enumerate(cab)})
    return filas


def _mes(f):
    m = f.get('mes') or f.get('fecha', '')[:7]
    return m if re.fullmatch(r'\d{4}-\d{2}', m) else None


def _moda(xs):
    return max(sorted(set(xs)), key=xs.count) if xs else ''


def analizar(texto, meses=MESES):
    filas = [f for f in _filas(texto) if _mes(f)]
    todos = sorted({_mes(f) for f in filas})
    usados = todos[-meses:]
    n = len(usados)
    if n < 3:
        return {'meses': usados, 'fijos': [], 'montos_distintos': [],
                'aviso': 'Hacen falta al menos 3 meses de extractos para saber qué se repite cada mes.'}
    necesarios = 5 if n >= 6 else n
    cubiertos = {}
    for f in filas:
        if _mes(f) in usados:
            cubiertos.setdefault(f.get('cuenta', ''), set()).add(_mes(f))
    pagos = {}
    for f in filas:
        if _mes(f) not in usados or f.get('tipo', '').lower() not in TIPOS or any(x in _clave(f.get('categoria', '')) for x in FUERA):
            continue
        k = _clave(f.get('descripcion', ''))
        try:
            monto = float(f.get('monto', ''))
        except ValueError:
            continue
        if k:
            pagos.setdefault(k, []).append({**f, '_monto': monto})
    fijos, distintos = [], []
    for k, xs in pagos.items():
        porMes = {}
        for x in xs:
            porMes[_mes(x)] = porMes.get(_mes(x), 0) + x['_monto']
        vistos = {m for m, v in porMes.items() if v > 0}
        cuentas = {x.get('cuenta', '') for x in xs}
        cubierto = set().union(*(cubiertos.get(c, set()) for c in cuentas))
        faltan = cubierto - vistos
        sin_extracto = set(usados) - cubierto
        if len(vistos) < 3 or len(faltan) > n - necesarios:
            continue
        ultimo = max(xs, key=lambda x: x.get('fecha', ''))
        montos = [porMes[m] for m in sorted(vistos)]
        mediana = statistics.median(montos)
        base = {'descripcion': ultimo.get('descripcion', k), 'categoria': _moda([x.get('categoria', '') for x in xs]),
                'cuenta': _moda([x.get('cuenta', '') for x in xs]), 'vistos': len(vistos)}
        if all(abs(v - mediana) <= mediana * TOLERANCIA for v in montos):
            dias = [int(x['fecha'][8:10]) for x in xs if re.fullmatch(r'\d{4}-\d{2}-\d{2}', x.get('fecha', ''))]
            fijos.append({**base, 'tipo': _moda([x.get('tipo', '').lower() for x in xs]), 'monto': _numero(mediana),
                          'dia': int(statistics.median_low(dias)) if dias else None, 'sin_extracto': len(sin_extracto)})
        else:
            distintos.append({**base, 'minimo': _numero(min(montos)), 'maximo': _numero(max(montos))})
    orden = lambda x: (-x.get('monto', x.get('maximo', 0)), x['descripcion'])
    return {'meses': usados, 'fijos': sorted(fijos, key=orden), 'montos_distintos': sorted(distintos, key=orden), 'aviso': None}


def texto(r):
    m = r['meses']
    out = [f"Meses revisados: {m[0]} a {m[-1]} ({len(m)})." if m else 'Meses revisados: ninguno.']
    if r['aviso']:
        return '\n'.join(out + [r['aviso']]) + '\n'
    out.append('Fijo = sale en todos los meses (con 6 meses, en 5 de 6) con el mismo monto ±10 %. '
               'Un mes sin extracto de su cuenta no cuenta en contra.')
    out += ['', 'Pagos fijos:']
    if r['fijos']:
        out.append('descripcion;tipo;categoria;cuenta;monto;dia;meses_vistos;meses_sin_extracto')
        out += [f"{x['descripcion']};{x['tipo']};{x['categoria']};{x['cuenta']};{x['monto']};{x['dia'] or ''};{x['vistos']};{x['sin_extracto']}"
                for x in r['fijos']]
    else:
        out.append('Ninguno.')
    out += ['', 'Salen cada mes pero con montos distintos (no son fijos: van en el día a día):']
    if r['montos_distintos']:
        out.append('descripcion;categoria;cuenta;minimo;maximo;meses_vistos')
        out += [f"{x['descripcion']};{x['categoria']};{x['cuenta']};{x['minimo']};{x['maximo']};{x['vistos']}" for x in r['montos_distintos']]
    else:
        out.append('Ninguno.')
    return '\n'.join(out) + '\n'


def main():
    if len(sys.argv) != 2:
        print('Uso: python3 pagos-fijos.py <movimientos.csv>', file=sys.stderr)
        sys.exit(1)
    with open(sys.argv[1], encoding='utf-8-sig') as f:
        sys.stdout.write(texto(analizar(f.read())))


if __name__ == '__main__':
    main()
