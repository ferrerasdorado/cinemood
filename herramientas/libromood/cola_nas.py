"""Cola SMB de LibroMood. Los archivos permanecen en la carpeta elegida."""
import hashlib, json, os, re, threading, time, uuid
from pathlib import Path
from urllib.request import Request, urlopen

PROFILES={'774056ea-3002-425d-86bf-f07f07ca7824':'MalosPelos',
          'b0f417cd-c7ea-46d4-9a63-85b3a9ba7697':'Alfred'}
CONFIG=Path(__file__).with_name('carpeta-nas.txt')

def validate(ticket,digest):
    req=Request('https://qdkoksbclukpdvhgrucg.supabase.co/rest/v1/rpc/cm_libro_validar',
        json.dumps(dict(p_ticket=ticket,p_huella=digest)).encode(),
        {'Content-Type':'application/json','apikey':'sb_publishable_mEC3C3ZxRmSk8EKSm0HTSw_73a4bOMt'})
    with urlopen(req,timeout=15) as response:
        return json.load(response)

def safe_folder(base,name):
    folder=base/name
    if folder.is_symlink(): raise ValueError('Carpeta no válida')
    folder.mkdir(mode=0o700,exist_ok=True)
    return folder

def atomic(path,data):
    if path.exists() or path.is_symlink(): raise FileExistsError(path)
    tmp=path.with_name('.'+uuid.uuid4().hex+'.part')
    try:
        with tmp.open('xb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        if path.exists(): raise FileExistsError(path)
        tmp.rename(path)
    finally: tmp.unlink(missing_ok=True)

def process(root,path,convert,cache_root,verify=validate):
    match=re.fullmatch(r'(.{1,110})--([0-9a-f-]{36})\.epub',path.name)
    if not match or path.is_symlink() or not path.is_file() or path.stat().st_size>104857600: return False
    title,ticket=match.groups()
    raw=path.read_bytes()
    digest=hashlib.sha256(raw).hexdigest()
    profile=verify(ticket,digest)
    if profile not in PROFILES: return False
    home=safe_folder(root,PROFILES[profile])
    key=re.sub(r'[^ \w.-]','_',title)[:65]+'-'+digest[:12]
    dst=safe_folder(home,'Castellano')/(key+'-ES.epub')
    original=safe_folder(home,'Originales')/(key+'.epub')
    if not dst.exists():
        cache=cache_root/profile/digest
        cache.mkdir(mode=0o700,parents=True,exist_ok=True)
        data=convert(raw,cache=cache)
        atomic(dst,data)
        for part in cache.glob('?'*64): part.unlink()
    if not original.exists(): atomic(original,raw)
    if original.is_symlink() or original.read_bytes()!=raw: raise ValueError('Original distinto')
    if path.read_bytes()==raw and not path.is_symlink() and dst.is_file() and not dst.is_symlink():
        path.unlink()  # ya existe una copia idéntica en Originales
    return True

def start(convert,lock):
    if not CONFIG.exists(): return
    root=Path(CONFIG.read_text().strip())
    if not root.is_absolute() or root.parts[1:2]!=('Volumes',) or len(root.parts)<4:
        print('Selecciona una carpeta del volumen NAS.'); return
    mount=Path('/Volumes')/root.parts[2]
    def run():
        seen={}
        while True:
            try:
                if mount.is_mount() and root.is_dir() and root.resolve()==root:
                    inbox=safe_folder(root,'Cola')
                    for p in inbox.glob('*--*.epub'):
                        if p.is_symlink(): continue
                        stamp=(p.stat().st_size,p.stat().st_mtime_ns)
                        old=seen.get(p)
                        if not old or old[0]!=stamp:
                            seen[p]=(stamp,time.monotonic()+10);continue
                        if old[1]>time.monotonic() or not lock.acquire(False): continue
                        try:
                            if process(root,p,convert,Path.home()/'.libromood'): seen.pop(p,None)
                            else: seen[p]=(stamp,time.monotonic()+600)
                        except Exception as e:
                            print('Cola NAS en espera:',type(e).__name__,flush=True)
                            seen[p]=(stamp,time.monotonic()+120)
                        finally: lock.release()
            except (OSError,ValueError) as e: print('NAS no disponible:',type(e).__name__,flush=True)
            time.sleep(12)
    threading.Thread(target=run,daemon=True).start()
