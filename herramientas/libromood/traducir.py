"""LibroMood en el Mac. Python 3.10+ y Ollama con translategemma:12b."""
import io, json, re, threading, zipfile, hashlib, webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from xml.dom import minidom as dom
from xml.parsers.expat import ExpatError

HOST = '127.0.0.1'
PORT = 8765
ORIGIN = f'http://{HOST}:{PORT}'
MODEL = 'translategemma:12b'
LIMIT = 100 * 1024**2
lock = threading.Lock()

def translate(text, terms=None):
    prompt = ('You are a professional English (en) to Spanish (es) translator. Your goal is to accurately convey the meaning and nuances of the original English text while adhering to Spanish (Spain) grammar, vocabulary, and cultural sensitivities. Produce only the Spanish translation, without any additional explanations or commentary. Please translate the following English text into Spanish:\n\n\n' + text)
    if terms: prompt=prompt.replace("Produce only", "Use this glossary: "+json.dumps(terms,ensure_ascii=False)+". Produce only",1)
    data = json.dumps(dict(model=MODEL, stream=False, messages=[dict(role='user', content=prompt)], options=dict(temperature=0, num_ctx=4096))).encode()
    with urlopen(Request('http://127.0.0.1:11434/api/chat',data,{'Content-Type':'application/json'}),timeout=600) as response:
        res = json.load(response)
    if not res.get('done') or res.get('done_reason') == 'length' or not res['message']['content'].strip():
        raise ValueError('Respuesta incompleta. Reintenta con el mismo EPUB.')
    return res['message']['content'].strip()


import time, base64

class Cancelled(Exception): pass

class Job:
    def __init__(self, token):
        self.token = token
        self.cv = threading.Condition()
        self.paused = self.cancelled = False
        self.total = self.done = self.reused = 0
        self.started = self.since = time.monotonic()
        self.idle = 0
        self.section = ''
    def control(self, cmd):
        with self.cv:
            now=time.monotonic()
            if cmd=='pause' and not self.paused:
                self.paused=True
                self.since=now
            elif cmd=='resume' and self.paused:
                self.idle+=now-self.since
                self.paused=False
            elif cmd=='cancel': self.cancelled=True
            self.cv.notify_all()
            seconds=(self.since if self.paused else now)-self.started-self.idle
            fresh=self.done-self.reused
            eta=round(seconds*(self.total-self.done)/fresh) if fresh>=3 else None
            return dict(done=self.done,total=self.total,reused=self.reused,paused=self.paused,
                        section=self.section,eta=eta,cancelled=self.cancelled)
    def check(self):
        with self.cv:
            self.cv.wait_for(lambda: not self.paused or self.cancelled)
            if self.cancelled: raise Cancelled()

active=None

def glossary(text):
    terms={}
    for line in text.splitlines():
        if not line.strip(): continue
        key,_,value=line.partition('=')
        if not key.strip() or not value.strip() or max(len(key),len(value))>100 or len(terms)>=40:
            raise ValueError('Usa hasta 40 líneas con la forma nombre=nombre.')
        terms[key.strip()]=value.strip()
    return terms

def fragments(text):
    while len(text)>1400:
        point=max((m.end() for m in re.finditer(r'[.!?][”’"]?\s+',text[:1400])),default=0)
        if point<500: point=text.rfind(' ',0,1400)+1
        if not point: raise ValueError('Fragmento de texto demasiado largo.')
        yield text[:point]
        text=text[point:]
    if text: yield text

def prepare(doc):
    groups=[]
    def walk(node,active=False,group=None):
        tag=node.localName
        if tag in ('style','script','code','pre','math','svg','noscript'): return
        if node.nodeType==node.ELEMENT_NODE:
            for attr in ('lang','xml:lang'):
                if node.getAttribute(attr).lower().split('-')[0]=='en': node.setAttribute(attr,'es')
            if tag=='language' and node.firstChild and node.firstChild.nodeType==3:
                if node.firstChild.data.lower().strip().split('-')[0] in ('en','eng'): node.firstChild.data='es'
            active=active or tag in ('body','title','navLabel','docTitle')
            if tag in ('p','li','h1','h2','h3','h4','h5','h6','td','figcaption'):
                group=[]
                groups.append(group)
        if active and node.nodeType in (3,4) and re.search('[a-zA-Z]',node.data):
            if group is None: groups.append([node])
            else: group.append(node)
        for child in node.childNodes: walk(child,active,group)
    walk(doc.documentElement)
    return [g for g in groups if g]

