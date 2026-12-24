import json, sys
c=json.load(open('cruce.json',encoding='utf-8'))
t=json.load(open('tema.json',encoding='utf-8'))
lab=json.load(open('titulos.json',encoding='utf-8'))
r1=json.load(open('r1.json',encoding='utf-8'))['results']['bindings']
pub={}
import re
for x in r1:
    m=re.match(r'^(\d+)-',x.get('pub',{}).get('value','x'))
    if m:
        q=x['f']['value'].split('/')[-1]; y=int(m.group(1)); pub[q]=min(pub.get(q,9999),y)
# años de estreno para los de tema (r4 no traía pub): consulta aparte si falta
por={}
for o in c: o['fuente']='wikidata'; por[o['tmdb']]=o
r2=json.load(open('r2.json',encoding='utf-8'))['results']['bindings']
lt=json.load(open('lug_tema.json',encoding='utf-8')); pt=json.load(open('pub_tema.json'))
for o in t:
    if o['tmdb'] in por: continue
    o['lug']=list(lt.get(o['q'],{}).values()); o['pub']=pt.get(o['q'])
    if not o['pub']: continue
    por[o['tmdb']]=o
json.dump(list(por.values()),open('unido.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(por))
