# Une los rodajes en datos/rodajes.json:
#   p: países;  t: [tmdb, serie(0/1), año, título, (países donde también se rodó)];  l: [lat, lon, nombre, clase, país, tipo, [índices de t]]
#   clase 0 = sitio exacto (calle, edificio, estación…), 1 = ciudad o pueblo, 2 = zona (región, isla, montaña…)
import json, re, datetime
P=json.load(open('r_pares.json',encoding='utf-8')); L=json.load(open('r_lugares2.json',encoding='utf-8')); T=json.load(open('r_titulos.json',encoding='utf-8'))
ANIO=datetime.date.today().year
SERIES_OK=set(json.load(open('r_series_ok.json')))
SITIO_EN_ZONA=('castillo','plaza','parque urbano','zoológico','cascada','base aérea','puerto','jardín','fortaleza','monasterio','catedral','faro','ruinas','yacimiento','muelle','mirador','palacio')
PUEBLO=('municipio','comuna','ciudad','villa','gemeinde','pueblo','localidad','aldea','barrio','distrito','parroquia civil','town','village')
EDIFICIO=('edificio','palacio','escuela','castillo','museo','iglesia','hotel','estación','universidad','monasterio','convento','fortaleza','alcázar','cortijo','granja','finca','hacienda','cuartel','monumento','catedral','abadía','ruinas','era','palomar','estación de esquí')
def clase(o):
    t=' '.join(o['tipos']).lower()
    if o['nivel']=='sitio': return 0
    if any(k in t for k in EDIFICIO) and not any(k in t for k in ('municipio','comuna','ciudad','capital')): return 0
    if o['nivel']=='poblacion': return 1
    if any(k in t for k in SITIO_EN_ZONA): return 0
    if any(k in t for k in PUEBLO): return 1
    return 2
limpio=lambda s: re.sub(r'\s*\((película|serie|film|TV series)[^)]*\)\s*$','',s or '').strip()
titulos={}; pares={}; paisesDe={}
for f,l,s,tm,lk in P:
    o=T.get(f,{}); y=o.get('y')
    if not y or y>ANIO or o.get('fuera') or not o.get('t'): continue
    if s and f not in SERIES_OK: continue   # solo series de ficción
    k=(s,int(tm))
    if k not in titulos or lk>titulos[k][4]: titulos[k]=[int(tm),s,y,limpio(o['t']),lk]
    pares.setdefault(l,set()).add(k)
    if L.get(l,{}).get('nivel')=='pais' and L[l].get('n'): paisesDe.setdefault(k,set()).add(L[l]['n'])
# los títulos, de más a menos conocidos (los índices bajos son los famosos)
orden=sorted(titulos, key=lambda k:-titulos[k][4]); idx={k:i for i,k in enumerate(orden)}
paises=sorted({L[l]['pais'] for l in pares if L[l]['nivel']!='pais' and L[l].get('pais')} | {n for v in paisesDe.values() for n in v})
pi={p:i for i,p in enumerate(paises)}
lugares=[]
for l,ks in pares.items():
    o=L[l]
    if o['nivel']=='pais' or not o.get('c') or not o.get('n'): continue
    c=clase(o)
    tipo=(o['tipos'][0] if o['tipos'] else '') if c==0 else ''
    lugares.append([o['c'][0],o['c'][1],o['n'],c,pi.get(o.get('pais'),-1),tipo,sorted(idx[k] for k in ks)])
# solo los títulos que salen en algún lugar
usados=sorted({i for x in lugares for i in x[6]}); nuevo={v:i for i,v in enumerate(usados)}
for x in lugares: x[6]=[nuevo[i] for i in x[6]]
lugares.sort(key=lambda x:(x[3], -len(x[6])))
import tipos; tipos.arreglar(lugares)   # regiones → zona; tipos de organización → deducidos del nombre
out={'v':1,'fuente':'Wikidata (lugar de rodaje, P915), consultado en '+datetime.date.today().isoformat(),
     'costa':json.load(open('costa.json',encoding='utf-8')),   # contornos de tierra (Natural Earth 110m), de costas.py
     'p':paises,'t':[titulos[orden[i]][:4]+([sorted(pi[n] for n in paisesDe[orden[i]])] if orden[i] in paisesDe else []) for i in usados],'l':lugares}
json.dump(out,open('../../datos/rodajes.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
from collections import Counter
print('lugares',len(lugares),Counter(x[3] for x in lugares),'titulos',len(out['t']),'paises',len(paises))