def convert(raw, translator=translate, cache=None, job=None, terms=None):
    job=job or Job('')
    terms=terms or {}
    memory={}
    def remember(t):
        return t in memory or (cache and (cache/hashlib.sha256(json.dumps([MODEL,terms,t],sort_keys=True).encode()).hexdigest()).exists())
    out=io.BytesIO()
    def render(t):
        job.check()
        if t in memory: return memory[t]
        key=hashlib.sha256(json.dumps([MODEL,terms,t],sort_keys=True).encode()).hexdigest()
        f=cache/key if cache else None
        if f and f.exists():
            result=f.read_text(encoding='utf8')
        else:
            relevant={a:b for a,b in terms.items() if re.search(r'(?<!\w)'+re.escape(a)+r'(?!\w)',t)}
            if t in relevant: result=relevant[t]
            elif relevant and translator is translate: result=translate(t,relevant)
            else: result=translator(t)
            if not result.strip(): raise ValueError('El modelo devolvió texto vacío.')
            if f:
                tmp=f.with_suffix('.tmp')
                tmp.write_text(result,encoding='utf8')
                tmp.replace(f)
        memory[t]=result
        return result
    def translate_group(g):
        job.check()
        texts=[n.data.strip() for n in g]
        if all(remember(t) for t in texts): job.reused+=1
        sep=' ⟦|⟧ '
        translated=None
        if translator is translate and 1<len(g)<=12 and len(sep.join(texts))<1400 and not any('⟦' in x for x in texts):
            combined=render(sep.join(texts))
            items=[p.strip() for p in combined.split('⟦|⟧')]
            if len(items)==len(g) and all(items): translated=items
        for i,node in enumerate(g):
            t=texts[i]
            if translated: result=translated[i]
            else:
                result=''.join(p.replace(p.strip(),render(p.strip()),1) if re.search('[a-zA-Z]',p) else p for p in fragments(t))
            if not result.strip(): raise ValueError('Falta un fragmento traducido.')
            node.data=node.data.replace(t,result,1)
        job.done+=1
        job.check()
    with zipfile.ZipFile(io.BytesIO(raw)) as z, zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dest:
        names = z.namelist()
        if len(names)>6000 or len(set(names))!=len(names) or sum(i.file_size for i in z.infolist())>250*1024**2:
            raise ValueError('Archivo demasiado grande o con entradas repetidas.')
        if any(i.flag_bits & 1 for i in z.infolist()) or 'META-INF/encryption.xml' in names:
            raise ValueError('El EPUB contiene recursos cifrados u ofuscados.')
        if 'META-INF/container.xml' not in names or 'mimetype' not in names or z.read('mimetype').strip()!=b'application/epub+zip':
            raise ValueError('Se necesita un EPUB válido.')
        dest.writestr('mimetype',b'application/epub+zip',zipfile.ZIP_STORED)
        def parse(data):
            if b'<!ENTITY' in data.upper(): raise ValueError('XML con entidades personalizadas no admitido.')
            doc=dom.parseString(data)
            return doc,prepare(doc)
        pages=[n for n in names if n.lower().endswith(('.xhtml','.html','.htm','.opf','.ncx'))]
        for name in pages:
            job.check()
            doc,groups=parse(z.read(name))
            job.total+=len(groups)
            doc.unlink()
        if not job.total: raise ValueError('No se encontró texto traducible.')
        for name in names:
            if name=='mimetype': continue
            job.check()
            data=z.read(name)
            if name in pages:
                job.section=name.split('/')[-1]
                doc,groups=parse(data)
                for g in groups: translate_group(g)
                data=doc.toxml(encoding='utf-8')
                dom.parseString(data).unlink()
                doc.unlink()
            dest.writestr(name,data)
        if job.done!=job.total: raise ValueError('Traducción incompleta.')
    return out.getvalue()

