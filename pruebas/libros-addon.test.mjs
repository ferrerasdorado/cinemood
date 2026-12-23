import test from 'node:test';
import A from 'node:assert';
import { mismoAutor, mismoTitulo, leerOpds, leerFichaOpds, leerWikisource, elegirIA, deOL, sinRepetir, enEspanol, ordenar, addon, urlArchivo } from '../supabase/functions/libros-addon/index.ts';

test('el mismo autor aunque cambie el orden o falte el nombre completo', () => {
  A.ok(mismoAutor('Alas, Leopoldo, 1852-1901', 'Leopoldo Alas'));
  A.ok(mismoAutor('Miguel de Cervantes Saavedra', 'Cervantes Saavedra, Miguel de'));
  A.ok(!mismoAutor('Bram Stoker', 'Anne Collins'));
  A.ok(!mismoAutor('', 'Bram Stoker'));
});
test('el mismo título: con subtítulo sí, con otra palabra no', () => {
  A.ok(mismoTitulo('Drácula', 'Dracula'));
  A.ok(mismoTitulo('Fortunata y Jacinta', 'Fortunata y Jacinta: dos historias de casadas'));
  A.ok(!mismoTitulo('Dracula', "Dracula's Guest"));
});
test('OPDS: libros con su idioma, y fuera lo que no es un libro', () => {
  const x = leerOpds('<entry><id>https://www.gutenberg.org/ebooks/search.opds/</id><title>Sort</title></entry><entry><id>https://www.gutenberg.org/ebooks/17073.opds</id><title>La Regenta (Spanish)</title><content type="text">Leopoldo Alas</content></entry><entry><id>https://www.gutenberg.org/ebooks/1.opds</id><title>A &amp; B (Spanish) (Tagalog)</title><content type="text">9 downloads</content></entry>');
  A.deepEqual(x, [{ id: '17073', titulo: 'La Regenta', autor: 'Leopoldo Alas', idiomas: ['Spanish'] }, { id: '1', titulo: 'A & B', autor: '', idiomas: ['Spanish', 'Tagalog'] }]);
});
test('OPDS: los audiolibros, con otro icono, no salen', () => {
  const e = (id, ico) => `<entry><id>https://www.gutenberg.org/ebooks/${id}.opds</id><title>T${id} (Spanish)</title><link rel="t" href="data:image/png;base64,${ico}"/></entry>`;
  A.deepEqual(leerOpds(e(1, 'AA') + e(2, 'BB') + e(3, 'AA')).map((x) => x.id), ['1', '3']);
});
test('ficha OPDS: elige el EPUB3 y lee todos los idiomas', () => {
  const l = (t, n, u) => `<link type="application/epub+zip" rel="http://opds-spec.org/acquisition" title="${t}" length="${n}" href="${u}"/>`;
  const x = leerFichaOpds('<entry><title>Marianela</title><content type="xhtml"></content><id>urn:gutenberg:17340:3</id><author><name>Pérez Galdós, Benito</name></author><dcterms:language>en</dcterms:language><dcterms:language>es</dcterms:language>' + l('EPUB (older)', 5, 'https://www.gutenberg.org/a') + l('EPUB3 (E-readers)', 7, 'https://www.gutenberg.org/b') + '</entry>');
  A.deepEqual([x.titulo, x.autor, x.idioma, x.epub.url, x.epub.bytes], ['Marianela', 'Benito Pérez Galdós', ['en', 'es'], 'https://www.gutenberg.org/b', 7]);
});
test('Wikisource: saca del HTML el EPUB, la cabecera y las categorías', () => {
  const x = leerWikisource('<a title="EPUB" href="https://ws-export.wmcloud.org/?format=epub&amp;lang=es&amp;page=La_Regenta">x</a><div id="headertemplate"><b>La Regenta</b> de Leopoldo Alas</div><a title="Categoría:Novelas de Leopoldo Alas">y</a>');
  A.equal(x.epub, 'https://ws-export.wmcloud.org/?format=epub&lang=es&page=La_Regenta');
  A.match(x.cabecera, /Leopoldo Alas/); A.deepEqual(x.categorias, ['Novelas de Leopoldo Alas']);
});
test('Internet Archive: el más ligero, nunca uno privado o cifrado', () => A.equal(elegirIA([{ name: 'a_lcp.epub', size: '1' }, { name: 'b.epub', size: '2', private: 'true' }, { name: 'c.epub', size: '9' }, { name: 'd.epub', size: '5' }], 'EPUB').name, 'd.epub'));
test('Open Library: título y portada de la edición en español', () => A.deepEqual(deOL({ key: '/works/OL1W', title: 'Dracula', author_name: ['Bram Stoker'], cover_i: 1, first_publish_year: 1897, editions: { docs: [{ title: 'Drácula', cover_i: 2, language: ['spa'] }] } }), { id: 'ol:OL1W', type: 'libro', name: 'Drácula', autor: 'Bram Stoker', poster: 'https://covers.openlibrary.org/b/id/2-L.jpg', anio: 1897 }));
test('un libro sale una sola vez aunque tenga varias ediciones', () => {
  const l = (name, autor) => ({ name, autor });
  A.deepEqual(sinRepetir([l('Patria', 'Fernando Aramburu'), l('PATRIA', 'FERNANDO ARAMBURU'), l('Patria', ''), l('Patria', 'Otro Autor'), l('Ensayo sobre la ceguera / Blindness', 'José Saramago'), l('Ensayo Sobre la Ceguera', 'José Saramago'), l('Ensayo sobre la lucidez', 'José Saramago')]).map((x) => x.name + x.autor), ['PatriaFernando Aramburu', 'PatriaOtro Autor', 'Ensayo sobre la ceguera / BlindnessJosé Saramago', 'Ensayo sobre la lucidezJosé Saramago']);
});
test('un autor en otro alfabeto sale con su nombre en el nuestro', () => A.equal(deOL({ key: '/works/OL2W', title: 'x', author_name: ['村上春樹'], author_alternative_name: ['Мураками', 'Haruki Murakami', 'Murakami'] }).autor, 'Haruki Murakami'));
test('reconoce las ediciones en español por su sinopsis o su título', () => {
  A.ok(enEspanol('Dune', 'En el desértico planeta Arrakis, el agua es el bien más preciado y llorar a los muertos, el símbolo de máxima prodigalidad.'));
  A.ok(!enEspanol('Dune', 'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling.'));
  A.ok(!enEspanol('Joc de Trons', 'En una terra on els estius duren dècades i els hiverns tota una vida, amb els senyors de la guerra i la seva família per davant.'));
  A.ok(enEspanol('El resplandor')); A.ok(!enEspanol('The Shining'));
});
test('distingue buscar un título de buscar a su autor', () => {
  const l = (name, autor, orden) => ({ name, autor, orden, poster: 'x' }), n = (x) => x.map((y) => y.name);
  const dune = [l('Las 999 mujeres', 'Heather Dune', 4), l('El mesías de Dune', 'Frank Herbert', 1), l('Dune', 'Frank Herbert', 0), l('Dune', 'Un Estudio', 2), l('Hijos de Dune', 'Frank Herbert', 3)];
  A.equal(n(ordenar('dune', dune, [], []))[0], 'Dune');
  A.deepEqual(n(ordenar('saramago', [l('Sobre Saramago', 'Otro', 1), l('La viuda', 'José Saramago', 0), l('Caín', 'José Saramago', 2)], [l('Claraboya', 'José Saramago')], [])), ['La viuda', 'Caín', 'Claraboya', 'Sobre Saramago']);
});
test('el puente de archivos no acepta direcciones de fuera', async () => {
  for (const r of ['/archivo/gutenberg/https:%2F%2Fexample.com', '/archivo/otra/1', '/archivo/archive/..%2Fx/epub', '/archivo/wikisource/a%2Fb', '/archivo/gutenberg/%E0', '/archivo/']) A.equal(await urlArchivo(r), '', r);
});
test('rutas: manifest y errores', async () => {
  A.equal((await addon('/manifest.json')).cuerpo.types[0], 'libro');
  for (const [r, e] of [['/nada', 404], ['/meta/libro/x.json', 400], ['/catalog/libro/buscar/search=a.json', 400], ['/catalog/libro/tema/genre=%22x.json', 400], ['/meta/libro/%E0.json', 400]]) A.equal((await addon(r)).estado, e, r);
});
