# LibroMood · Traductor local con autorización de perfil

La versión 2 requiere el cliente web de esta rama en cinemood.es, el permiso de un solo uso de Supabase y Ollama con translategemma:12b en el mismo Mac. Al cambiar desde la primera versión, cierra el servicio antiguo con Ctrl+C antes de abrir LibroMood.command. El lanzador se puede ejecutar con zsh si la copia descargada no tiene permiso de ejecución. Requiere Python 3.10+.

Abre la ficha con uno de los dos perfiles autorizados. Pulsa **Traducir en este Mac**. Selecciona un EPUB sin cifrar que puedas traducir o usa el que ya esté descargado en ese perfil. El glosario admite hasta 40 pares de términos. Mantén abierta la ficha, el lanzador y la ventana de traducción. La copia terminada se guarda con el sufijo -ES.epub.

Cada traducción requiere conexión para validar el permiso. El servicio local recibe una autorización de 45 segundos, canjeable una sola vez. No recibe la sesión de CineMood. Los perfiles de la misma cuenta comparten identidad de Supabase. El selector no equivale a una autenticación independiente ni impide cambiar a otro perfil disponible. El texto se traduce en el Mac. Los fragmentos parciales quedan en ~/.libromood por perfil y libro hasta terminar. Para reanudar, selecciona el mismo archivo y glosario. Pausar o cancelar espera al final del bloque en curso.

El progreso se calcula por bloques de texto. La revisión estructural no detecta todas las omisiones lingüísticas. No hay memoria automática de personajes, OCR, descarga desatendida desde el iPhone. Se rechazan archivos cifrados o con recursos ofuscados y EPUB mayores de 100 MB. Ejecuta python3 test_traducir.py para probar con datos sintéticos.


## Cola opcional con Synology

Monta la carpeta personal por SMB. Crea LibroMood/Cola dentro de esa carpeta. Guarda la ruta absoluta de LibroMood en carpeta-nas.txt junto al lanzador en el Mac, sin credenciales. Mantén el archivo fuera de Git. Inicia de nuevo el lanzador si estaba abierto. Usa un volumen privado con permisos adecuados. Las carpetas por perfil organizan los archivos, pero comparten los permisos SMB del propietario.

Con un EPUB guardado en LibroMood, abre Traducir EPUB al castellano, pulsa Preparar para el NAS y después Guardar. Desde Archivos elige LibroMood/Cola. Si el navegador descarga la copia, muévela allí sin cambiar el nombre. Supabase guarda la huella y un permiso asociado al perfil durante 30 días. El EPUB circula por la carpeta compartida. Cuando el Mac esté despierto con el volumen montado y el lanzador en marcha, comprobará los archivos pendientes. El original y el resultado se guardan por perfil en Originales y Castellano. No se toca la cola audiovisual.

## Fuentes internacionales experimentales

Explorar permite consultar LibGen y The Pirate Bay bajo demanda. Solo se solicita el término escrito al pulsar el botón. El formato y el idioma indicados por terceros pueden ser incorrectos. Usa únicamente archivos autorizados. No se garantiza la disponibilidad de los servidores. Requiere actualizar la función libros-addon y la web juntas. Las pruebas de búsquedas usan respuestas simuladas.
