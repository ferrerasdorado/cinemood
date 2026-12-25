# Traducir un EPUB en el Mac

Requiere Ollama en Aplicaciones, TranslateGemma 12B y Python 3.10 o posterior. El lanzador descarga el modelo si falta. No se usa una cuenta ni una API de pago.

1. Abre LibroMood.command desde Finder. Si has clonado el repositorio y el archivo no tiene permisos de ejecución, ejecuta `zsh LibroMood.command` dentro de esta carpeta.
2. En la ventana del navegador, elige un EPUB en inglés que puedas traducir y pulsa **Traducir y descargar**. El proceso se realiza en el Mac. Deja abiertas las ventanas, con la tapa levantada.
3. Guarda la copia con el sufijo -ES.epub y ábrela en Libros. El archivo original se conserva.
4. Pulsa Ctrl+C en la ventana del lanzador para cerrar el servicio de traducción.

La web se sirve en http://127.0.0.1:8765 y usa Ollama en el puerto local 11434. Desde la ficha en cinemood.es, el botón de traducción de esta rama permite pasar una copia guardada en el mismo navegador. En otros dominios o si el navegador bloquea la comunicación entre ventanas, selecciona el archivo manualmente.

## Límites de esta versión

- Las siete opciones de búsqueda son enlaces externos. Internet Archive recibe la consulta directamente. Las otras seis abren DuckDuckGo. El idioma y la disponibilidad de los resultados externos no están verificados.
- Solo admite EPUB con texto XML válido, hasta 100 MB comprimidos, sin cifrado ni fuentes ofuscadas. No incluye OCR ni conversión de PDF. El lector debe admitir el formato del original.
- Traducción por fragmentos de texto. Las etiquetas intercaladas pueden cortar una frase y afectar a la concordancia. Revisa nombres propios, diálogos y notas. No se traducen imágenes ni se actualizan todos los metadatos editoriales.
- Si se interrumpe, vuelve a seleccionar el mismo archivo. Las traducciones parciales se guardan en texto plano en ~/.libromood hasta completar el libro. No hay sincronización con el NAS ni servicio para el iPhone.
- Ejecuta `python3 test_traducir.py` para probar la reconstrucción de un archivo sintético, la reanudación y el rechazo de cifrado sin descargar modelos.
