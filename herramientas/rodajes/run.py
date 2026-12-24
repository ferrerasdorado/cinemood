import json, subprocess, sys, time
def run(q, out):
    for i in range(3):
        r=subprocess.run(['curl','-s','-X','POST','https://query.wikidata.org/sparql','--data-urlencode','query='+q,'-H','Accept: application/sparql-results+json','-A','CineMoodHerramienta/1.0 (uso personal)','--max-time','170'],capture_output=True).stdout
        try:
            d=json.loads(r); json.dump(d,open(out,'w',encoding='utf-8'),ensure_ascii=False); return d['results']['bindings']
        except Exception: print('reintento', r[:200]); time.sleep(5)
    raise SystemExit('falló '+out)
if __name__=='__main__':
    b=run(open(sys.argv[1],encoding='utf-8').read(), sys.argv[2]); print(sys.argv[2], len(b))
