# MUSA 10 · Actualización del motor musical

Consulta la [auditoría musical y las mediciones vigentes](AUDITORIA.md) para los cambios de afinación, libertad armónica, análisis del Piano Roll y correcciones A/B. Las secciones siguientes documentan la integración anterior a la auditoría.

19 de diciembre de 2026. El archivo de uso es `MUSA HTML/MUSA.html`. Se abre directamente en el navegador. La copia de la raíz es idéntica. El respaldo previo está en `respaldo/MUSA.html`.

## Integración

### Instrumentos SoundFont

El selector «Instrumentos · SoundFont SF2» carga una carpeta local o archivos sueltos. La [guía](<INSTRUMENTS/Biblioteca MUSA/LEEME.txt>) incluye rutas y ejemplos. Se conservaron los 45 originales y se verificaron por SHA-256 las 44 copias únicas organizadas. Hay 901 programas con regiones de muestra. En el banco Pyrex se omitió una entrada sin regiones reproducibles.

El lector usa una parte de la [especificación SoundFont 2](https://www.polyphone.io/doc/files/sf_specifications_v2.04.pdf), con muestras PCM, rangos de tecla y velocidad, afinación, bucles, panorámica y envolventes básicas. No implementa todos los moduladores, filtros ni efectos. Los bancos permanecen en el equipo. MUSA guarda las selecciones locales y necesita que vuelvas a elegir la carpeta al reabrir la aplicación.

La prueba `node sf2-test.js` registró señal en 901 de 901 programas al renderizar una nota por programa en Chrome. Se verificaron la asignación, la reproducción, el cambio en la señal del WAV y la restauración tras volver a seleccionar la carpeta. Véase `sf2-results.json`. La prueba no cubre todas las notas, velocidades ni la fidelidad frente a un reproductor externo.

Se conservan la interfaz, el banco A/B/C, el lienzo, el teclado, los efectos, la importación MIDI, el tarareo y las ideas guardadas de MUSA 10. El modo inicial «Motivos y armonía del género» propone un mapa por idea. «Motivos sobre el ciclo activo» conserva los acordes del lienzo. «Técnicas urbanas originales» conserva los ocho generadores históricos. Las acciones asistidas dejan propuestas en el banco hasta que se elige Usar idea.

## Identidad musical urbana

En Motor Creativo, selecciona uno de los 23 perfiles. El tempo y la tonalidad se mantienen al comparar géneros en los modos nuevos. En «Identidad y fusión» se normalizan los pesos de hasta tres perfiles. El motor reparte células enteras entre compases y pondera registro, articulación y riqueza. En frases cortas los porcentajes son aproximados. Las asignaciones individuales de melodía, bajo, acordes y contramelodía tienen prioridad sobre la mezcla general. Los instrumentos siguen el mismo mapa.

Se puede guardar la mezcla con sus controles o crear un perfil derivado con dos células nuevas. En cada célula, el primer campo contiene posiciones de ataque de 0 a 15 y el segundo contiene desplazamientos en grados. El estilo base aporta bajo, voicings y recursos armónicos. Para usar el color de Re, selecciona D en Tónica.

El diseño del dembow toma como referencias históricas las conexiones entre dancehall, reggae en español y producción dominicana descritas en [Remezcla](https://remezcla.com/features/music/si-tu-quiere-dembow-mainstream-dembow/) y [People en Español](https://peopleenespanol.com/chica/dembow-from-jamaica-to-el-alfa/). Los patrones y pesos son decisiones de diseño ajustables.

En «Jabreu Music · Preferencias» marca el lienzo como favorito o rechazado. «Aprender de MIDI» analiza un archivo MIDI 0 o 1 con PPQ y suma sus estadísticas a las favoritas. Se comparan intervalos, ritmos, registros, silencios, acordes, bajos y combinaciones de estilos al elegir candidatos. Los datos agregados se guardan en localStorage del navegador, separados del lienzo. Es posible reducir la influencia a cero o borrar el aprendizaje. Cambiar de navegador o mover el HTML puede cambiar el acceso a esos datos.

## Comparación de géneros

La [muestra de audio](Comparativa-MUSA10.wav) contiene dos compases por perfil con la misma semilla 417, Re menor, 110 BPM, voz, bajo y teclas. Se escuchó la referencia sintetizada, sin percusión. La comparación conserva los mismos timbres.

| Inicio | Perfil | Rasgo audible |
| --- | --- | --- |
| 0,00 s | Dembow dominicano | Ataques cortos y silencios entre respuestas del bajo |
| 4,91 s | Reguetón clásico | Frase más ligada y movimiento conjunto |
| 9,82 s | Trap latino | Arpegio descendente agudo y notas más largas |
| 14,73 s | UK Drill | Registro grave, bordaduras y deslizamientos |

En `genre-results.json` se documentan 138 proyectos adicionales, seis semillas por perfil y ocho candidatas por proyecto. En cada semilla se obtuvieron 23 secuencias de ataques distintas a la misma tonalidad y BPM. Se verificaron 25.659 notas de capas, incluidas 6.648 de bajo. Sobre Re menor séptima sostenido, el bajo B produjo D2, D2, A2, D2, D3, C3 y conservó sus intervalos al recorrer las 12 tónicas.

El comparador de perfiles recuperó el perfil de origen en las 138 muestras sintéticas. El generador y el comparador comparten la biblioteca, así que este resultado solo mide consistencia interna. Falta validación con un repertorio externo etiquetado y escucha independiente. La separación de voces del MIDI personal usa registro medio y notas simultáneas. Puede confundir instrumentos cruzados o acordes arpegiados. En una prueba de 12 semillas con influencia máxima, el ejemplo MIDI cambió la candidata elegida en 2 casos.

En Chrome se verificaron la mezcla 60/30/10, cuatro asignaciones independientes, la escucha de la idea, la creación de un perfil, el aprendizaje del MIDI de 152 notas sin alterar el lienzo, y la persistencia tras recargar. Véase `genre-browser-results.json`. Para repetir las pruebas específicas, ejecuta `node genre-test.js` y `node genre-browser-test.js`. La segunda requiere Playwright y Chrome.

El lienzo usa 16 posiciones internas por compás. La conversión a 480 PPQ depende del compás elegido. El transporte, los rectángulos de las notas y el MIDI usan la misma transformación de swing y humanización. La exportación WAV es una referencia sintetizada de las pistas tonales, sin la batería heredada ni la cadena de efectos de la escucha en vivo.

## Pruebas verificadas

- `musa10-results.json` compara en Chrome el original y la actualización. En ambos se probaron los ocho géneros, tres ideas por género, aplicar, deshacer, rehacer, guardar y abrir una idea, variación, continuación, motivo, cuantización, variante de bajo, reproducción y lectura MIDI. Sin excepciones de página.
- En el HTML actualizado se ejecutaron las 15 acciones del asistente, análisis, laboratorio, bloqueo y regeneración, una generación de 32 compases y siete descargas. La cola de reproducción y los datos usados para el dibujo se contrastaron con el MIDI en 4/4, 3/4, 6/8, 5/4 y 7/8. El WAV descargado contenía señal.
- `test-results.json` registra 20 de 20 comprobaciones superadas en la batería de 120 composiciones, incluidas las regresiones anteriores. Se probaron las doce tónicas, polifonía, acordes, inversiones, préstamos, modulación, relativas, adaptación del bajo, sincronía, MIDI, semillas, diversidad y bloqueos. La tonalidad de referencia o su relativa apareció entre las tres hipótesis en 34 de 42 casos sin modulación analizados.
- `studio-results.json` contiene otras 120 composiciones con 5.760 variantes de los 16 instrumentos tonales, 381.799 notas de acompañamiento revisadas y 141.924 eventos comparados tras releer MIDI, sin fallos registrados. De 600 propuestas internas se descartaron 22 por los umbrales heurísticos. Esto no mide calidad artística.

## Correcciones y límites

Se eliminó la escritura de inversiones desde la pista de piano y se separaron las voces en la exportación. La primera prueba ampliada detectó 22 duraciones de guitarra inválidas y dos diferencias MIDI. Se corrigió el orden de los ataques después del rasgueo. Nueve coincidencias de contramelodías se corrigieron diferenciando las entradas y las subdivisiones de los silencios cortos.

La prueba de regresión cubre los recorridos indicados. Quedan sin verificar la captura física del micrófono, los dispositivos móviles, la latencia acústica y la importación directa en FL Studio. La lectura de comprobación se hizo con el núcleo local. Los timbres de preescucha agrupan instrumentos por familias. En el modo histórico se mantienen los patrones, las funciones y la cuadrícula originales. La detección de tonalidades y las interpretaciones armónicas son aproximaciones. Los cambios de modo que conservan todas las notas originales pueden dejar tensiones deliberadas o conflictos que conviene revisar.

Para reproducir las pruebas desde la raíz, ejecutar en orden `node musa10-test.js`, `node musa-test.js` y `node studio-test.js`. El primero requiere Chrome y Playwright disponible para Node. Los otros dos solo requieren Node. El MIDI demo-proyecto.mid se usa como entrada en la prueba de importación. Para reconstruir el HTML desde el respaldo y los módulos se utiliza `node musa10-build.js`.
