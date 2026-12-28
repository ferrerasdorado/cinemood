// Vincular la tele (supabase/functions/tv-login): límite de códigos, no pisar una vinculación,
// id de la sesión de la tele (para poder quitarla) y nombre que se ve en el móvil
import test from 'node:test';
import A from 'node:assert';
import { LIMITES, esUuid, huellaIp, ipCliente, limiteCrear, nombreTele, sessionIdDeJwt, yaVinculado } from '../supabase/functions/tv-login/logica.ts';

const cab = o => ({ get: n => o[n] ?? null });
const b64url = o => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const jwt = carga => `${b64url({ alg: 'HS256' })}.${b64url(carga)}.firma`;

test('la IP sale de cf-connecting-ip, si no del primer x-forwarded-for, si no de x-real-ip', () => {
  A.strictEqual(ipCliente(cab({ 'cf-connecting-ip': '1.2.3.4', 'x-forwarded-for': '9.9.9.9' })), '1.2.3.4');
  A.strictEqual(ipCliente(cab({ 'x-forwarded-for': ' 5.6.7.8 , 10.0.0.1' })), '5.6.7.8');
  A.strictEqual(ipCliente(cab({ 'x-real-ip': '7.7.7.7' })), '7.7.7.7');
  A.strictEqual(ipCliente(cab({})), '');
});

test('la IP se guarda como huella, estable y sin la IP en claro', async () => {
  const h = await huellaIp('1.2.3.4');
  A.match(h, /^[0-9a-f]{32}$/);
  A.strictEqual(h, await huellaIp('1.2.3.4'));
  A.notStrictEqual(h, await huellaIp('1.2.3.5'));
  A.ok(!h.includes('1.2.3.4'));
});

test('límite de códigos: por IP y en total', () => {
  A.strictEqual(limiteCrear(0, 0), null);
  A.strictEqual(limiteCrear(LIMITES.porIp - 1, LIMITES.global - 1), null);
  A.strictEqual(limiteCrear(LIMITES.porIp, 0), 'demasiados');
  A.strictEqual(limiteCrear(0, LIMITES.global), 'demasiados');
  // una tele normal pide un código cada 5 minutos: nunca debe toparse con el límite
  A.ok(LIMITES.porIp >= Math.ceil(LIMITES.ventanaMs / (5 * 60 * 1000)) + 2);
});

test('un código ya vinculado no se vuelve a vincular', () => {
  A.ok(!yaVinculado({ listo: false, access_token: null, refresh_token: null }));
  A.ok(yaVinculado({ listo: true }));
  A.ok(yaVinculado({ listo: false, access_token: 'x' }));
  A.ok(yaVinculado({ listo: false, refresh_token: 'x' }));
  A.ok(!yaVinculado(null));
});

test('session_id del access token de la tele', () => {
  const id = '3f2c1a9e-8b7d-4c6e-9f10-112233445566';
  A.strictEqual(sessionIdDeJwt(jwt({ sub: 'u', session_id: id, nombre: 'Tele ñ' })), id);
  A.strictEqual(sessionIdDeJwt(jwt({ sub: 'u' })), null);
  A.strictEqual(sessionIdDeJwt(jwt({ session_id: 'no-es-uuid' })), null);
  A.strictEqual(sessionIdDeJwt('basura'), null);
  A.strictEqual(sessionIdDeJwt(''), null);
  A.ok(esUuid(id) && !esUuid('x') && !esUuid(null));
});

test('nombre de la tele: el que llegue, limpio; si no, Android TV o Tele', () => {
  A.strictEqual(nombreTele('  Tele del  salón ', null), 'Tele del salón');
  A.strictEqual(nombreTele('<b>Hola</b>', null), 'bHola/b');
  A.strictEqual(nombreTele('x'.repeat(80), null).length, 40);
  A.strictEqual(nombreTele('', 'okhttp/4.12.0'), 'Android TV');
  A.strictEqual(nombreTele(undefined, 'Mozilla/5.0 (X11; Linux x86_64)'), 'Tele');
  A.strictEqual(nombreTele(42, null), 'Tele');
});

test('móvil: mensajes de error en español, lista de teles y sin alert/confirm/prompt del navegador', async () => {
  const fs = await import('node:fs');
  const s = fs.readFileSync(new URL('../js/vincular-tv.js', import.meta.url), 'utf8');
  for (const clave of ['codigo_desconocido', 'caducado', 'ya_vinculado', 'sesion_invalida'])
    A.match(s, new RegExp(clave + ':\\s*\''), `falta el mensaje de ${clave}`);
  A.ok(s.includes("_tvFn('listar')") && s.includes("_tvFn('quitar'"), 'falta listar o quitar');
  A.ok(s.includes('No hay ninguna tele vinculada'), 'falta el texto de lista vacía');
  A.ok(!/(^|[^.\w])(alert|confirm|prompt)\(/m.test(s), 'usa un diálogo del navegador');
});
