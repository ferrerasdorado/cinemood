// CineMood · FiestaMood: código QR (modo byte, corrección M, versiones 1–10). Devuelve un SVG.
// (Script clásico: deja «fiestaQR(texto)» en el ámbito global.)

const fiestaQR = (() => {
  const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const BLOQUES = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const crudos = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const datos = (v) => Math.floor(crudos(v) / 8) - ECC[v - 1] * BLOQUES[v - 1];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  const divisor = (g) => { const r = new Array(g).fill(0); r[g - 1] = 1; let raiz = 1; for (let i = 0; i < g; i++) { for (let j = 0; j < g; j++) { r[j] = mul(r[j], raiz); if (j + 1 < g) r[j] ^= r[j + 1]; } raiz = mul(raiz, 2); } return r; };
  const resto = (d, div) => { const r = div.map(() => 0); for (const b of d) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; };
  const bit = (x, i) => ((x >>> i) & 1) !== 0;
  const alineacion = (v) => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, paso = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6]; for (let p = v * 4 + 10; r.length < n; p -= paso) r.splice(1, 0, p); return r; };
  const MASCARAS = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0
  ];

  function matriz(texto) {
    const bytes = Array.from(new TextEncoder().encode(texto));
    let v = 1;
    while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > datos(v) * 8) v++;
    if (v > 10) throw new Error('Texto demasiado largo para el QR');
    const cap = datos(v) * 8, bits = [];
    const pon = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    pon(4, 4); pon(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => pon(b, 8));
    pon(0, Math.min(4, cap - bits.length)); pon(0, (8 - (bits.length % 8)) % 8);
    for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) pon(p, 8);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

    const nb = BLOQUES[v - 1], ne = ECC[v - 1], total = Math.floor(crudos(v) / 8), cortos = nb - (total % nb), largoCorto = Math.floor(total / nb);
    const div = divisor(ne), bloques = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const d = cw.slice(k, k + largoCorto - ne + (i < cortos ? 0 : 1)); k += d.length;
      const e = resto(d, div); if (i < cortos) d.push(0); bloques.push(d.concat(e));
    }
    const final = [];
    for (let i = 0; i < bloques[0].length; i++) bloques.forEach((b, j) => { if (i !== largoCorto - ne || j >= cortos) final.push(b[i]); });

    const n = v * 4 + 17, m = [...Array(n)].map(() => new Array(n).fill(false)), fija = [...Array(n)].map(() => new Array(n).fill(false));
    const f = (x, y, o) => { m[y][x] = o; fija[y][x] = true; };
    for (let i = 0; i < n; i++) { f(6, i, i % 2 === 0); f(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
      if (x >= 0 && x < n && y >= 0 && y < n) f(x, y, d !== 2 && d !== 4);
    }
    const al = alineacion(v), na = al.length;
    for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) f(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const formato = (mask) => {
      const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) f(8, i, bit(b, i));
      f(8, 7, bit(b, 6)); f(8, 8, bit(b, 7)); f(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) f(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) f(n - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) f(8, n - 15 + i, bit(b, i));
      f(8, n - 8, true);
    };
    formato(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), c = Math.floor(i / 3); f(a, c, bit(b, i)); f(c, a, bit(b, i)); }
    }
    let i = 0;
    for (let der = n - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
        const x = der - j, arriba = ((der + 1) & 2) === 0, y = arriba ? n - 1 - vert : vert;
        if (!fija[y][x] && i < final.length * 8) { m[y][x] = bit(final[i >>> 3], 7 - (i & 7)); i++; }
      }
    }
    const aplicar = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fija[y][x] && MASCARAS[k](x, y)) m[y][x] = !m[y][x]; };
    const castigo = () => {
      let p = 0, oscuros = 0;
      for (let a = 0; a < n; a++) {
        let rf = 1, rc = 1;
        for (let b = 1; b < n; b++) {
          if (m[a][b] === m[a][b - 1]) { rf++; if (rf === 5) p += 3; else if (rf > 5) p++; } else rf = 1;
          if (m[b][a] === m[b - 1][a]) { rc++; if (rc === 5) p += 3; else if (rc > 5) p++; } else rc = 1;
        }
      }
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
      for (const fila of m) for (const c of fila) if (c) oscuros++;
      return p + Math.floor(Math.abs(oscuros * 20 - n * n * 10) / (n * n)) * 10;
    };
    let mejor = 0, menor = Infinity;
    for (let k = 0; k < 8; k++) { aplicar(k); formato(k); const c = castigo(); if (c < menor) { menor = c; mejor = k; } aplicar(k); }
    aplicar(mejor); formato(mejor);
    return m;
  }

  return function (texto) {
    const m = matriz(texto), n = m.length, q = 4;
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) d += `M${x + q} ${y + q}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  };
})();
if (typeof module !== 'undefined') module.exports = fiestaQR;
