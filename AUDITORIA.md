# MUSA 10 · Auditoría musical del 19 de diciembre de 2026

[Aplicación actualizada](<MUSA HTML/MUSA.html>) · [Versión anterior a la auditoría](respaldo/pre-auditoria/MUSA.html) · [Ejemplos de cuatro géneros](Comparativa-MUSA10.wav)

## Qué producía la sensación de desafinación

La conversión MIDI ya situaba el La4 en 440 Hz. El problema aparecía después. Dos osciladores de la melodía se separaban ±7 cents y los del pad ±9 cents. La interferencia entre esas frecuencias mueve la amplitud y puede volver ambigua la altura. El 808 arrancaba en 2,4 veces la frecuencia objetivo. Las voces de bajo también podían cortarse entre pistas. En el arreglo, varias capas elegían extensiones y notas de aproximación sin comprobar cuánto tiempo chocaban con las otras voces.

Se centraron los osciladores, se redujo el vibrato de flauta, se ajustó el parcial de campana y se separó la gestión de las voces graves. El 808 empieza en la altura escrita salvo deslizamiento intencional. El límite del deslizamiento es 75 ms o el 35 % de la nota, lo que sea menor. Se conserva el salto de octava rítmico del dembow. También se corrigió la sustitución del ciclo armónico al reabrir proyectos cortos.

## Cómo comparar

En el Piano Roll, despliega **Auditoría musical**. Activa las pistas tonales que quieras incluir y su superposición para verlas. El detector considera los intervalos de solapamiento, la posición métrica, el acorde de cada segmento, las notas vecinas y la resolución. Las colas acústicas de los efectos y la batería quedan fuera del análisis armónico.

- **Verde** indica una nota del acorde. **Azul** señala una tensión disponible.
- **Amarillo** distingue pasos, bordaduras, inversiones por revisar y roces breves o escritos en el acorde. **Rojo** señala un conflicto posible. Selecciona la nota o pulsa el aviso para localizarlo y leer la explicación. Prevalece la mayor gravedad durante la nota completa.
- **Detectar problemas armónicos** examina el lienzo. **Reparar armonía**, **Corregir bajo**, **Resolver tensiones**, **Mejorar conducción de voces** y **Corregir afinación** preparan B. La afinación actúa sobre los SoundFonts asignados. El bajo requiere una pista grave activa.
- Escucha **A · Original** y **B · Propuesta** antes de aplicar B. La lista muestra los posibles conflictos de B y el lienzo conserva A hasta aplicar. **Restaurar A** revierte el cambio. Una nueva propuesta usa el estado actual como A. La última comparación de notas aplicada guarda una copia local recuperable al reabrir el mismo lienzo si el navegador permite almacenamiento. Los ajustes de muestras son de sesión y no se escriben en los bancos.

## Prueba comparativa del motor

Se ejecutaron las mismas 100 configuraciones antes y en cada modo. Incluyen 12 tónicas, 23 perfiles de género, cinco escalas, 4 u 8 compases, métricas 4/4, 3/4, 6/8, 5/4 y 7/8, variantes A/B/C, cambios de tonalidad, swing y subdivisión ternaria. Se cruzaron melodía, polifonía, 808, teclas, pad y contramelodía. El cambio de decisiones también altera la densidad y a veces la progresión.

| Medida | Anterior | Seguro | Creativo | Experimental |
|---|---:|---:|---:|---:|
| Eventos | 16.542 | 15.191 | 15.961 | 16.449 |
| Notas marcadas en rojo por el mismo analizador | 924 | 0 | 36 | 570 |
| Notas para revisión en amarillo | 2.437 | 31 | 143 | 2.462 |
| Ataques melódicos fuertes fuera del acorde | 133 | 0 | 0 | 31 |
| Solapamientos de 1 o 13 semitonos durante al menos 120 ticks | 1.881 | 0 | 11 | 1.689 |
| Saltos de más de 7 semitonos seguidos de otro de más de 3 | 161 | 0 | 6 | 171 |
| Notas polifónicas superpuestas a otra altura de la melodía | 1.478 | 1.350 | 1.376 | 1.418 |
| Cambios con fundamental en el 808 | 552/552 | 552/552 | 550/550 | 548/548 |
| Proyectos sin polifonía, errores de sincronía o diferencias de eventos MIDI | 0 | 0 | 0 | 0 |

El recuento bruto de intervalos incluye disonancias intencionales y puede contar varios pares por nota. 120 ticks equivalen a una semicorchea con 480 pulsos por negra. El analizador pondera el contexto y usa un umbral dependiente de la subdivisión. Las etiquetas son heurísticas del propio motor. No equivalen a una evaluación independiente de calidad.

