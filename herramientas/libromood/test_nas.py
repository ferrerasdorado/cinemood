import tempfile,uuid,hashlib
from pathlib import Path
from cola_nas import process,PROFILES
from traducir import convert
from test_traducir import sample
with tempfile.TemporaryDirectory() as temp:
    root=Path(temp)
    inbox=root/'Cola'
    inbox.mkdir()
    ticket=str(uuid.uuid4())
    path=inbox/('Book--'+ticket+'.epub')
    raw=sample()
    path.write_bytes(raw)
    def render(raw,cache):
        return convert(raw,lambda text: {'Hello':'Hola','world':'mundo'}[text],cache)
    assert not process(root,path,render,root/'cache',lambda *_:None)
    assert path.exists()
    for profile,name in PROFILES.items():
        def verify(t,h):
            assert t==ticket and h==hashlib.sha256(raw).hexdigest()
            return profile
        path.write_bytes(raw)
        assert process(root,path,render,root/'cache',verify)
        assert not path.exists()
        assert next((root/name/'Originales').glob('*.epub')).read_bytes()==raw
        assert next((root/name/'Castellano').glob('*-ES.epub')).stat().st_size>0
print('OK NAS')
