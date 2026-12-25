import assert from 'node:assert/strict'
import {addon,fichasZLibrary} from './index.ts'
const card='<z-bookcard href="/book/1234/abcdef/test.html" extension="EPUB" language="English"><a slot="title">Test &amp; book</a><span slot="author">Jane</span></z-bookcard>';
assert.equal(fichasZLibrary(card+card).length,1)
assert.equal(fichasZLibrary(card)[0].titulo,'Test & book')
assert.deepEqual(fichasZLibrary(card.replace('EPUB','PDF')),[])
assert.deepEqual(fichasZLibrary(card.replace('English','Russian')),[])
assert.throws(()=>fichasZLibrary(card.replace('/book','https://invalid.example/book')))
assert.throws(()=>fichasZLibrary('<html>Sign in</html>'))
globalThis.fetch=async (u,opts)=>{assert.equal(opts.redirect,'manual');assert.ok(u.includes('Jane%20Austen'));return new Response(card,{headers:{'content-type':'text/html'}})}
assert.equal((await addon('/catalog/libro/zlibrary/search=Jane%20Austen.json')).cuerpo.items[0].id,'zl:1234')
globalThis.fetch=async()=>new Response('blocked',{status:403})
assert.equal((await addon('/catalog/libro/zlibrary/search=Other.json')).cuerpo.unavailable,true)
console.log('OK Z-Library')