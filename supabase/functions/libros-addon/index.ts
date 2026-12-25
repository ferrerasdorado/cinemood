// CineMood · libros-addon: el addon de libros de LibroMood, con las mismas rutas que un addon de Stremio.
//
//   /manifest.json                              qué ofrece
//   /catalog/libro/<catálogo>/<extra>.json      listas y búsqueda (extra: search=…&skip=…)
//   /meta/libro/<id>.json                       ficha: sinopsis, año, temas
//   /stream/libro/<id>.json                     fuentes: de dónde se puede bajar (EPUB o PDF) y dónde se presta
//   /archivo/<fuente>/<id>                      el archivo. Gutenberg y Wikisource no dejan bajarlo desde otra web (CORS), así que pasa por aquí
//
// De dónde sale cada cosa, a propósito con técnicas distintas:
//   Open Library, Apple Books e Internet Archive (API) · Project Gutenberg (catálogo OPDS, XML) · Wikisource (se lee el HTML de la página)
// Solo libros que se pueden repartir: dominio público o con licencia libre. El puente de archivos solo acepta los dominios autorizados.
// Como audio-info: solo responde a una sesión válida de una cuenta autorizada. No se guarda ni se registra nada de nadie.
//
// Puesta en marcha (una vez): Supabase → Edge Functions → Deploy a new function → nombre «libros-addon» → pega este archivo → Deploy

export type Libro = { id: string; type: "libro"; name: string; autor: string; poster: string; anio?: number };
export type Fuente = {
  id: string; fuente: string; tecnica: string; titulo: string; autor: string; formato: "EPUB" | "PDF";
  idioma: string; bytes: number; archivo: string; web: string; escaneado?: boolean;
};
type Enlace = { donde: string; tipo: "comprar" | "prestamo"; texto: string; url: string };

const UA = { "User-Agent": "CineMood/1.0" };
const OL = "https://openlibrary.org", GUT = "https://www.gutenberg.org", IA = "https://archive.org", WS = "https://es.wikisource.org";
const PAGINA = 24;

export const MANIFEST = {
  id: "es.cinemood.libros", version: "1.0.0", name: "Libros libres",
  description: "Clásicos y libros de dominio público en EPUB, de Project Gutenberg, Wikisource, Textos.info e Internet Archive.",
  types: ["libro"], idPrefixes: ["ol:", "ap:", "gut:"],
  resources: ["catalog", "meta", "stream"],
  catalogs: [
    { type: "libro", id: "libres", name: "Para descargar ya", extra: [{ name: "skip" }] },
    { type: "libro", id: "leidos", name: "Los más vendidos", extra: [{ name: "skip" }] },
    { type: "libro", id: "gratis", name: "Gratis en Apple Books", extra: [{ name: "skip" }] },
    { type: "libro", id: "tema", name: "Por tema", extra: [{ name: "genre", isRequired: true }, { name: "skip" }] },
    { type: "libro", id: "buscar", name: "Buscar", extra: [{ name: "search", isRequired: true }, { name: "skip" }] },
  ],
};

