import io, zipfile, tempfile
from pathlib import Path
from traducir import convert

def sample(encrypted=False):
    f=io.BytesIO()
    with zipfile.ZipFile(f,'w') as z:
        z.writestr('mimetype','application/epub+zip')
        z.writestr('META-INF/container.xml','<container/>')
        if encrypted: z.writestr('META-INF/encryption.xml','<encryption/>')
        z.writestr('x.opf','<package><language>en</language></package>')
        z.writestr('x.xhtml','<html lang="en"><body><p>Hello <a href="#x"><em>world</em></a>!</p></body></html>')
        z.writestr('pic.jpg',b'img')
    return f.getvalue()

with tempfile.TemporaryDirectory() as d:
    cache=Path(d)
    source=sample()
    try: convert(source,{'Hello':'Hola'}.__getitem__,cache)
    except KeyError: pass
    out=convert(source,{'world':'mundo'}.__getitem__,cache)
    with zipfile.ZipFile(io.BytesIO(out)) as z:
        assert z.testzip() is None and z.read('pic.jpg')==b'img'
        assert b'Hola <a href="#x"><em>mundo</em></a>!' in z.read('x.xhtml')
        assert b'lang="es"' in z.read('x.xhtml')
        assert b'<language>es</language>' in z.read('x.opf')
        assert z.infolist()[0].compress_type==0
    try: convert(sample(True))
    except ValueError: pass
    else: raise AssertionError('Cifrado')
print('OK')
