// CineMood · aviso diario con los episodios nuevos de los podcasts que sigues (PodcastMood).
// Una sola consulta al directorio de Apple trae lo último de todos; se avisa una vez al día, con todo junto.
// deno-lint-ignore-file no-explicit-any
export type Episodio = { id: string; n: string; pod: string; podId: string; f: number };

// Los que siguen todos los perfiles de la cuenta (user_metadata.cm_audio = {perfil: {r, p}})
export function seguidos(meta: any): string[] {
  const ids = Object.values(meta?.cm_audio || {}).flatMap((x: any) => (Array.isArray(x?.p) ? x.p : [])).map(String);
  return [...new Set(ids)].filter((x) => /^\d{1,15}$/.test(x)).slice(0, 120);
}
export async function ultimos(ids: string[], desde: number, pedir: typeof fetch = fetch): Promise<Episodio[]> {
  const out: Episodio[] = [];
  for (let i = 0; i < ids.length; i += 30) {
    const r = await pedir(`https://itunes.apple.com/lookup?id=${ids.slice(i, i + 30).join(",")}&entity=podcastEpisode&limit=5&country=ES`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) continue;
    const j: any = await r.json();
    for (const x of j.results || []) {
      const f = Date.parse(x.releaseDate || "");
      if (x.wrapperType === "podcastEpisode" && x.trackId && f > desde && f <= Date.now() + 3600e3) out.push({ id: String(x.trackId), n: String(x.trackName || ""), pod: String(x.collectionName || ""), podId: String(x.collectionId || ""), f });
    }
  }
  return out.sort((a, b) => b.f - a.f);
}
export function aviso(eps: Episodio[]): { title: string; body: string; url: string; tag: string } | null {
  if (!eps.length) return null;
  const pods = [...new Map(eps.map((x) => [x.podId, x])).values()];
  if (pods.length === 1) {
    return { title: `🎙️ ${eps.length > 1 ? `${eps.length} episodios nuevos` : "Nuevo episodio"} de ${pods[0].pod}`.slice(0, 110), body: eps[0].n.slice(0, 160), url: `./?accion=podcast&pod=${pods[0].podId}`, tag: "podcasts" };
  }
  const n = pods.slice(0, 3).map((x) => x.pod).join(", "), mas = pods.length - 3;
  return { title: `🎙️ Hoy tienes ${eps.length} episodios nuevos`, body: `${n}${mas > 0 ? ` y ${mas} más` : ""}`.slice(0, 180), url: "./?accion=podcasts", tag: "podcasts" };
}