def redeem(ticket):
    if not re.fullmatch('[a-f0-9-]{36}',ticket): return None
    req=Request('https://qdkoksbclukpdvhgrucg.supabase.co/rest/v1/rpc/cm_canjear_traduccion',
                json.dumps(dict(p_ticket=ticket)).encode(),{'Content-Type':'application/json','apikey':'sb_publishable_mEC3C3ZxRmSk8EKSm0HTSw_73a4bOMt'})
    with urlopen(req, timeout=15) as response:
        profile=json.load(response)
    return profile if profile in ('774056ea-3002-425d-86bf-f07f07ca7824','b0f417cd-c7ea-46d4-9a63-85b3a9ba7697') else None

PAGE = r"""<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>LibroMood · Traducir</title><style>body{background:#12141b;color:#f6f5ee;font:18px/1.6 system-ui;max-width:35rem;margin:10vh auto;padding:24px}button,a{background:#b8ead4;color:#10231f;padding:14px;border:0;border-radius:12px;font-weight:bold}p{color:#ccd2dc}input{max-width:100%}</style>
<small>LIBROMOOD &nbsp; / &nbsp; TRADUCCIÓN LOCAL</small><h1>Del inglés al castellano</h1>
<p id="msg" role="status">Abre la ficha del libro en CineMood con un perfil autorizado y pulsa Traducir en este Mac.</p>
<section id="panel" hidden><input type=file id="pick" accept=".epub"><p id="book"></p>
<details><summary>Glosario opcional</summary><p>Un término por línea. Para conservar un nombre escribe Nora=Nora.</p>
<textarea id="terms" rows="4" maxlength="1800" style="width:95%;padding:10px" placeholder="The Watch=La Guardia"></textarea></details>
<p><button id="go" disabled>Traducir y descargar</button></p>
<div id="running" hidden><progress id="bar" style="width:100%"></progress><p id="info"></p>
<button id="pause">Pausar</button> <button id="cancel">Cancelar</button></div>
<a id="result" hidden>Guardar traducción</a></section>
<script>
const el=id=>document.getElementById(id);
let source,parentOrigin,requestId,job,paused=false;
function setBook(b,n){
 source=b;el('book').textContent=n;el('go').disabled=!b;el('result').hidden=true
}
el('pick').onchange=()=>setBook(el('pick').files[0],el('pick').files[0]?.name||'Elige un EPUB');
async function control(cmd){
 const current=job;
 if(!current)return;
 try{
 const r=await fetch('/'+cmd,{method:'POST',headers:{'X-LibroMood':current}});
 if(!r.ok||job!==current)return;
 const d=await r.json();if(job!==current)return;
 paused=d.paused;
 el('pause').textContent=paused?'Continuar':'Pausar';
 el('bar').max=d.total||1;el('bar').value=d.done;
 const eta=d.eta===null?'Calculando tiempo':Math.ceil(d.eta/60)+' min aprox.';
 el('info').textContent=d.cancelled?'Cancelando tras el fragmento actual…':(paused?'En pausa · ':'')+Math.floor(d.done*100/(d.total||1))+' % · '+d.done+' de '+d.total+' bloques · '+d.section+' · '+eta;
 }catch{}
}
el('pause').onclick=()=>control(paused?'resume':'pause');
el('cancel').onclick=()=>control('cancel');
el('go').onclick=()=>{
 if(!source||!opener||!parentOrigin)return;
 requestId=crypto.randomUUID();
 el('go').disabled=true;el('msg').textContent='Comprobando perfil…';
 opener.postMessage({type:'lm-ticket',requestId},parentOrigin);
 setTimeout(()=>{if(requestId&&!job){requestId=null;el('go').disabled=false;el('msg').textContent='Vuelve a abrir la ficha con un perfil autorizado.'}},20000);
};
addEventListener('message',async e=>{
 if(!opener||e.source!==opener||!['https://cinemood.es','https://www.cinemood.es'].includes(e.origin))return;
 const m=e.data;
 if(m?.type==='lm-close'){if(job)control('cancel');location.replace('about:blank');return}
 if(m?.type==='lm-book'&&!parentOrigin){
 parentOrigin=e.origin;el('panel').hidden=false;el('msg').textContent='Usa un EPUB sin cifrar que puedas traducir. Mantén abierta la ficha.';
 setBook(m.epub instanceof Blob?m.epub:null,m.name||'Elige un EPUB');return
 }
 if(m?.type!=='lm-start'||!requestId||requestId!==m.requestId||job)return;
 job=requestId;requestId=null;
 el('go').disabled=el('pick').disabled=el('terms').disabled=true;
 el('running').hidden=false;el('result').hidden=true;el('info').textContent='Preparando el libro…';
 el('bar').removeAttribute('value');el('msg').textContent='Mantén el Mac despierto y la ventana abierta.';
 const timer=setInterval(()=>control('status'),1500);
 try{
 const r=await fetch('/translate',{method:'POST',headers:{'X-LibroMood':job,'X-Ticket':m.ticket,'X-Terms':btoa(unescape(encodeURIComponent(el('terms').value)))},body:source});
 if(!r.ok)throw Error(await r.text());
 const a=el('result');if(a.href)URL.revokeObjectURL(a.href);
 a.href=URL.createObjectURL(await r.blob());a.download=el('book').textContent.replace(/\.epub$/i,'')+'-ES.epub';
 a.hidden=false;a.click();el('msg').textContent='Traducción terminada. El original se conserva.';
 }catch(err){el('msg').textContent=err.message}
 finally{clearInterval(timer);job=null;el('running').hidden=true;el('go').disabled=el('pick').disabled=el('terms').disabled=false}
});
if(opener)opener.postMessage('libromood-ready','*');
</script></html>"""
class Handler(BaseHTTPRequestHandler):
    def send(self,status,data,mime='text/plain; charset=utf-8'):
        if isinstance(data,str): data=data.encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.path!='/' or self.headers.get('Host')!=f'{HOST}:{PORT}': return self.send(404,'')
        self.send(200,PAGE,'text/html; charset=utf-8')
    def do_POST(self):
        global active
        if self.headers.get('Host')!=f'{HOST}:{PORT}' or self.headers.get('Origin')!=ORIGIN or not re.fullmatch('[a-f0-9-]{36}',self.headers.get('X-LibroMood','')):
            return self.send(403,'Origen no permitido.')
        token=self.headers['X-LibroMood']
        if self.path in ('/status','/cancel','/pause','/resume'):
            current=active
            if not current or current.token!=token: return self.send(404,'')
            return self.send(200,json.dumps(current.control(self.path[1:])),'application/json')
        if self.path!='/translate': return self.send(404,'')
        size=self.headers.get('Content-Length','')
        if not size.isdigit() or not 0<int(size)<=LIMIT: return self.send(413,'Máximo 100 MB.')
        if not lock.acquire(False): return self.send(409,'Hay otra traducción en curso.')
        try:
            active=Job(token)
            profile=redeem(self.headers.get('X-Ticket',''))
            if not profile: return self.send(403,'Perfil sin acceso o permiso caducado.')
            terms=glossary(base64.b64decode(self.headers.get('X-Terms',''),validate=True).decode())
            raw=self.rfile.read(int(size))
            cache=Path.home()/'.libromood'/profile/hashlib.sha256(raw).hexdigest()
            cache.mkdir(mode=0o700,parents=True,exist_ok=True)
            data=convert(raw,cache=cache,job=active,terms=terms)
            for path in cache.glob('?'*64): path.unlink()
            cache.rmdir()
            self.send(200,data,'application/epub+zip')
        except Cancelled: self.send(409,'Cancelada. Vuelve a elegir el mismo archivo y glosario para continuar.')
        except (ValueError,zipfile.BadZipFile,ExpatError) as exc: self.send(400,'EPUB no procesable. '+str(exc))
        except Exception as exc:
            print(type(exc).__name__)
            self.send(502,'Comprueba Ollama, translategemma:12b y el espacio disponible. Reintenta con el mismo archivo.')
        finally:
            active=None
            lock.release()

if __name__=='__main__':
    import cola_nas
    cola_nas.start(convert,lock)
    with ThreadingHTTPServer((HOST,PORT),Handler) as server:
        print(ORIGIN)
        print('Abre la ficha en LibroMood con tu perfil autorizado.')
        server.serve_forever()
