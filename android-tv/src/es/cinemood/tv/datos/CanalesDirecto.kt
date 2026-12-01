package es.cinemood.tv.datos

import es.cinemood.tv.R

// CineMood TV · «TV en Directo»: canales que emiten gratis y en abierto (nada de pago), sin tener que
// abrir la app del operador. Cada enlace se ha comprobado en directo (HTTP 200, manifiesto HLS válido)
// antes de meterlo aquí. Antena 3, Cuatro, Telecinco, laSexta y Pluto TV se quedan fuera por ahora:
// ni siquiera TDTChannels (el proyecto dedicado a esto) tiene un enlace directo para ellos — solo un
// link a su web (mitele.es / atresplayer.com), que no sirve para incrustar en la app.

data class CanalDirecto(val id: String, val nombre: String, val logo: Int, val url: String, val emisora: String, val grupo: String)

data class PaisTv(val id: String, val nombre: String, val canales: List<CanalDirecto>)

object CanalesDirecto {
    private val espana = listOf(
        // Nacionales
        CanalDirecto("la1", "La 1", R.drawable.canal_la1, "https://rtvelivestream.rtve.es/rtvesec/la1/la1_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("la2", "La 2", R.drawable.canal_la2, "https://rtvelivestream.rtve.es/rtvesec/la2/la2_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("24h", "24 Horas", R.drawable.canal_24h, "https://rtvelivestream.rtve.es/rtvesec/24h/24h_main_dvr.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("clan", "Clan", R.drawable.canal_clan, "https://rtvelivestream.rtve.es/rtvesec/clan/clan_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("tdp", "Teledeporte", R.drawable.canal_tdp, "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("trece", "TRECE", R.drawable.canal_trece, "https://play.cdn.enetres.net/091DB7AFBD77442B9BA2F141DCC182F5021/021/playlist.m3u8", "COPE", "Nacionales"),
        CanalDirecto("eltorotv", "El Toro TV", R.drawable.canal_eltorotv, "https://streaming-1.eltorotv.com/lb0/eltorotv-streaming-web/index.m3u8", "El Toro TV", "Nacionales"),
        CanalDirecto("bomcine", "BOM Cine", R.drawable.canal_bomcine, "https://squirrel.cdn.plenitas.pro/bomcine/hls/master.m3u8", "Squirrel+", "Nacionales"),
        CanalDirecto("squirrel2", "Squirrel 2", R.drawable.canal_squirrel2, "https://squirrel.cdn.plenitas.pro/squirreldos/hls/master.m3u8", "Squirrel+", "Nacionales"),
        // Autonómicas (la cadena pública principal de cada comunidad, cuando tiene un enlace directo fiable)
        CanalDirecto("cansur", "Canal Sur", R.drawable.canal_cansur, "https://dfk2a268yviz9.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-ddiii1m6jt6of/CanalSurAndaluciaES.m3u8", "Andalucía", "Autonómicas"),
        CanalDirecto("tv3", "TV3", R.drawable.canal_tv3, "https://directes3-tv-cat.3catdirectes.cat/live-content/tv3-hls/master.m3u8", "Catalunya", "Autonómicas"),
        CanalDirecto("etb1", "ETB 1", R.drawable.canal_etb1, "https://cdn1.etbon.eus/etb1/index.m3u8", "País Vasco", "Autonómicas"),
        CanalDirecto("etb2", "ETB 2", R.drawable.canal_etb2, "https://cdn1.etbon.eus/etb2/index.m3u8", "País Vasco", "Autonómicas"),
        CanalDirecto("extremadura", "Canal Extremadura", R.drawable.canal_extremadura, "https://d2ymuyhevki1a1.cloudfront.net/wct-ddd2992e-86fc-4611-a491-7f392259e9ba/continuous/9be76611-d2cd-474d-bf19-ef702ba31b02/index.m3u8", "Extremadura", "Autonómicas"),
        CanalDirecto("canaria", "TV Canaria", R.drawable.canal_canaria, "https://d1oyt3v08gcy18.cloudfront.net/index-events.m3u8", "Canarias", "Autonómicas"),
        CanalDirecto("rioja", "TV Rioja", 0, "https://5924d3ad0efcf.streamlock.net/riojatv/riojatvlive/playlist.m3u8", "La Rioja", "Autonómicas"),
        CanalDirecto("tvg", "TVG", 0, "https://crtvg-europa.flumotion.cloud/playlist_dvr.m3u8", "Galicia", "Autonómicas"),
    )

    // Los países sin canales todavía aparecen igualmente (pestaña visible) pero con la lista vacía:
    // así se ve el menú completo mientras se añaden poco a poco.
    val paises = listOf(
        PaisTv("es", "España", espana),
        PaisTv("it", "Italia", emptyList()),
        PaisTv("uk", "Reino Unido", emptyList()),
        PaisTv("ve", "Venezuela", emptyList()),
        PaisTv("us", "USA", emptyList()),
        PaisTv("pluto", "Pluto TV", emptyList()),
    )
}
