import json, sys
sys.path.insert(0,'.')
from run import run
T=[("Stranger Things",2016),("Dark",2017),("Lost",2004),("Breaking Bad",2008),("Chernobyl",2019),("Band of Brothers",2001)]
vals=' '.join(f'{json.dumps(t)}@en {json.dumps(t)}@mul' for t,y in T)
b=run(f'''SELECT ?l ?tmdb ?links (YEAR(MIN(?pub)) AS ?y) WHERE {{ VALUES ?l {{ {vals} }} ?f rdfs:label ?l ; wdt:P4983 ?tmdb ; wikibase:sitelinks ?links . OPTIONAL{{?f wdt:P580|wdt:P577 ?pub}} }} GROUP BY ?l ?tmdb ?links''','tmp.json')
for x in sorted(b,key=lambda x:-int(x['links']['value'])): print(x['l']['value'],x['tmdb']['value'],x['links']['value'],x.get('y',{}).get('value'))
