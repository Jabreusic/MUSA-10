# MUSA Core v11 — informe de la primera fase

**Estado: núcleo de motor implementado y verificado por pruebas automáticas. NO integrado todavía en MUSA.html.**
La interfaz actual no se ha tocado, así que sigue funcionando igual y el motor nuevo aún no se puede oír ni ver en el Piano Roll.

## Entregado (`musa-core.js`, sin dependencias, usable en navegador y Node)
- Teoría: 12 tonalidades, 18 escalas/modos, 26 cualidades de acorde (hasta 13ª, sus, aug, dim, add9), acordes diatónicos por apilamiento de terceras, romanos, Camelot, relativas, dominantes secundarias, sustitución tritonal, intercambio modal, modulación (relativa, dominante, subdominante, paralela) con dominante preparatoria, cadencias, conducción de voces con inversiones.
- Mapa armónico único (`project.H`): tonalidad local, escala local, acorde, inversión, notas estructurales/tensiones/notas a evitar/notas de paso, inicio y duración en ticks (PPQ 480). Melodía y acompañamientos solo leen de ahí.
- Melodía con intención: motivos, estructuras (AABA, AA'BB', pregunta-respuesta, motivo-desarrollo-resolución, repetición-transformación-contraste), desarrollo por secuencia/inversión/retrógrado/aumentación, saltos con resolución, apoyaturas, cromatismos, anticipaciones, suspensiones, clímax, cierre con resolución o tensión abierta.
- 18 emociones, mezclables por porcentaje, que cambian registro, saltos, disonancia, silencios, duración, velocidad, articulación, ritmo armónico, síncopa, acordes prestados y escalas.
- Polifonía 0–100 %: terceras, sextas, cuartas, tríadas, séptimas, extensiones, sus4→3ª, fragmentados, abiertos, voz sostenida independiente, pedal.
- Acompañamientos (808, sub, bajo, piano, keys, Rhodes, guitarra, acordes rítmicos, pad, strings, textura, bells, pluck, arp, ostinato, contramelodía) con variantes A/B/C distintas sobre el mismo mapa.
- Análisis (tonalidad con confianza, acordes alternativos, notas fuera de escala), armonización de notas existentes, reharmonización (simple, oscura, cinematográfica, jazz, emocional, experimental), continuar/responder.
- Tiempo: una única función `finalize` (swing + humanización limitada) usada por reproducción, Piano Roll y MIDI. MIDI formato 1, multipista, simultaneidad exacta.
- 16 controles 0–100 (`ctl`), regeneración por región con notas bloqueadas, semillas.

## Resultados de pruebas (`musa-test.js`, 120 composiciones, `test-results.json`)
19 superadas, 0 fallos, 1 no verificada. Incluye 12 tonalidades, polifonía real (72/72), acordes/inversiones (1108/1108 y 553/553), acompañamientos vs. acorde activo (135 261 notas), bajo con la raíz en todos los cambios (6648/6648), 182 acordes prestados, modulaciones 15/15, MIDI con ida y vuelta exacta, semillas, bloqueo de notas, variantes A/B/C 260/260.

## Errores encontrados y corregidos
1. 808 variante B: la octava se recortaba y producía una nota fuera del acorde.
2. Bajo: la quinta era siempre +7, incorrecta sobre acordes m7b5.
3. MIDI: un pedal y una nota de la melodía podían sonar en el mismo tono a la vez (ambiguo en MIDI). Ahora se evita al generar.
4. Nombres de pista MIDI con tildes se corrompían.
5. Dos fallos de la propia batería de pruebas (parseo de Camelot de dos dígitos).

## Limitaciones honestas
- **Pendiente:** integración en MUSA.html (UI, Piano Roll con colores por función, laboratorio de reharmonización, botones del modo asistido, audio). Por eso la prueba 14 (regresiones) y la parte audible de la 15 NO están verificadas.
- **No se ha escuchado nada.** Las pruebas verifican corrección armónica y técnica, no calidad musical. El evaluador interno es heurístico: aprueba el 100 % de los casos, lo que indica que sus umbrales son laxos; hay que afinarlo escuchando resultados.
- Observado en el ejemplo: la repetición de motivos puede salir muy baja (0 en `ejemplo_proyecto.mid`), es decir, melodías variadas pero con poca identidad motívica. Requiere ajuste.
- Acciones del modo asistido implementadas solo en parte (continuar, responder, armonizar notas). Faltan: más oscura, más memorable, segunda voz, simplificar, cambiar ritmo/notas, final alternativo.
- Compases compuestos y ternarios están implementados pero solo probados en 4/4 y 3/4. Compensación de latencia: no implementada. Audio de referencia: no incluido.
- Detección de tonalidad: la real está entre las 3 primeras en 33/42 casos; no es infalible.
