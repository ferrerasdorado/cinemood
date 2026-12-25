# LibroMood · Traductor local con autorización de perfil

La versión 2 requiere el cliente web de esta rama en cinemood.es, el permiso de un solo uso de Supabase y Ollama con translategemma:12b en el mismo Mac. Al cambiar desde la primera versión, cierra el servicio antiguo con Ctrl+C antes de abrir LibroMood.command. El lanzador se puede ejecutar con zsh si la copia descargada no tiene permiso de ejecución. Requiere Python 3.10+.

Abre la ficha con uno de los dos perfiles autorizados. Pulsa **Traducir en este Mac**. Selecciona un EPUB sin cifrar que puedas traducir o usa el que ya esté descargado en ese perfil. El glosario admite hasta 40 pares de términos. Mantén abierta la ficha, el lanzador y la ventana de traducción. La copia terminada se guarda con el sufijo -ES.epub.

Cada traducción requiere conexión para validar el permiso. El servicio local recibe una autorización de 45 segundos, canjeable una sola vez. No recibe la sesión de CineMood. Los perfiles de la misma cuenta comparten identidad de Supabase. El selector no equivale a una autenticación independiente ni impide cambiar a otro perfil disponible. El texto se traduce en el Mac. Los fragmentos parciales quedan en ~/.libromood por perfil y libro hasta terminar. Para reanudar, selecciona el mismo archivo y glosario. Pausar o cancelar espera al final del bloque en curso.

El progreso se calcula por bloques de texto. La revisión estructural no detecta todas las omisiones lingüísticas. No hay memoria automática de personajes, OCR, sincronización NAS ni servicio remoto para el iPhone. Se rechazan archivos cifrados o con recursos ofuscados y EPUB mayores de 100 MB. Ejecuta python3 test_traducir.py para probar con datos sintéticos.

La búsqueda inglesa requiere la versión de libros-addon de esta rama. Solo consulta al pulsar el botón y muestra enlaces de metadatos de Anna’s Archive. Su HTML puede cambiar o requerir JavaScript. No presupone disponibilidad ni descarga un archivo. No se han integrado otras fuentes internacionales nuevas.
