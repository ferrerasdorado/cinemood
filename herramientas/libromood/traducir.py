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

def translate(text):
    prompt = ('You are a professional English (en) to Spanish (es) translator. Your goal is to accurately convey the meaning and nuances of the original English text while adhering to Spanish (Spain) grammar, vocabulary, and cultural sensitivities. Produce only the Spanish translation, without any additional explanations or commentary. Please translate the following English text into Spanish:\n\n\n' + text)
    data = json.dumps(dict(model=MODEL, stream=False, messages=[dict(role='user', content=prompt)], options=dict(temperature=0, num_ctx=4096))).encode()
    with urlopen(Request('http://127.0.0.1:11434/api/chat',data,{'Content-Type':'application/json'}),timeout=600) as response:
        res = json.load(response)
    if not res.get('done') or res.get('done_reason') == 'length' or not res['message']['content'].strip():
        raise ValueError('Respuesta incompleta. Reintenta con el mismo EPUB.')
    return res['message']['content'].strip()

def convert(raw, translator=translate, cache=None):
    out = io.BytesIO()
    seen = 0
    with zipfile.ZipFile(io.BytesIO(raw)) as z, zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dest:
        names = z.namelist()
        if len(names)>6000 or len(set(names))!=len(names) or sum(i.file_size for i in z.infolist())>250*1024**2:
            raise ValueError('Archivo demasiado grande o con entradas repetidas.')
        if any(i.flag_bits & 1 for i in z.infolist()) or 'META-INF/encryption.xml' in names:
            raise ValueError('El EPUB contiene recursos cifrados u ofuscados.')
        if 'META-INF/container.xml' not in names or 'mimetype' not in names or z.read('mimetype').strip()!=b'application/epub+zip':
            raise ValueError('Se necesita un EPUB válido.')
        dest.writestr('mimetype',b'application/epub+zip',zipfile.ZIP_STORED)
        def walk(node,active=False):
            nonlocal seen
            tag = node.localName
            if tag in ('style','script','code','pre','math','svg','noscript'): return
            if node.nodeType == node.ELEMENT_NODE:
                for attr in ('lang','xml:lang'):
                    if node.getAttribute(attr).lower().split('-')[0]=='en': node.setAttribute(attr,'es')
                if tag=='language' and node.firstChild and node.firstChild.nodeType==3:
                    if node.firstChild.data.lower().strip().split('-')[0] in ('en','eng'): node.firstChild.data='es'
                active = active or tag in ('body','title','navLabel','docTitle')
            if active and node.nodeType in (3,4) and re.search('[a-zA-Z]',node.data):
                parts = re.split(r'(\s+)',node.data)
                chunks, buf = [], ''
                for part in parts:
                    if len(buf)+len(part)>1400 and buf:
                        chunks.append(buf)
                        buf=''
                    if len(part)>1400: raise ValueError('Fragmento de texto demasiado largo.')
                    buf += part
                chunks.append(buf)
                def one(piece):
                    t=piece.strip()
                    if not re.search('[a-zA-Z]',t): return piece
                    key=hashlib.sha256((MODEL+t).encode()).hexdigest()
                    f=cache/key if cache else None
                    if f and f.exists(): result=f.read_text(encoding='utf8')
                    else:
                        result=translator(t)
                        if f:
                            tmp=f.with_suffix('.tmp')
                            tmp.write_text(result,encoding='utf8')
                            tmp.replace(f)
                    return piece.replace(t,result,1)
                node.data=''.join(map(one,chunks))
                seen+=1
            for child in node.childNodes: walk(child,active)
        for name in names:
            if name=='mimetype': continue
            data=z.read(name)
            if name.lower().endswith(('.xhtml','.html','.htm','.opf','.ncx')):
                if b'<!ENTITY' in data.upper(): raise ValueError('XML con entidades personalizadas no admitido.')
                doc=dom.parseString(data)
                walk(doc.documentElement)
                data=doc.toxml(encoding='utf-8')
                dom.parseString(data).unlink()
                doc.unlink()
            dest.writestr(name,data)
        if not seen: raise ValueError('No se encontró texto traducible.')
    return out.getvalue()

PAGE = r"""<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>LibroMood · Traducir</title><style>body{background:#12141b;color:#f6f5ee;font:18px/1.6 system-ui;max-width:35rem;margin:10vh auto;padding:24px}button,a{background:#b8ead4;color:#10231f;padding:14px;border:0;border-radius:12px;font-weight:bold}p{color:#ccd2dc}input{max-width:100%}</style>
<small>LIBROMOOD &nbsp; / &nbsp; TRADUCCIÓN LOCAL</small><h1>Del inglés al castellano</h1>
<input type=file accept=".epub" id=file><p id=book>Elige un EPUB sin cifrar que puedas traducir.</p>
<button id=start disabled>Traducir y descargar</button><p id=statusText role=status></p><a id=result hidden>Guardar traducción</a>
<script>
let source;
function setBook(b,n){source=b;book.textContent=n;start.disabled=!b;result.hidden=true}
file.onchange=()=>setBook(file.files[0],file.files[0]?.name||'Elige un EPUB');
addEventListener('message',e=>{
 if(e.source!==opener||!['https://cinemood.es','https://www.cinemood.es'].includes(e.origin)||!(e.data?.epub instanceof Blob)||file.disabled)return;
 setBook(e.data.epub,e.data.name);window.opener=null;
});
if(opener)opener.postMessage('libromood-ready','*');
start.onclick=async()=>{
 start.disabled=file.disabled=true;result.hidden=true;statusText.textContent='Traduciendo… Mantén el Mac despierto y esta ventana abierta.';
 try{
 const r=await fetch('/translate',{method:'POST',headers:{'X-LibroMood':'1'},body:source});
 if(!r.ok)throw Error(await r.text());
 result.href=URL.createObjectURL(await r.blob());result.download=book.textContent.replace(/\.epub$/i,'')+'-ES.epub';
 result.hidden=false;result.click();statusText.textContent='Traducción terminada. El original se conserva.';
 }catch(e){statusText.textContent=e.message}
 finally{start.disabled=file.disabled=false}
};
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
        if self.path!='/translate' or self.headers.get('Host')!=f'{HOST}:{PORT}' or self.headers.get('Origin')!=ORIGIN or self.headers.get('X-LibroMood')!='1':
            return self.send(403,'Origen no permitido.')
        size=self.headers.get('Content-Length','')
        if not size.isdigit() or not 0<int(size)<=LIMIT: return self.send(413,'Máximo 100 MB.')
        if not lock.acquire(False): return self.send(409,'Hay otra traducción en curso.')
        try:
            raw=self.rfile.read(int(size))
            cache=Path.home()/'.libromood'/hashlib.sha256(raw).hexdigest()
            cache.mkdir(mode=0o700,parents=True,exist_ok=True)
            data=convert(raw,cache=cache)
            for path in cache.glob('?'*64): path.unlink()
            cache.rmdir()
            self.send(200,data,'application/epub+zip')
        except (ValueError,zipfile.BadZipFile,ExpatError) as exc: self.send(400,'EPUB no procesable. '+str(exc))
        except Exception as exc:
            print(type(exc).__name__)
            self.send(502,'Comprueba Ollama, translategemma:12b y el espacio disponible. Reintenta con el mismo archivo.')
        finally: lock.release()

if __name__=='__main__':
    with ThreadingHTTPServer((HOST,PORT),Handler) as server:
        print(ORIGIN)
        webbrowser.open(ORIGIN)
        server.serve_forever()
