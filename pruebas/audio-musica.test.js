const test = require('node:test'), A = require('node:assert');
const {musicaElegir:E, musicaBusquedas:B, musicaEnlace:L} = require('../js/audio-musica.js');
const r = (artistName, trackName, i=1)=>({artistName, trackName, trackViewUrl:`https://music.apple.com/es/album/x/9?i=${i}&uo=4`});
const t = x => x && x.trackName;
test('limpia lo que añaden las emisoras', ()=>A.equal(B('THE CURE', 'LULLABY (2010 REMASTER)')[0], 'THE CURE LULLABY'));
test('nunca de otro artista', ()=>A.equal(E([r('Rockabye Baby!','Boulevard of Broken Dreams')], 'Green Day', 'Boulevard Of Broken Dreams'), null));
test('nunca otra canción del artista', ()=>A.equal(E([r('ROSALÍA','BESO')], 'Rosalía', 'Despechá'), null));
test('la de estudio antes que directos y versiones raras', ()=>{
  A.equal(t(E([r('Vetusta Morla','Copenhague (En Directo)'), r('Vetusta Morla','Copenhague')], 'Vetusta Morla', 'Copenhague')), 'Copenhague');
  A.equal(t(E([r('LINKIN PARK & JAY-Z','Numb / Encore (Bonus Beat)'), r('LINKIN PARK & JAY-Z','Numb / Encore (Clean Version)'), r('LINKIN PARK & JAY-Z','Numb / Encore')], 'Linkin Park feat. Jay-Z', 'Numb / Encore')), 'Numb / Encore');
});
test('artistas con &, + o / en el nombre', ()=>{ for(const a of ['Simon & Garfunkel','Florence + The Machine','AC/DC']) A.ok(E([r(a,'Tema')], a, 'Tema')); });
test('enlace a la canción, sin seguimiento', ()=>A.equal(L(r('A','B',7)), 'https://music.apple.com/es/album/x/9?i=7'));
