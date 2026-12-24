# Limpieza del tipo de cada lugar de rodaje (viene de la etiqueta P31 de Wikidata, que a veces es rara):
# - las regiones, cordilleras, costas o islas no son un sitio exacto: pasan a «zona» (clase 2)
# - los tipos de organización («asociación caritativa», «organización») no dicen qué es el lugar: se deduce del nombre
# - algunas etiquetas sin traducir o demasiado técnicas se cambian por la palabra de siempre
# Uso: lo llama construir.py; también se puede pasar a mano sobre datos/rodajes.json:  python tipos.py
import json, re

A_ZONA = ['cordillera', 'sujeto federal', 'estado federado', 'estado de ', 'provincia', 'región', 'comunidad autónoma', 'condado',
          'costa', 'colina', 'montaña', 'sierra', 'valle', 'desierto', 'isla', 'península', 'parque nacional', 'bosque', 'lago',
          'río', 'bahía', 'golfo', 'archipiélago', 'meseta', 'llanura', 'macizo', 'volcán', 'glaciar', 'cañón', 'reserva natural']
SIN_SENTIDO = ['organización', 'asociación', 'fundación', 'empresa', 'sociedad', 'entidad', 'institución', 'lugar de filmación',
               'organismo', 'propiedad', 'bien de interés', 'monumento histórico', 'patrimonio']
CAMBIO = {'château': 'castillo', 'country house': 'casa de campo', 'rathaus': 'ayuntamiento', 'lycée': 'instituto',
          'backlot': 'decorados de estudio', 'hotel particular': 'palacete', 'estación en fondo de saco': 'estación de ferrocarril',
          'estación subterránea': 'estación de metro', 'catedral anglicana': 'catedral', 'catedral católica': 'catedral',
          'basílica menor': 'basílica', 'construcción': 'edificio', 'complejo de edificios': 'edificio', 'edificio de hotel': 'hotel',
          'vía de circulación': 'calle', 'universidad pública': 'universidad', 'universidad privada': 'universidad',
          'escuela pública': 'escuela', 'estadio cubierto': 'pabellón', 'aeropuerto internacional': 'aeropuerto',
          'puente carretero': 'puente', 'puente en arco': 'puente', 'puente colgante': 'puente', 'puente peatonal': 'puente',
          'museo de arte': 'museo', 'casa museo': 'museo', 'museo al aire libre': 'museo', 'museo militar': 'museo',
          'teatro de ópera': 'teatro de ópera', 'edificio universitario': 'universidad', 'estadio multiusos': 'estadio',
          'estadio de fútbol': 'estadio', 'vivienda unifamiliar': 'casa', 'parque urbano': 'parque', 'ruinas de castillo': 'castillo'}
POR_NOMBRE = [(r'\bstage\b|studios?\b|estudios?\b', 'estudio de cine'), (r'cementerio|cemetery|cimetière', 'cementerio'), (r'\bquai\b|muelle|\bpier\b', 'muelle'),
              (r'\bcatedral|cathedral', 'catedral'), (r'\bcastillo|castle|château|castello', 'castillo'), (r'\bpalacio|palace|palazzo', 'palacio'),
              (r'\bestación|station|bahnhof|stazione', 'estación'), (r'\bcollege\b|school|escuela|colegio|instituto|lycée', 'centro de estudios'),
              (r'universi|facultad', 'universidad'), (r'\bmuseo|museum|musée', 'museo'), (r'\bpuente|bridge|ponte|pont\b', 'puente'),
              (r'\bplaza|square|piazza|place\b', 'plaza'), (r'\bparque|park\b|parco', 'parque'), (r'\biglesia|church|chiesa|église|abbey|abadía|monasterio', 'iglesia o monasterio'),
              (r'\bhotel', 'hotel'), (r'\bteatro|theatre|theater', 'teatro'), (r'\bhospital', 'hospital'), (r'\bestadio|stadium', 'estadio'),
              (r'\bcalle|street|avenue|avenida|road|strasse|via\b|rue\b', 'calle'), (r'\bzoo', 'zoológico'), (r'\bbiblioteca|library', 'biblioteca')]

def tipo_y_clase(nombre, tipo, clase):
    t = (tipo or '').split(' / ')[0].strip()
    tl = t.lower()
    if clase == 0 and any(k in tl for k in A_ZONA):
        return t, 2
    if not t or any(k in tl for k in SIN_SENTIDO):
        nl = (nombre or '').lower()
        for rx, nuevo in POR_NOMBRE:
            if re.search(rx, nl): return nuevo, clase
        return '', clase
    return CAMBIO.get(tl, t), clase

def arreglar(lugares):
    n = 0
    for l in lugares:
        t, c = tipo_y_clase(l[2], l[5], l[3])
        if (t, c) != (l[5], l[3]): n += 1
        l[5], l[3] = t, c
    return n

if __name__ == '__main__':
    p = '../../datos/rodajes.json'
    d = json.load(open(p, encoding='utf-8'))
    print('cambiados', arreglar(d['l']))
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
