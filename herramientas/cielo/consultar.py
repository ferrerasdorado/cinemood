# Constelaciones de El cielo de tu cine: las películas más conocidas de una lista cerrada de directores y de dos estudios.
# Ids de TMDB (P4947), año y título en español de Wikidata. Uso: python consultar.py  ->  r_dirs.json
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import run
DIRECTORES = ["Christopher Nolan","Steven Spielberg","Martin Scorsese","Quentin Tarantino","Stanley Kubrick","Alfred Hitchcock","Ridley Scott","James Cameron",
 "David Fincher","Denis Villeneuve","Wes Anderson","Pedro Almodóvar","Guillermo del Toro","Alejandro González Iñárritu","Alfonso Cuarón","Francis Ford Coppola",
 "Clint Eastwood","Tim Burton","Peter Jackson","George Lucas","Robert Zemeckis","Joel Coen","Paul Thomas Anderson","Sofia Coppola","Akira Kurosawa",
 "Federico Fellini","Ingmar Bergman","Woody Allen","Billy Wilder","Sergio Leone","Brian De Palma","Ron Howard","Sam Mendes","Darren Aronofsky","David Lynch",
 "Spike Lee","Guy Ritchie","Danny Boyle","Michael Mann","Oliver Stone","John Carpenter","Zack Snyder","Jordan Peele","Greta Gerwig","Bong Joon-ho",
 "Park Chan-wook","Yorgos Lanthimos","Damien Chazelle","Edgar Wright","Taika Waititi","J. J. Abrams","Sam Raimi","Ang Lee","Steven Soderbergh","Terry Gilliam",
 "Mel Gibson","Rob Reiner","Robert Rodriguez","M. Night Shyamalan","Luc Besson","Jean-Pierre Jeunet","Roman Polanski","Miloš Forman","John Ford","Orson Welles",
 "Charlie Chaplin","Alejandro Amenábar","Juan Antonio Bayona","Álex de la Iglesia","Luis Buñuel","Fernando Trueba","Isabel Coixet","Rodrigo Sorogoyen",
 "Carlos Saura","Luis García Berlanga","Fernando León de Aranoa","Hayao Miyazaki","Christopher McQuarrie","James Gunn","Matthew Vaughn","Gore Verbinski","Chris Columbus"]
ESTUDIOS = {"Pixar": "Q127552", "Studio Ghibli": "Q182950"}
vals = ' '.join(f'{json.dumps(n)}@en {json.dumps(n)}@es {json.dumps(n)}@mul' for n in DIRECTORES)
b = run(f'''SELECT DISTINCT ?d ?l (COUNT(?f) AS ?n) WHERE {{ VALUES ?l {{ {vals} }} ?d rdfs:label ?l ; wdt:P106 ?oc . ?f wdt:P57 ?d ; wdt:P4947 [] . }} GROUP BY ?d ?l''', 'r_qid.json')
qid = {}
for x in b:
    l = x['l']['value']; n = int(x['n']['value']); q = x['d']['value'].rsplit('/', 1)[1]
    if l not in qid or n > qid[l][1]: qid[l] = (q, n)
falta = [n for n in DIRECTORES if n not in qid]
print('sin qid:', falta)
filas = []
lista = [(n, qid[n][0]) for n in DIRECTORES if n in qid]
for i in range(0, len(lista), 12):
    lote = lista[i:i+12]
    v = ' '.join('wd:' + q for _, q in lote)
    filas += run(f'''SELECT ?d ?f ?tmdb ?links (MIN(YEAR(?pub)) AS ?y) (MIN(?pub) AS ?fp) (SAMPLE(?es) AS ?tes) (SAMPLE(?en) AS ?ten) (SAMPLE(?mu) AS ?tmu) (COUNT(DISTINCT ?d2) AS ?nd) WHERE {{ VALUES ?d {{ {v} }}
      ?f wdt:P57 ?d ; wdt:P57 ?d2 ; wdt:P4947 ?tmdb ; wikibase:sitelinks ?links ; wdt:P577 ?pub .
      FILTER NOT EXISTS {{ ?f wdt:P31 ?malo . VALUES ?malo {{ wd:Q24862 wd:Q93204 wd:Q506240 wd:Q21191270 wd:Q336144 wd:Q1261214 }} }}
      OPTIONAL {{ ?f rdfs:label ?es FILTER(lang(?es)="es") }} OPTIONAL {{ ?f rdfs:label ?en FILTER(lang(?en)="en") }} OPTIONAL {{ ?f rdfs:label ?mu FILTER(lang(?mu)="mul") }}
    }} GROUP BY ?d ?f ?tmdb ?links''', 'tmp.json')
    print(i, len(filas))
for nombre, q in ESTUDIOS.items():
    r = run(f'''SELECT ?f ?tmdb ?links (MIN(YEAR(?pub)) AS ?y) (MIN(?pub) AS ?fp) (SAMPLE(?es) AS ?tes) (SAMPLE(?en) AS ?ten) (SAMPLE(?mu) AS ?tmu) WHERE {{
      ?f wdt:P272 wd:{q} ; wdt:P31 wd:Q11424 ; wdt:P4947 ?tmdb ; wikibase:sitelinks ?links ; wdt:P577 ?pub .
      FILTER NOT EXISTS {{ ?f wdt:P31 wd:Q24862 }}
      OPTIONAL {{ ?f rdfs:label ?es FILTER(lang(?es)="es") }} OPTIONAL {{ ?f rdfs:label ?en FILTER(lang(?en)="en") }} OPTIONAL {{ ?f rdfs:label ?mu FILTER(lang(?mu)="mul") }}
    }} GROUP BY ?f ?tmdb ?links''', 'tmp.json')
    for x in r: x['d'] = {'value': 'estudio/' + q}
    filas += r
json.dump({'qid': {n: q for n, (q, _) in qid.items()}, 'estudios': ESTUDIOS, 'filas': filas}, open('r_dirs.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('filas', len(filas))
