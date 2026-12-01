package es.cinemood.tv.datos

import es.cinemood.tv.R

// CineMood TV · «TV en Directo»: canales que emiten gratis y en abierto (nada de pago), sin tener que
// abrir la app del operador. De momento solo España, con los canales de RTVE: son los únicos con un
// enlace oficial estable que se puede poner aquí sin depender de terceros. Antena 3, Cuatro, Telecinco,
// laSexta y Pluto TV se quedan fuera por ahora: no hay un enlace directo igual de fiable todavía.

data class CanalDirecto(val id: String, val nombre: String, val logo: Int, val url: String, val emisora: String)

data class PaisTv(val id: String, val nombre: String, val canales: List<CanalDirecto>)

object CanalesDirecto {
    private val espana = listOf(
        CanalDirecto("la1", "La 1", R.drawable.canal_la1, "https://rtvelivestream.rtve.es/rtvesec/la1/la1_main.m3u8", "RTVE"),
        CanalDirecto("la2", "La 2", R.drawable.canal_la2, "https://rtvelivestream.rtve.es/rtvesec/la2/la2_main.m3u8", "RTVE"),
        CanalDirecto("24h", "24 Horas", R.drawable.canal_24h, "https://rtvelivestream.rtve.es/rtvesec/24h/24h_main_dvr.m3u8", "RTVE"),
        CanalDirecto("clan", "Clan", R.drawable.canal_clan, "https://rtvelivestream.rtve.es/rtvesec/clan/clan_main.m3u8", "RTVE"),
        CanalDirecto("tdp", "Teledeporte", R.drawable.canal_tdp, "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8", "RTVE"),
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