**Seguro** es el valor inicial. Simplifica extensiones generadas, prioriza apoyos del acorde y conserva pasos breves. Reutiliza objetivos del motivo, compensa saltos y guía las voces hacia notas próximas. En este lote fue muy conservador, con 15.157 notas verdes de 15.191. **Creativo** amplía las tensiones disponibles. **Experimental** admite armonías alteradas, cromatismo y ataques disonantes. Los ciclos elegidos explícitamente y las notas bloqueadas pueden conservar disonancias. El interés de una frase, su respiración y su adecuación al género requieren escucha.

## Señal, transporte y MIDI

- Se verificaron las 128 alturas con La4 = 440 Hz, Do4 ≈ 261,626 Hz, la razón de semitono y la duplicación por octava. Se probaron 90 transposiciones de muestras sintéticas con desviaciones conocidas, incluyendo la corrección aplicada por el reproductor SF2.
- En Chrome, con Web Audio sin efectos a 24 kHz, se midieron 44 notas de nueve timbres. El máximo estable anterior fue 9 cents. Tras el ajuste, las 44 dieron 0 cents a resolución de 1 cent entre 180 y 780 ms. En la ventana temprana de 45 a 280 ms el máximo absoluto fue 3 cents. El barrido local mide la zona de la fundamental esperada.
- En otra serie de 100 composiciones de cuatro compases, la cola de reproducción coincidió con los 10.311 eventos MIDI releídos en altura, inicio, duración y velocidad. Se aisló la nota más larga del lead y del 808 de cada composición con duración de prueba limitada a 800 ms. La desviación máxima de las 200 señales fue 2 cents. Esta medición comprueba alturas de destino. No reconstruye por oído todas las voces simultáneas ni verifica cada curva de pitch bend, la latencia física o el timbre de un DAW.
- Las pruebas adicionales pasaron 20/20 comprobaciones generales, 138 proyectos de género y 120 de estudio. El ensayo de interfaz cubrió los cuatro colores, las cinco propuestas, la recuperación A/B después de recargar y una ligadura sobre un cambio armónico.

## Instrumentos importados

Se leyeron las raíces y ajustes de 13.040 zonas en 901 programas de 44 bancos. Los 901 programas produjeron señal en la prueba de una nota por programa. El reproductor respeta la corrección firmada del encabezado y la raíz de zona según la [especificación SoundFont 2.1](https://www.synthfont.com/SFSPEC21.PDF#page=36).

| Resultado de la comprobación acústica | Zonas |
|---|---:|
| Centradas a ±3 cents | 726 |
| Ajuste disponible de más de 3 y hasta 35 cents | 2.138 |
| Revisar raíz o contenido de la muestra | 14 |
| Sin fundamental estable entre las dos ventanas | 6.610 |
| Percusión, material sin altura o escala especial | 1.758 |
| Transposición de zona | 1.010 |
| Duración insuficiente o fuera del rango del estimador | 784 |

La estimación busca periodicidad cerca de la raíz declarada, exige energía en la fundamental y concordancia entre dos ventanas dentro de 5 cents. No puede confirmar por sí sola todas las raíces, en particular si hay un error de octava. Las zonas inciertas quedan intactas. Las 14 alertas corresponden a Celesta, Steinway Grand, Trumpet, Vox Hits, Misc Perc, Soprano Sax, Oboe, Funny Vox y Oboe MT. Una alerta no demuestra que la raíz sea incorrecta.

[Detalle por banco y programa](audit-samples.json). Cada zona contiene en orden raíz MIDI efectiva, tecla mínima, tecla máxima, ajuste en cents, escala, estado y desviación estimada o valor nulo.

## Evidencia reproducible

- Comparar [anterior](audit-before.json), [Seguro](audit-safe.json), [Creativo](audit-creative.json) y [Experimental](audit-experimental.json) con `node audit-baseline.js` y el argumento `--before`, `safe`, `creative` o `experimental`. El vector classes sigue el orden verde, azul, amarillo y rojo.
- Ejecutar `node audit-pitch-test.js` y `node audit-samples.js` para comprobar intervalos y bancos.
- Con Chrome y Playwright disponibles, ejecutar `node audit-audio.js` y `node audit-ui-test.js`. Resultados de [audio anterior](audit-audio-before.json), [audio corregido](audit-audio-safe.json) y [transporte y 200 mediciones](audit-ui.json).
- La compilación con `node musa10-build.js` produce las dos copias idénticas de MUSA 10. El original histórico permanece en `respaldo/MUSA.html`.