// ── Utilidades ──
const cache = new Map<string, { t: number; d: unknown }>();
async function conCache<T>(k: string, ms: number, f: () => Promise<T>): Promise<T> {
  const c = cache.get(k);
  if (c && Date.now() - c.t < ms) return c.d as T;
  const d = await f();
  if (cache.size > 300) cache.delete(cache.keys().next().value as string);
  cache.set(k, { t: Date.now(), d });
  return d;
}
async function pedir(u: string, ms = 12000): Promise<Response> {
  const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r;
}
// deno-lint-ignore no-explicit-any
const json = async (u: string, ms?: number): Promise<any> => (await pedir(u, ms)).json();
const texto = async (u: string, ms?: number) => (await pedir(u, ms)).text();

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const sinEnt = (s: string) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (t, e) => {
  if (e[0] !== "#") return ENT[e.toLowerCase()] ?? t;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : t;
});
const sinHtml = (s: string) => sinEnt(s.replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
export const llano = (s: string) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const VACIAS = new Set(["de", "del", "la", "el", "y", "da", "do", "von", "van", "jr", "sir", "conde", "condesa", "the", "of", "and"]);
const palabras = (s: string) => llano(s).split(" ").filter((x) => x.length > 2 && !VACIAS.has(x));
// El mismo autor aunque cambie el orden («Alas, Leopoldo») o el nombre de pila («Fyodor», «Fiódor»)
export function mismoAutor(a: string, b: string): boolean {
  const A = palabras(a), B = new Set(palabras(b));
  if (!A.length || !B.size) return false;
  const n = A.filter((x) => B.has(x)).length;
  return n >= 2 || (n === 1 && (A.length === 1 || B.size === 1 || B.has(palabras(a.split(",")[0]).slice(-1)[0])));
}
// El mismo título: igual, o uno empieza por el otro y sigue con un subtítulo (no con otra palabra cualquiera)
export function mismoTitulo(a: string, b: string): boolean {
  const art = (s: string) => llano(s).replace(/^(el|la|los|las|the|a|an|un|una) /, "");
  const corto = (s: string) => art(s.split(/[:;(\[/,]| - /)[0]);
  const x = art(a), y = art(b);
  if (!x || !y) return false;
  return x === y || (corto(a).length > 2 && corto(a) === corto(b));
}
const nombreAutor = (s: string) => {
  const p = s.replace(/,?\s*\(?\d{3,4}\??\s*-.*$/, "").split(",").map((x) => x.trim()).filter(Boolean);
  return p.length === 2 ? `${p[1]} ${p[0]}` : s.trim();
};
const IDIOMA: Record<string, string> = { es: "Español", spa: "Español", spanish: "Español", en: "Inglés", eng: "Inglés", english: "Inglés", fr: "Francés", fre: "Francés", french: "Francés", it: "Italiano", ita: "Italiano", de: "Alemán", ger: "Alemán", pt: "Portugués", por: "Portugués", ca: "Catalán", cat: "Catalán", gl: "Gallego", glg: "Gallego" };
const idioma = (s: unknown) => { const l = (Array.isArray(s) ? s : [s]).map((x) => String(x || "").toLowerCase()); return IDIOMA[l.find((x) => /^(es|spa|spanish)$/.test(x)) || l[0]] || "Otro idioma"; };

// ── Open Library (API) ──
const portadaOL = (c?: number) => (c && c > 0 ? `https://covers.openlibrary.org/b/id/${c}-L.jpg` : "");
const portadaGut = (id: string) => `${GUT}/cache/epub/${id}/pg${id}.cover.medium.jpg`;
type DocOL = { key: string; title: string; author_name?: string[]; author_alternative_name?: string[]; cover_i?: number; first_publish_year?: number; id_project_gutenberg?: string[]; subject?: string[]; editions?: { docs?: { title?: string; cover_i?: number; language?: string[] }[] } };
const CAMPOS = "key,title,author_name,author_alternative_name,cover_i,first_publish_year,id_project_gutenberg,editions,editions.title,editions.cover_i,editions.language";
// Algunos autores están con su nombre en japonés, ruso…: se usa el que está en nuestro alfabeto
function autorOL(d: DocOL): string {
  const a = (d.author_name || [])[0] || "";
  if (!a || llano(a)) return a;
  const l = (d.author_alternative_name || []).filter((x) => /^[\p{Script=Latin}\s.'’-]+$/u.test(x) && x.trim().includes(" "));
  return l.sort((x, y) => x.length - y.length)[0] || a;
}
export function deOL(d: DocOL): Libro {
  const e = d.editions?.docs?.[0], es = !!e?.title && (!e.language || e.language.includes("spa"));
  return { id: "ol:" + d.key.split("/").pop(), type: "libro", name: (es && e!.title) || d.title, autor: autorOL(d), poster: portadaOL((es && e!.cover_i) || d.cover_i || e?.cover_i), anio: d.first_publish_year };
}
// Si Open Library no responde, no se le vuelve a preguntar en un minuto: sigue el resto
let olCaida = 0;
// deno-lint-ignore no-explicit-any
async function pedirOL(p: URLSearchParams): Promise<any> {
  if (Date.now() < olCaida) throw new Error("open-library");
  try { return await json(`${OL}/search.json?${p}`, 4500); } catch (e) { olCaida = Date.now() + 60e3; throw e; }
}
async function buscarOL(q: string, orden: string, salto: number): Promise<Libro[]> {
  const p = new URLSearchParams({ q, lang: "es", limit: String(PAGINA), offset: String(salto), fields: CAMPOS });
  if (orden) p.set("sort", orden);
  const j = await pedirOL(p);
  return ((j.docs || []) as DocOL[]).map(deOL);
}

// ── Apple Books España (API): lo que se vende hoy y los autores actuales, con portada y sinopsis en español ──
type LibroAp = { trackId: number; trackName: string; artistName: string; artworkUrl100?: string; description?: string; formattedPrice?: string; trackViewUrl: string };
const portadaAp = (u = "") => (/^https:\/\/[\w.-]+\.mzstatic\.com\//.test(u) ? u.replace(/\/\d+x\d+bb\.(png|jpg)$/, "/600x900bb.jpg") : "");
const EN_INGLES = /\b(the|of|and|novel|book)\b/i;
const itunes = async (ruta: string, p: Record<string, string>): Promise<LibroAp[]> => (await json(`https://itunes.apple.com/${ruta}?${new URLSearchParams({ country: "ES", ...p })}`, 8000)).results || [];
// Apple no dice el idioma: se nota en la sinopsis y, si no hay, en el título
const ES = new Set("el los las una con por para del que su y es en se lo como mas pero".split(" "));
const NO_ES = new Set("the and of with to is his her og det som av che di il della per amb els seva und der die das les des et dans une os uma nao em com".split(" "));
export function enEspanol(titulo: string, desc = ""): boolean {
  const w = llano(sinHtml(desc)).split(" "), n = (s: Set<string>) => w.filter((x) => s.has(x)).length;
  if (w.length > 15) return n(ES) > n(NO_ES) * 1.5;
  return !EN_INGLES.test(titulo) && /[áéíóúñ¿¡]|(^|\s)(el|la|los|las|de|del|y|en)(\s|$)/i.test(titulo);
}
// En español primero; las demás ediciones no se pierden, van al final
async function buscarAp(q: string): Promise<(Libro & { orden: number })[]> {
  return (await itunes("search", { term: q, media: "ebook", limit: "150" })).filter((x) => x.trackId && x.trackName).map((x, orden) => ({ x, orden, es: enEspanol(x.trackName, x.description) })).sort((a, b) => +b.es - +a.es).map(({ x, orden }) => ({ orden, id: "ap:" + x.trackId, type: "libro" as const, name: x.trackName, autor: x.artistName || "", poster: portadaAp(x.artworkUrl100) }));
}
const topAp = (genero = "", lista = "toppaidebooks") => conCache(`top:${lista}:${genero}`, 6 * 3600e3, async (): Promise<Libro[]> => {
  type E = { id: { attributes: Record<string, string> }; "im:name": { label: string }; "im:artist"?: { label: string }; "im:image"?: { label: string }[] };
  const e = (await json(`https://itunes.apple.com/es/rss/${lista}/limit=100${genero ? "/genre=" + genero : ""}/json`, 8000)).feed?.entry || [];
  return ([e].flat() as E[]).map((x) => ({ id: "ap:" + x.id.attributes["im:id"], type: "libro" as const, name: x["im:name"].label, autor: x["im:artist"]?.label || "", poster: portadaAp(x["im:image"]?.slice(-1)[0]?.label) })).filter((x) => !EN_INGLES.test(x.name));
});
// Cada tema: la lista de ventas de Apple si la hay; si no, se busca por su nombre
const GENERO: Record<string, string> = { fiction: "9031", "detective and mystery stories": "9032", thrillers: "9032", romance: "9003", biography: "9008", history: "9015", science: "9019", humor: "9012", "juvenile fiction": "9010", fantasy: "10044", "science fiction": "10063", horror: "10048", "historical fiction": "10047", poetry: "poesía completa", drama: "teatro completo", "short stories": "cuentos completos", philosophy: "10091", "adventure and adventurers": "10039", classics: "10042", "literary fiction": "10049" };
// Temas en los que la materia genérica de Open Library no sirve: «short stories» la llevan 1984 o Los juegos del hambre,
// «poetry», Moby Dick y «drama», 1984. Para esos se usan las materias precisas de la Biblioteca del Congreso, alternadas con lo de Apple.
// «fuera»: manuales para aprender español, estudios y ediciones en inglés, que no son libros para leer en castellano.
const materias = (l: string[], f: (x: string) => string) => "(" + l.map((x) => `subject:"${f(x)}"`).join(" OR ") + ")";
const TEMA_OL: Record<string, { q: string; fuera: RegExp }> = {
  "short stories": {
    q: materias(["Spanish", "Spanish American", "Argentine", "Mexican", "Colombian", "Uruguayan", "Chilean"], (x) => `Short stories, ${x}`),
    fuera: /\b(learners?|graded|textbook|studies|study|reader|anthology|stories)\b|^el cuento$|estructura del|narrativa breve|microrrelato hispanoamericano|el cuento hisp/i,
  },
  poetry: {
    q: materias(["Spanish", "Spanish American", "Argentine", "Mexican", "Chilean", "Peruvian", "Nicaraguan", "Cuban"], (x) => `${x} poetry`),
    fuera: /\b(poems|poetry|sonnets|volume|selected|christmas|anthology|studies|the|of|and)\b/i,
  },
  drama: {
    q: materias(["Spanish", "Spanish American", "Argentine", "Mexican", "Chilean", "Cuban"], (x) => `${x} drama`),
    fuera: /\[novel\]|\b(novel|plays|acts|studies|the|of|and|il|di|della|notte)\b|noche de invierno|dama de las camelias|herod[ií]as|escena actual|origen y apogeo/i,
  },
};
// Uno de cada: las obras completas de Apple y los clásicos de Open Library, sin que unos entierren a los otros
const alternos = (a: Libro[], b: Libro[]) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean) as Libro[];
async function porTema(g: string, salto: number): Promise<Libro[]> {
  const preciso = TEMA_OL[g], a = GENERO[g] || "";
  // Con lista de ventas de Apple, solo esa: lo genérico de Open Library mete libros de otro tema
  if (/^\d+$/.test(a)) return salto ? [] : topAp(a);
  const ol = buscarOL(preciso ? preciso.q : `language:spa subject:"${g}"`, "readinglog", salto).then((l) => (preciso ? l.filter((x) => !preciso.fuera.test(x.name)) : l));
  if (salto) return ol;
  const r = await Promise.allSettled([a ? buscarAp(a) : Promise.resolve([]), ol]);
  if (r.every((x) => x.status === "rejected")) throw new Error("catalogo");
  const [ap, ol2] = r.map((x) => (x.status === "fulfilled" ? x.value : [] as Libro[]));
  return sinRepetir(preciso ? alternos(ap, ol2) : [...ol2, ...ap]);
}

// Un libro, una vez: Open Library repite obra por cada edición mal enlazada
export function sinRepetir(l: Libro[]): Libro[] {
  const v = new Set<string>(), tit = new Set<string>();
  return l.filter((x) => {
    const t = llano(x.name.split(/ [/(]|: | - /)[0]), k = t + "|" + (palabras(x.autor).slice(-1)[0] || "");
    if (!t || v.has(k) || (!x.autor && tit.has(t))) return false;
    v.add(k); tit.add(t);
    return true;
  });
}
// ¿Se busca a alguien o un título? «saramago» es un autor; «dune», un título, aunque haya quien se apellide Dune.
// Lo dicen los primeros resultados de Apple; sin ellos, si hay o no un libro que se llame así.
export function ordenar(pal: string, ap: (Libro & { orden?: number })[], autor: Libro[], todo: Libro[]): Libro[] {
  const suyo = (x: Libro) => pal.split(" ").every((p) => llano(x.autor).split(" ").includes(p));
  const general = [...ap, ...todo], ape = (x: Libro) => palabras(x.autor).slice(-1)[0] || "", veces = new Map<string, number>();
  general.forEach((x) => veces.set(ape(x), (veces.get(ape(x)) || 0) + 1));
  // El que se llama igual, si es de alguien con más libros en la lista (no un estudio suelto con ese título)
  const exactos = general.filter((x) => llano(x.name) === pal && x.poster && (veces.get(ape(x)) || 0) > 1);
  const cinco = [...ap].sort((x, y) => (x.orden || 0) - (y.orden || 0)).slice(0, 5);
  const esAutor = cinco.length ? cinco.filter(suyo).length > cinco.length / 2 : !exactos.length;
  const l = esAutor ? [...[...ap, ...autor].filter(suyo), ...general] : [...exactos, ...general];
  return sinRepetir(l.map(({ orden: _, ...x }: Libro & { orden?: number }) => x));
}
// Buscar: primero el título exacto, luego lo que ha escrito ese autor (lo más leído antes), luego lo demás; siempre lo que está en español por delante
async function buscar(q: string, salto: number): Promise<Libro[]> {
  const pal = llano(q), limpio = q.replace(/[:"()\[\]{}\\/^~*?!+-]/g, " ").replace(/\b(AND|OR|NOT)\b/g, " ").replace(/\s+/g, " ").trim();
  if (!pal && !limpio) return [];
  const r = await Promise.allSettled([salto ? Promise.resolve([]) : buscarAp(limpio), buscarOL(`author:(${limpio}) language:spa`, "readinglog", salto), buscarOL(limpio, "", salto)]);
  if (r.every((x) => x.status === "rejected") || (salto && r[2].status === "rejected")) throw new Error("catalogo");
  const [ap, autor, todo] = r.map((x) => (x.status === "fulfilled" ? x.value : [] as Libro[]));
  return ordenar(pal, ap, autor, todo);
}

// ── Project Gutenberg (OPDS: un catálogo en XML, el estándar de las bibliotecas digitales) ──
export type EntradaGut = { id: string; titulo: string; autor: string; idiomas: string[] };
export function leerOpds(xml: string): EntradaGut[] {
  const out: EntradaGut[] = [], iconos: string[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = /<id>[^<]*\/ebooks\/(\d+)\.opds<\/id>/.exec(m[1])?.[1];
    if (!id) continue;   // «ordenar por», autores, temas…
    let titulo = sinEnt(/<title>([^<]*)<\/title>/.exec(m[1])?.[1] || "").replace(/\s+/g, " ").trim();
    iconos.push(/href="(data:image[^"]*)"/.exec(m[1])?.[1] || "");
    const idiomas: string[] = [];
    for (let k; (k = /\s*\((Spanish|French|English|Tagalog|Italian|German|Portuguese|Latin|Catalan|Galician|Greek|Esperanto|Dutch)\)$/.exec(titulo)); titulo = titulo.slice(0, k.index)) idiomas.unshift(k[1]);
    const autor = sinEnt(/<content type="text">([^<]*)</.exec(m[1])?.[1] || "").trim();
    out.push({ id, titulo, autor: /^\d+ downloads?$/.test(autor) ? "" : autor.replace(/^Anonymous$/, "Anónimo").replace(/^(condesa|conde|duque) de /, ""), idiomas: idiomas.length ? idiomas : ["English"] });
  }
  // Los audiolibros solo se distinguen por su icono: fuera los que no llevan el de la mayoría
  const veces = (x: string) => iconos.filter((y) => y === x).length, max = Math.max(0, ...iconos.map(veces));
  return out.filter((_, i) => veces(iconos[i]) === max);
}
const opds = (q: string, orden = "", desde = 0) => conCache(`opds:${q}:${orden}:${desde}`, 6 * 3600e3, async () => leerOpds(await texto(`${GUT}/ebooks/search.opds/?${new URLSearchParams({ query: q, ...(orden ? { sort_order: orden } : {}), ...(desde ? { start_index: String(desde + 1) } : {}) })}`)));

// Los más bajados en español, sin manuales de idiomas ni ediciones bilingües
const NO_LECTURA = /\b(the|reader|beginners|selections|dictionary|diccionario|and|grammar|spanish|legend)\b/i;
async function libres(salto: number): Promise<Libro[]> {
  const l = (await opds("l.es", "downloads", salto)).filter((x) => x.idiomas.join() === "Spanish" && x.autor && !NO_LECTURA.test(x.titulo));
  // Las portadas buenas y el año están en Open Library: una sola pregunta por toda la página
  let por: Record<string, DocOL> = {};
  try {
    const j = await conCache(`olg:${salto}`, 24 * 3600e3, () => pedirOL(new URLSearchParams({ q: `id_project_gutenberg:(${l.map((x) => x.id).join(" OR ")})`, fields: CAMPOS, limit: "60" })));
    por = Object.fromEntries(((j.docs || []) as DocOL[]).flatMap((d) => (d.id_project_gutenberg || []).map((g) => [g, d])));
  } catch { /* sin Open Library: la portada de Gutenberg */ }
  return l.map((x) => ({ id: "gut:" + x.id, type: "libro", name: x.titulo.replace(/: novela$/i, ""), autor: x.autor.split(/, | and /)[0], poster: portadaOL(por[x.id]?.cover_i) || portadaGut(x.id) }));
}

// Lo que hay en la ficha OPDS de un libro
export function leerFichaOpds(xml: string) {
  const epubs = [...xml.matchAll(/<link type="application\/epub\+zip"[^>]*?title="([^"]*)"[^>]*?length="(\d+)"[^>]*?href="([^"]*)"/g)].map((m) => ({ nombre: m[1], bytes: +m[2], url: m[3] }));
  return {
    titulo: sinEnt(/<title>([^<]*)<\/title>\s*<content type="xhtml">/.exec(xml)?.[1] || ""),
    autor: nombreAutor(sinEnt(/<author>\s*<name>([^<]*)/.exec(xml.slice(xml.indexOf("urn:gutenberg:")))?.[1] || "")),
    idioma: [...xml.matchAll(/<dcterms:language>([^<]*)/g)].map((m) => m[1]),
    epub: epubs.find((x) => /EPUB3/.test(x.nombre)) || epubs[0] || null,
  };
}
const fichaGut = (id: string) => conCache("gut:" + id, 24 * 3600e3, async () => leerFichaOpds(await texto(`${GUT}/ebooks/${id}.opds`)));

async function fuenteGut(id: string): Promise<Fuente | null> {
  const f = await fichaGut(id);
  if (!f.epub) return null;
  return { id: "gut-" + id, fuente: "Project Gutenberg", tecnica: "OPDS", titulo: f.titulo, autor: f.autor, formato: "EPUB", idioma: idioma(f.idioma), bytes: f.epub.bytes, archivo: `/archivo/gutenberg/${id}`, web: `${GUT}/ebooks/${id}` };
}
async function enGutenberg(b: Buscado): Promise<Fuente[]> {
  const ids = new Set(b.gut), ape = palabras(b.autor).slice(-1)[0] || "";
  const ls = await Promise.allSettled(b.titulos.map((t) => opds(`${llano(t.split(/[:(]/)[0])} ${ape}`.trim())));
  for (const r of ls) if (r.status === "fulfilled") for (const x of r.value) if (b.titulos.some((t) => mismoTitulo(t, x.titulo)) && mismoAutor(b.autor, x.autor)) ids.add(x.id);
  if (!ids.size && ls.length && ls.every((r) => r.status === "rejected")) throw new Error("gutenberg");
  return (await Promise.allSettled([...ids].slice(0, 5).map(fuenteGut))).flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
}

// ── Wikisource (sin catálogo que valga: se busca la página y se lee su HTML) ──
export function leerWikisource(html: string): { epub: string; cabecera: string; categorias: string[] } {
  const a = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).find((x) => /ws-export\.wmcloud\.org/.test(x) && /format=epub/.test(x));
  const i = html.indexOf('id="headertemplate"');
  return {
    epub: a ? sinEnt(/href=["']([^"']+)/.exec(a)?.[1] || "") : "",
    cabecera: i < 0 ? "" : sinHtml(html.slice(html.indexOf(">", i) + 1, i + 6000)).slice(0, 400),
    categorias: [...html.matchAll(/title="Categoría:([^"]+)"/g)].map((m) => sinEnt(m[1])),
  };
}
async function enWikisource(b: Buscado): Promise<Fuente[]> {
  const t = b.titulos[0].split(/[:(]/)[0].trim();
  const j = await json(`${WS}/w/api.php?${new URLSearchParams({ action: "query", list: "search", srsearch: `intitle:"${t.replace(/"/g, "")}"`, srlimit: "20", format: "json" })}`);
  const l = ((j.query?.search || []) as { title: string }[]).map((x) => x.title).filter((x) => !x.includes("/") && mismoTitulo(b.titulos[0], x)).slice(0, 3);
  const r = await Promise.allSettled(l.map(async (pag): Promise<Fuente | null> => {
    const h = leerWikisource(await texto(`${WS}/wiki/${encodeURIComponent(pag.replace(/ /g, "_"))}`));
    // Tiene que decir quién lo escribió, en la cabecera o en sus categorías, y ofrecer el EPUB
    const suyo = [h.cabecera, ...h.categorias].some((x) => palabras(b.autor).filter((p) => llano(x).split(" ").includes(p)).length >= Math.min(2, palabras(b.autor).length));
    return h.epub && suyo ? { id: "ws-" + pag, fuente: "Wikisource", tecnica: "HTML", titulo: pag, autor: b.autor, formato: "EPUB", idioma: "Español", bytes: 0, archivo: `/archivo/wikisource/${encodeURIComponent(pag)}`, web: `${WS}/wiki/${encodeURIComponent(pag.replace(/ /g, "_"))}` } : null;
  }));
  return r.flatMap((x) => (x.status === "fulfilled" && x.value ? [x.value] : []));
}

// ── Internet Archive (API). Solo fondos digitalizados por bibliotecas: lo que sube cualquiera puede tener derechos ──
const BIBLIOTECAS = "(americana OR toronto OR europeanlibraries OR library_of_congress OR cdl OR getty OR smithsonian OR gutenberg)";
const RESTRINGIDO = /^(inlibrary|printdisabled|internetarchivebooks|opensource.*|community.*|folkscanomy.*)$/;
async function enArchive(b: Buscado): Promise<Fuente[]> {
  const t = llano(b.titulos[0].split(/[:(]/)[0]), ape = palabras(b.autor).slice(-1)[0];
  if (!ape) return [];
  const p = new URLSearchParams({ q: `title:(${t}) AND creator:(${ape}) AND mediatype:texts AND collection:${BIBLIOTECAS} AND NOT collection:(inlibrary OR printdisabled) AND NOT access-restricted-item:true`, rows: "15", output: "json" });
  ["identifier", "title", "creator", "language", "collection"].forEach((c) => p.append("fl[]", c));
  p.append("sort[]", "downloads desc");
  type D = { identifier: string; title: string; creator?: string | string[]; language?: string | string[]; collection?: string[] };
  const j = await json(`${IA}/advancedsearch.php?${p}`);
  const l = ((j.response?.docs || []) as D[]).filter((d) => b.titulos.some((x) => mismoTitulo(x, String(d.title))) && mismoAutor(b.autor, String([d.creator].flat()[0] || "")) && ![d.collection || []].flat().some((c) => RESTRINGIDO.test(c)))
    .sort((x, y) => +(idioma(y.language) === "Español") - +(idioma(x.language) === "Español")).slice(0, 3);
  const r = await Promise.allSettled(l.map(async (d): Promise<Fuente[]> => {
    const fs = ((await archivosIA(d.identifier)) || []);
    return (["EPUB", "PDF"] as const).flatMap((formato) => {
      const f = elegirIA(fs, formato);
      return f ? [{ id: `ia-${d.identifier}-${formato}`, fuente: "Internet Archive", tecnica: "API", titulo: String(d.title), autor: b.autor, formato, idioma: idioma(d.language), bytes: +(f.size || 0), escaneado: true, archivo: `/archivo/archive/${d.identifier}/${formato.toLowerCase()}`, web: `${IA}/details/${d.identifier}` }] : [];
    });
  }));
  return r.flatMap((x) => (x.status === "fulfilled" ? x.value : []));
}
type ArchivoIA = { name: string; size?: string; format?: string; private?: string };
const archivosIA = (id: string) => conCache("ia:" + id, 24 * 3600e3, async () => (await json(`${IA}/metadata/${encodeURIComponent(id)}/files`)).result as ArchivoIA[]);
export const elegirIA = (l: ArchivoIA[], formato: string) => l.filter((f) => f.private !== "true" && (formato === "EPUB" ? /\.epub$/i : /\.pdf$/i).test(f.name) && !/_bw\.pdf$|encrypted|lcp/i.test(f.name + (f.format || ""))).sort((a, b) => +(a.size || 0) - +(b.size || 0))[0];

// ── Atribución de la sinopsis de Apple Books ──
const enlaceAp = (x: LibroAp): Enlace | undefined => (/^https:\/\/books\.apple\.com\//.test(x.trackViewUrl) ? { donde: "Apple Books", tipo: "comprar", texto: "Apple Books", url: x.trackViewUrl } : undefined);

// ── Del identificador a lo que hay que buscar ──
export type Buscado = { titulos: string[]; autor: string; gut: string[]; ol: string; anio?: number; temas: string[]; poster: string; apple?: Enlace; texto?: string };
const unicos = (l: string[]) => { const v = new Set<string>(); return l.filter((x) => x && !v.has(llano(x)) && v.add(llano(x))); };
const buscado = (id: string) => conCache("b:" + id, 24 * 3600e3, async (): Promise<Buscado> => {
  const [tipo, k] = id.split(":");
  if (tipo === "gut") {
    const f = await fichaGut(k);
    if (!f.titulo) throw new Error("no-existe");
    return { titulos: [f.titulo], autor: f.autor, gut: [k], ol: "", temas: [], poster: portadaGut(k) };
  }
  if (tipo === "ap") {
    const x = (await itunes("lookup", { id: k }))[0];
    if (!x?.trackName) throw new Error("no-existe");
    return { titulos: unicos([x.trackName, x.trackName.replace(/\s*\([^)]*\)\s*$/, "")]), autor: x.artistName || "", gut: [], ol: "", temas: [], poster: portadaAp(x.artworkUrl100), texto: sinHtml(String(x.description || "").replace(/<br\s*\/?>/gi, " ")).slice(0, 1600), apple: enlaceAp(x) };
  }
  const j = await pedirOL(new URLSearchParams({ q: `key:/works/${k}`, lang: "es", limit: "1", fields: CAMPOS + ",subject" }));
  const d = j.docs?.[0] as DocOL | undefined;
  if (!d) throw new Error("no-existe");
  const l = deOL(d);
  return { titulos: unicos([l.name, d.title]), autor: l.autor, gut: (d.id_project_gutenberg || []).slice(0, 3), ol: k, anio: l.anio, temas: (d.subject || []).slice(0, 40), poster: l.poster };
});

// La sinopsis en español sale de la Wikipedia; si no hay, de Apple Books
async function sinopsis(b: Buscado): Promise<{ texto: string; de: string; url: string }> {
  const nada = { texto: "", de: "", url: "" };
  if (b.texto) return { texto: b.texto, de: "Apple Books", url: b.apple?.url || "" };
  for (const t of b.titulos) {
    const j = await json(`https://es.wikipedia.org/w/api.php?${new URLSearchParams({ action: "query", generator: "search", gsrsearch: `intitle:"${t.split(/[:(]/)[0].replace(/"/g, "").trim()}" ${b.autor}`, gsrlimit: "6", prop: "extracts", exintro: "1", explaintext: "1", exlimit: "6", format: "json" })}`).catch(() => null);
    type P = { title: string; index: number; extract?: string };
    const l = (Object.values(j?.query?.pages || {}) as P[]).sort((x, y) => x.index - y.index);
    const ape = palabras(b.autor).slice(-1)[0] || "";
    const p = l.find((x) => mismoTitulo(t, x.title) && !/película|serie|álbum|ópera|musical|videojuego/i.test(x.title) && llano(x.extract || "").includes(ape) && !/^[^.]{0,160}\b(película|serie de televisión|álbum|ópera)\b/i.test(x.extract || ""));
    if (p?.extract) return { texto: p.extract.replace(/\u200b/g, "").trim().slice(0, 1600), de: "Wikipedia", url: `https://es.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}` };
  }
  return nada;
}

// Una web lenta no hace esperar a las demás
const conTope = <T>(p: Promise<T>, ms = 9000) => Promise.race([p, new Promise<T>((_, mal) => setTimeout(() => mal(new Error("tarda")), ms))]);
// Textos.info publica una ficha de descarga por autor y obra.
const TEXTOS = "https://www.textos.info";
const slugTexto = (s: string) => llano(s).replace(/ +/g, "-");
const codigoTexto = /^[a-z0-9-]{1,120}~[a-z0-9-]{1,180}$/;
export async function enTextos(b: Buscado): Promise<Fuente[]> {
  const autor = slugTexto(b.autor.replace(/^([^,]+),\s*([^,]+)$/, "$2 $1"));
  const titulo = b.titulos[0] || "";
  const obra = slugTexto(titulo.replace(/\s*\([^)]*\)\s*$/, ""));
  const id = autor + "~" + obra;
  if (!codigoTexto.test(id)) return [];
  const web = TEXTOS + "/" + autor + "/" + obra;
  return conCache("textos:" + id, 6 * 3600e3, async (): Promise<Fuente[]> => {
    const r = await fetch(web + "/descargar-epub", { headers: UA, redirect: "manual", signal: AbortSignal.timeout(6000) });
    if (!r.ok) {
      await r.body?.cancel();
      if (r.status === 404 || r.status === 410) return [];
      throw Error("Textos.info");
    }
    const html = await r.text();
    const h = llano(sinHtml(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] || ""));
    if (!h.includes(obra.replaceAll("-", " ")) || !h.includes(autor.replaceAll("-", " "))) return [];
    const enlaces = [...html.matchAll(/<a\b[^>]*\shref\s*=\s*["']([^"']+)["']/gi)];
    if (!enlaces.some(m => new URL(m[1], TEXTOS + "/").href === web + "/epub")) return [];
    return [{ id: "textos-" + id, fuente: "Textos.info", tecnica: "HTML", titulo, autor: b.autor,
      formato: "EPUB", idioma: "Español", bytes: 0, archivo: "/archivo/textos/" + id + "/epub", web }];
  });
}

const ELE = "https://www.elejandria.com", GP = "https://gansoypulpo.com";
const coincideLibro = (b: Buscado, titulo: string, autor: string) =>
  b.titulos.some(t => mismoTitulo(t, titulo)) && mismoAutor(b.autor, autor);

// Listado alfabético de Elejandría. No se envían búsquedas ni datos del lector.
export async function enElejandria(b: Buscado): Promise<Fuente[]> {
  const letra = llano(b.titulos[0] || "")[0];
  if (!b.autor || !/^[a-z]$/.test(letra || "")) return [];
  const lista = await conCache("ele:" + letra, 12 * 3600e3, async () => {
    const html = await texto(ELE + "/libros/" + letra, 5000);
    const filas = [...html.matchAll(/<a\b[^>]*href="https:\/\/www\.elejandria\.com\/libro\/([\w-]+\/[\w-]+\/(\d+))"[^>]*title="Libro ([^"]+)"[^>]*>[^<]+<\/a>\s*<\/p>\s*<p[^>]*>\s*<a[^>]*href="https:\/\/www\.elejandria\.com\/autor\/[^"]+"[^>]*>([^<]+)<\/a>/gi)];
    if (!filas.length) throw Error("Elejandría");
    return filas.map(([,ruta,id,t,a]) => ({ ruta, id, titulo:sinEnt(t), autor:sinEnt(a) }));
  });
  const libro = lista.find(x => coincideLibro(b,x.titulo,x.autor));
  if (!libro) return [];
  const {ruta,id,titulo,autor} = libro, web = ELE + "/libro/" + ruta;
  const formato = await conCache("ele:f:" + id, 6 * 3600e3, async () => {
    const ficha = await texto(web, 4000);
    if (!ficha.includes("/libro/descargar/")) throw Error("Elejandría");
    for (const [,destino,contenido] of ficha.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      if (destino.startsWith(ELE + "/libro/descargar/" + ruta + "/") && /\bepub\b/i.test(sinHtml(contenido))) {
        const k = destino.split("/").pop() || "";
        if (/^\d{1,8}$/.test(k)) return k;
      }
    }
    return "";
  });
  return formato ? [{ id:"ele-"+id, fuente:"Elejandría", tecnica:"HTML", titulo, autor, formato:"EPUB", idioma:"Español",
    bytes:0, archivo:"/archivo/elejandria/"+id+"~"+formato+"/epub", web }] : [];
}

// El feed de novedades solo permite descargar adjuntos publicados por la editorial.
export function leerGanso(xml: string) {
  const salida: {titulo:string; autor:string; web:string; url:string; clave:string}[] = [];
  if (!/<(?:rss|feed)\b/i.test(xml)) throw Error("Ganso y Pulpo");
  for (const [,item] of xml.matchAll(/<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi)) {
    const campo = (tag:string) => sinHtml((new RegExp("<"+tag+"\\b[^>]*>([\\s\\S]*?)</"+tag+">","i").exec(item)?.[1] || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1"));
    const [titulo, firma] = campo("title").split(/\s+[—–-]\s+/);
    const autor = firma || campo("name") || campo("dc:creator") || campo("author");
    const web = campo("link");
    for (const [,href] of item.matchAll(/(?:url|href)=["'](https:\/\/gansoypulpo\.com\/[\w./%-]+\.epub)["']/gi)) {
      if (!titulo || !autor || /%|\.\.\//.test(href) || !href.startsWith(GP+"/") || !/^https:\/\/gansoypulpo\.com\//.test(web)) continue;
      const clave = href.split("/").pop() || "";
      if (/^[\w.-]{1,160}\.epub$/i.test(clave)) salida.push({titulo,autor,web,url:href,clave});
    }
  }
  if (!salida.length) throw Error("Ganso y Pulpo");
  return salida;
}
let pausaGP = 0;
const novedadesGP = () => conCache("gp:feed", 3600e3, async () => {
  if (Date.now() < pausaGP) throw Error("Ganso y Pulpo");
  try { return leerGanso(await texto(GP + "/feed/", 3000)); }
  catch(e) { pausaGP = Date.now()+60000; throw e; }
});
export async function enGanso(b: Buscado): Promise<Fuente[]> {
  if (!b.autor) return [];
  const lista = await novedadesGP();
  return lista.filter(x => coincideLibro(b,x.titulo,x.autor)).map(({clave,titulo,autor,web}) => ({
    id:"gp-"+clave, fuente:"Ganso y Pulpo", tecnica:"RSS", titulo, autor, formato:"EPUB", idioma:"Español",
    bytes:0, archivo:"/archivo/ganso/"+clave+"/epub", web
  }));
}

export async function fuentes(b: Buscado) {
  const nombres = ["Project Gutenberg", "Wikisource", "Internet Archive", "Textos.info", "Elejandría", "Ganso y Pulpo"];
  const r = await Promise.allSettled([conTope(enGutenberg(b)), conTope(enWikisource(b)), conTope(enArchive(b)), conTope(enTextos(b)), conTope(enElejandria(b)), conTope(enGanso(b))] as const);
  const l = (r as PromiseSettledResult<Fuente[]>[]).flatMap((x) => (x.status === "fulfilled" ? x.value : []));
  // Primero en español, luego EPUB, luego el texto limpio antes que el escaneado
  const v = (f: Fuente) => (f.idioma === "Español" ? 100 : 0) + (f.formato === "EPUB" ? 20 : 0) + (f.escaneado ? 0 : 10) + (f.fuente === "Project Gutenberg" ? 2 : 0);
  l.sort((x, y) => v(y) - v(x));
  const enlaces: Enlace[] = [];
  enlaces.push({ donde: "Open Library", tipo: "prestamo", texto: "Ver si se presta", url: b.ol ? `${OL}/works/${b.ol}` : `${OL}/search?${new URLSearchParams({ q: `${b.titulos.slice(-1)[0]} ${b.autor}` })}` });
  return { streams: l, enlaces, catalogos: nombres, fallos: nombres.filter((_, i) => r[i].status === "rejected") };
}

// ── Rutas ──
type Resp = { estado: number; cuerpo: unknown; cache?: number };
const mal = (error: string, estado = 400): Resp => ({ estado, cuerpo: { error } });
const ID = /^(ol:OL\d{1,12}W|ap:\d{1,15}|gut:\d{1,7})$/;

const LG="https://libgen.li";
export function librosLG(html:string) {
  const found=new Map<string, Fuente>();
  if(!/<table\b/i.test(html)&&!/no results|nothing found|0 records/i.test(html))throw Error("catálogo no disponible");
  for(const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
    const c=Array.from(row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>m[1]);
    if(c.length<9 || !/^epub$/i.test(sinHtml(c[7])) || !/^(English|eng|en)$/i.test(sinHtml(c[4])))continue;
    const hash=/(?:ads|get)\.php\?md5=([a-f0-9]{32})\b/i.exec(row[1])?.[1]?.toLowerCase();
    const anchor=/<a\b(?:[^"'<>]|"[^"]*"|'[^']*')*?\bhref\s*=\s*["'][^"']*edition\.php[^"']*["'](?:[^"'<>]|"[^"]*"|'[^']*')*>([\s\S]*?)<\/a>/i.exec(c[0]);
    const titulo=sinHtml((anchor?.[1]||c[0]).replace(/<(?:[^<>"']|"[^"]*"|'[^']*')*>/g,' ')).slice(0,200);
    if(!hash||!titulo)continue;
    found.set(hash,{id:'lg:'+hash,fuente:'LibGen',tecnica:'HTML',titulo,autor:sinHtml(c[1]).slice(0,120),idioma:'Inglés',formato:'EPUB',archivo:'/archivo/libgen/'+hash+'/epub',bytes:0,web:LG+'/ads.php?md5='+hash});
  }
  return [...found.values()].slice(0,25);
}
export function librosTPB(rows:unknown){
  if(!Array.isArray(rows))throw Error('catálogo no disponible');
  const found=new Map<string,Fuente & {infoHash:string}>();
  for(const row of rows){
    const h=String(row?.info_hash||'').toLowerCase(), titulo=String(row?.name||'').slice(0,200), size=Number(row?.size);
    if(String(row?.category)!=='601'||!/\bepub\b/i.test(titulo)||!/^[a-f0-9]{40}$/.test(h)||/^0+$/.test(h)||!(size>500&&size<=104857600))continue;
    found.set(h,{id:'tpb:'+h,fuente:'The Pirate Bay',tecnica:'P2P',titulo,autor:'',idioma:'Idioma sin verificar',formato:'EPUB',archivo:'',bytes:size,web:'',infoHash:h});
  }
  return [...found.values()].slice(0,25);
}

const ZL = "https://z-lib.sk";
export function fichasZLibrary(html:string) {
  const items = new Map<string,{id:string;titulo:string;autor:string;idioma:string;url:string}>();
  let cards=0, parsed=0;
  for (const match of html.matchAll(/<z-bookcard\b([^>]{0,8000})>([\s\S]{0,32000}?)<\/z-bookcard\s*>/gi)) {
    cards++;
    const attr=(name:string)=>sinEnt(new RegExp('\\s'+name+'\\s*=\\s*["\\x27]([^"\\x27]*)["\\x27]','i').exec(match[1])?.[1]||'').trim();
    const slot=(name:string)=>sinHtml(new RegExp('<([a-z0-9-]+)\\b[^>]*\\bslot=["\\x27]'+name+'["\\x27][^>]*>([\\s\\S]*?)<\\/\\1>','i').exec(match[2])?.[2]||'');
    const href=attr('href');
    if(!href||href.length>1200)continue;
    let u:URL;
    try{u=new URL(href,ZL)}catch{continue}
    const id=/^\/book\/(\d{1,15})\/[a-z0-9]+(?:\/[^/]+)?\/?$/i.exec(u.pathname)?.[1];
    if(!id||u.origin!==ZL||u.username||u.password)continue;
    const titulo=(slot('title')||attr('title')).slice(0,200);
    if(!titulo||!attr('extension'))continue;
    parsed++;
    if(attr('extension').toLowerCase()!=='epub')continue;
    const lang=attr('language');
    if(lang&&!/^(en|eng|english|inglés)(?:\b|$)/i.test(lang))continue;
    items.set(id,{id:'zl:'+id,titulo,autor:(slot('author')||attr('author')).slice(0,120),idioma:lang?'Inglés':'Idioma sin confirmar',url:ZL+u.pathname});
    if(items.size===25)break;
  }
  if(!parsed&&(cards||!/no (?:books|results) (?:were )?found|nothing found/i.test(html)))throw Error('catalog');
  return [...items.values()];
}
async function consultarZLibrary(q:string){
  const u=ZL+'/s/'+encodeURIComponent(q)+'?languages%5B%5D=english&extensions%5B%5D=epub';
  const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(8500),headers:UA});
  if(!r.ok||!r.body||!r.headers.get('content-type')?.includes('text/html'))throw Error('unavailable');
  const reader=r.body.getReader(), decoder=new TextDecoder();
  let html='',bytes=0;
  for(;;){
    const {value,done}=await reader.read();if(done)break;
    bytes+=value.length;
    if(bytes>4000000){await reader.cancel();throw Error('large')}
    html+=decoder.decode(value,{stream:true});
  }
  return fichasZLibrary(html+decoder.decode());
}

async function internacional(q:string){
  const sources=['LibGen','The Pirate Bay'];
  const r=await Promise.allSettled([
    texto(LG+'/index.php?'+new URLSearchParams({req:q,res:'25'}),7500).then(librosLG),
    json('https://apibay.org/q.php?'+new URLSearchParams({q,cat:'601'}),7500).then(librosTPB)
  ]);
  const streams:Fuente[]=[];
  r.forEach(x=>{if(x.status==='fulfilled')streams.push(...x.value)});
  return {streams,fallos:sources.filter((_,i)=>r[i].status==='rejected')};
}

export async function addon(ruta: string): Promise<Resp> {
  if (ruta === "/manifest.json") return { estado: 200, cuerpo: MANIFEST, cache: 3600 };
  const m = /^\/(catalog|meta|stream)\/libro\/([^/]{1,60}?)(?:\/([^/]{1,400}))?\.json$/.exec(ruta);
  if (!m) return mal("Esa dirección no existe.", 404);
  let id: string, extra: URLSearchParams;
  try { id = decodeURIComponent(m[2]); extra = new URLSearchParams(m[3] || ""); } catch { return mal("Parámetros no válidos."); }
  try {
    if (m[1] === "catalog") {
      const salto = Math.min(5000, Math.max(0, Number(extra.get("skip")) || 0)), q = (extra.get("search") || "").trim().slice(0, 120), g = extra.get("genre") || "";
      if(id==="zlibrary" && q.length>1 && !/^\.+$/.test(q)){
        try {
          const items=await conCache('zlibrary:'+q,300000,()=>consultarZLibrary(q));
          return {estado:200,cuerpo:{items},cache:300};
        }catch{return {estado:200,cuerpo:{items:[],unavailable:true},cache:0}}
      }
      if(id==="internacional" && q.length>1){
        const result=await internacional(q);
        return {estado:200,cuerpo:result,cache:result.fallos.length?0:300};
      }
      let l: Libro[];
      if (id === "libres") l = await libres(salto);
      else if (id === "leidos") l = salto ? [] : await topAp();
      else if (id === "gratis") l = salto ? [] : await topAp("", "topfreeebooks");
      else if (id === "tema" && /^[a-z ]{3,40}$/.test(g)) l = await conCache(`t:${g}:${salto}`, 12 * 3600e3, () => porTema(g, salto));
      else if (id === "buscar" && q.length > 1) l = await conCache(`q:${llano(q)}:${salto}`, 3600e3, () => buscar(q, salto));
      else return mal("Parámetros no válidos.");
      const v = new Set<string>();
      return { estado: 200, cuerpo: { metas: l.filter((x) => !v.has(x.id) && v.add(x.id)), siguiente: salto + (id === "libres" ? 25 : PAGINA) }, cache: 3600 };
    }
    if (!ID.test(id)) return mal("Identificador no válido.");
    const b = await buscado(id);
    if (m[1] === "meta") {
      const s = await conCache("s:" + id, 24 * 3600e3, () => sinopsis(b));
      return { estado: 200, cuerpo: { meta: { id, type: "libro", name: b.titulos[0], original: b.titulos[1] || "", autor: b.autor, anio: b.anio, poster: b.poster, temas: b.temas, sinopsis: s } }, cache: 86400 };
    }
    const f = await conCache("f:" + id, 3600e3, async () => { const x = await fuentes(b); if (x.fallos.length) throw Object.assign(new Error("parcial"), { x }); return x; }).catch((e) => { if (e?.x) return e.x; throw e; });
    return { estado: 200, cuerpo: f, cache: f.fallos.length ? 0 : 3600 };
  } catch (e) {
    return (e as Error).message === "no-existe" ? mal("No se encuentra ese libro.", 404) : mal("La fuente de libros no responde.", 502);
  }
}

// ── El archivo ──
// La dirección se construye aquí a partir de un identificador: nunca se acepta una dirección de fuera.
const HOST_OK = /(^|\.)(gutenberg\.org|wmcloud\.org|archive\.org)$/;
const MAX_BYTES = 120 * 1024 * 1024;
export async function urlArchivo(ruta: string): Promise<string> {
  const [, , fuente, crudo, fmt] = ruta.split("/");
  let id = ""; try { id = decodeURIComponent(crudo || ""); } catch { return ""; }
  if(fuente==='libgen' && /^[a-f0-9]{32}$/.test(id) && fmt==='epub'){
    const page=await texto(LG+'/ads.php?md5='+id,8000);
    for(const link of page.matchAll(/href=["']([^"']{1,1600})["']/gi)){
      const u=new URL(sinEnt(link[1]),LG);
      if(u.origin===LG && u.pathname==='/get.php' && u.searchParams.get('md5')?.toLowerCase()===id && u.searchParams.get('key'))return u.href;
    }
    return '';
  }
  if (fuente === "elejandria" && /^\d{1,8}~\d{1,8}$/.test(id) && fmt === "epub") return ELE + "/libro/link_descarga_libro/" + id.replace("~","/");
  if (fuente === "ganso" && /^[\w.-]{1,160}\.epub$/i.test(id) && fmt === "epub") return (await novedadesGP()).find(x=>x.clave===id)?.url || "";
  if (fuente === "textos" && codigoTexto.test(id) && fmt === "epub") return TEXTOS + "/" + id.replace("~", "/") + "/epub";
  if (fuente === "gutenberg" && /^\d{1,7}$/.test(id)) { const u = (await fichaGut(id)).epub?.url || ""; return u; }
  if (fuente === "wikisource" && id.length < 200 && !/[\/#?|<>\[\]{}]/.test(id)) return `https://ws-export.wmcloud.org/?${new URLSearchParams({ format: "epub", lang: "es", page: id.replace(/ /g, "_") })}`;
  if (fuente === "archive" && /^[\w.-]{3,100}$/.test(id) && /^(epub|pdf)$/.test(fmt || "")) {
    const md = await conCache("iam:" + id, 24 * 3600e3, async () => (await json(`${IA}/metadata/${id}/metadata`)).result as { collection?: string | string[]; "access-restricted-item"?: string });
    const col = [md?.collection || []].flat();
    if (md?.["access-restricted-item"] === "true" || !col.some((c) => BIBLIOTECAS.includes(c)) || col.some((c) => RESTRINGIDO.test(c))) return "";
    const f = elegirIA(await archivosIA(id), fmt.toUpperCase());
    return f ? `${IA}/download/${id}/${f.name.split("/").map(encodeURIComponent).join("/")}` : "";
  }
  return "";
}
export async function archivo(ruta: string): Promise<Response | null> {
  let u = await urlArchivo(ruta);
  for (let i = 0; i < 6 && u; i++) {
    const x = new URL(u);
    const origen = ruta.startsWith("/archivo/libgen/") ? LG : ruta.startsWith("/archivo/textos/") ? TEXTOS : ruta.startsWith("/archivo/elejandria/") ? ELE : ruta.startsWith("/archivo/ganso/") ? GP : "";
    if (origen ? x.origin !== origen || !!x.username || !!x.password : !HOST_OK.test(x.hostname)) return null;
    x.protocol = "https:";
    // El tiempo límite es para empezar a recibir, no para la descarga entera
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 45000);
    let r: Response;
    try { r = await fetch(x.href, { headers: UA, redirect: "manual", signal: corte.signal }); } finally { clearTimeout(reloj); }
    const sig = r.status >= 300 && r.status < 400 && r.headers.get("location");
    if (sig) { await r.body?.cancel().catch(() => {}); u = new URL(sig, x).href; continue; }
    const tipo = r.headers.get("content-type") || "", largo = Number(r.headers.get("content-length")) || 0;
    if (!r.ok || !r.body || /text\/html/.test(tipo) || largo > MAX_BYTES) { await r.body?.cancel().catch(() => {}); return null; }
    const h: Record<string, string> = { "Content-Type": /\/pdf$/.test(ruta) ? "application/pdf" : "application/epub+zip", "Cache-Control": "private, max-age=3600" };
    if (largo && !r.headers.get("content-encoding")) h["Content-Length"] = String(largo);
    return new Response(r.body, { status: 200, headers: h });
  }
  return null;
}

// ── Servidor (en el ordenador, herramientas/servidor-local.mjs usa addon() y archivo() directamente) ──
const ALLOWED_USERS = new Set([
  "ad47446f-0c28-475f-8b74-362b908bec24",
  "9ccf2e37-6c4e-495b-a5bf-5542d95fa895",
]);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Expose-Headers": "content-length",
  "Access-Control-Max-Age": "600",
  "X-Content-Type-Options": "nosniff",
};
const reply = (status: number, cuerpo: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, "Content-Type": "application/json", ...extra } });

const permitidos = new Map<string, number>();   // cuentas ya comprobadas (5 min)
async function estaPermitido(url: string, anon: string, authorization: string, id: string): Promise<boolean> {
  if (ALLOWED_USERS.has(id)) return true;
  if ((permitidos.get(id) || 0) > Date.now()) return true;
  try {
    const r = await fetch(`${url}/rest/v1/cm_permitidos?select=user_id&user_id=eq.${encodeURIComponent(id)}`, {
      headers: { authorization, apikey: anon, accept: "application/json" }, signal: AbortSignal.timeout(10000),
    });
    const filas = r.ok ? await r.json() : [];
    const si = Array.isArray(filas) && filas.some((f: { user_id?: string }) => f?.user_id === id);
    if (si) permitidos.set(id, Date.now() + 5 * 60_000);
    return si;
  } catch { return false; }
}

if ("Deno" in globalThis) {
  // deno-lint-ignore no-explicit-any
  const D = (globalThis as any).Deno;
  D.serve(async (req: Request) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "GET") return reply(405, { error: "Método no permitido." });
    const authorization = req.headers.get("authorization") || "";
    if (!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)) return reply(401, { error: "Debes iniciar sesión." });
    const url = D.env.get("SUPABASE_URL"), anon = D.env.get("SUPABASE_ANON_KEY");
    if (!url || !anon) return reply(503, { error: "Servicio de autenticación no disponible." });
    let user;
    try {
      const r = await fetch(`${url}/auth/v1/user`, { headers: { authorization, apikey: anon }, signal: AbortSignal.timeout(10000) });
      if (r.status === 401 || r.status === 403) return reply(401, { error: "Sesión no válida." });
      if (!r.ok) return reply(503, { error: "No se pudo comprobar la sesión." });
      user = await r.json();
    } catch { return reply(503, { error: "No se pudo comprobar la sesión." }); }
    if (!user?.id || user.is_anonymous === true || !(await estaPermitido(url, anon, authorization, user.id))) {
      return reply(403, { error: "Esta cuenta no tiene acceso a CineMood." });
    }
    const ruta = new URL(req.url).pathname.replace(/^.*?\/libros-addon(?=\/)/, "");
    if (ruta.startsWith("/archivo/")) {
      const a = await archivo(ruta).catch(() => null);
      if (!a) return reply(502, { error: "Ese archivo no está disponible ahora mismo." });
      const h = new Headers(a.headers);
      for (const [k, v] of Object.entries(cors)) h.set(k, v);
      return new Response(a.body, { status: a.status, headers: h });
    }
    const r = await addon(ruta);
    return reply(r.estado, r.cuerpo, { "Cache-Control": r.cache ? `private, max-age=${r.cache}` : "no-store" });
  });
}
