#!/usr/bin/env python3
"""Pasa los movimientos que armó el plugin (mis-finanzas/movimientos.csv) a datos de la app.

Uso:
    python3 csv-a-app.py <movimientos.csv> <presupuesto.json> > salida.json

- movimientos.csv: columnas fecha;mes;descripcion;monto;tipo;categoria;cuenta.
  La descripción puede traer ';', así que los campos se leen desde la derecha.
- presupuesto.json: el presupuesto de la app ({categorias: [{id, nombre, limite, alias?, resto?}], ...}).
  Cada categoría del extracto va a la categoría del presupuesto con su mismo nombre o con ese
  nombre en `alias`. Lo que no encuentra lugar va a la categoría marcada `resto` (o a la de id
  "otros") y se avisa por la salida de errores.

Reglas: ingreso -> ingreso; gasto y cuota -> gasto; excluido -> no entra, salvo la categoría
"Transferencia propia", que entra como ahorro (no cuenta como gasto).

Salida: {"gastos": {id: doc}, "meses": {mes: doc}, "totales": {mes: {entro, salio, ahorro, resultado}}}.
Los ids (x-AAAAMMDD-n) salen siempre iguales para el mismo archivo, así una segunda carga
reemplaza en vez de duplicar.
"""
import json
import sys
import unicodedata

TRANSFERENCIA_PROPIA = 'transferencia propia'


def _clave(texto):
    sin_tildes = unicodedata.normalize('NFKD', texto).encode('ascii', 'ignore').decode('ascii')
    return ' '.join(sin_tildes.casefold().split())


def _mapa_categorias(presupuesto):
    mapa = {}
    resto = None
    for c in presupuesto['categorias']:
        for nombre in [c['nombre'], *c.get('alias', [])]:
            mapa[_clave(nombre)] = c
        if c.get('resto'):
            resto = c
    if resto is None:
        resto = next((c for c in presupuesto['categorias'] if c['id'] == 'otros'), None)
    if resto is None:
        raise ValueError('El presupuesto necesita una categoría marcada "resto" o con id "otros".')
    return mapa, resto


def _filas(texto):
    lineas = texto.splitlines()
    for n, linea in enumerate(lineas[1:], start=2):
        if not linea.strip():
            continue
        f = linea.split(';')
        if len(f) < 7:
            raise ValueError(f'Línea {n}: faltan columnas.')
        yield n, {
            'fecha': f[0].strip(),
            'mes': f[1].strip(),
            'descripcion': ';'.join(f[2:-4]).strip(),
            'monto': round(float(f[-4]), 2),
            'tipo': f[-3].strip(),
            'categoria': f[-2].strip(),
        }


def convertir(texto_csv, presupuesto, avisar=lambda msg: None):
    mapa, resto = _mapa_categorias(presupuesto)
    gastos, meses, totales = {}, {}, {}
    por_fecha, sin_lugar = {}, {}

    for n, f in _filas(texto_csv):
        if f['tipo'] == 'ingreso':
            tipo, categoria = 'ingreso', 'ingreso'
        elif f['tipo'] in ('gasto', 'cuota'):
            tipo = 'gasto'
            cat = mapa.get(_clave(f['categoria']))
            if cat is None:
                cat = resto
                sin_lugar[f['categoria']] = sin_lugar.get(f['categoria'], 0) + 1
            categoria = cat['id']
        elif f['tipo'] == 'excluido':
            if _clave(f['categoria']) != TRANSFERENCIA_PROPIA:
                continue
            tipo, categoria = 'ahorro', 'ahorro'
        else:
            raise ValueError(f'Línea {n}: tipo desconocido "{f["tipo"]}".')

        dia = f['fecha'].replace('-', '')
        por_fecha[dia] = por_fecha.get(dia, 0) + 1
        id_ = f'x-{dia}-{por_fecha[dia]}'
        gastos[id_] = {
            'id': id_,
            'monto': f['monto'],
            'tipo': tipo,
            'categoria': categoria,
            'nota': f['descripcion'][:60],
            'fecha': f['fecha'],
            'mes': f['mes'],
            'origen': 'extracto',
            'creado': f['fecha'] + 'T12:00:00.000Z',
        }

        meses.setdefault(f['mes'], {'confirmado': True, 'fuente': 'extractos', 'fijosAnotados': []})
        t = totales.setdefault(f['mes'], {'entro': 0.0, 'salio': 0.0, 'ahorro': 0.0})
        t[{'ingreso': 'entro', 'gasto': 'salio', 'ahorro': 'ahorro'}[tipo]] += f['monto']

    for t in totales.values():
        for k in ('entro', 'salio', 'ahorro'):
            t[k] = round(t[k], 2)
        t['resultado'] = round(t['entro'] - t['salio'], 2)

    for nombre, veces in sin_lugar.items():
        avisar(f'Aviso: la categoría "{nombre}" no está en el presupuesto; '
               f'{veces} movimiento(s) van a "{resto["nombre"]}".')

    return {'gastos': gastos, 'meses': meses, 'totales': totales}


def main(argv):
    if len(argv) != 3:
        print(__doc__, file=sys.stderr)
        return 2
    with open(argv[1], encoding='utf-8') as f:
        texto = f.read()
    with open(argv[2], encoding='utf-8') as f:
        presupuesto = json.load(f)
    salida = convertir(texto, presupuesto, avisar=lambda msg: print(msg, file=sys.stderr))
    json.dump(salida, sys.stdout, ensure_ascii=False, indent=1)
    print()
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
