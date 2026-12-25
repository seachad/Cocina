# Socarrat

Cocina fácil para quien empieza, quien ya cocina y quien no disfruta cocinando y quiere resolver la comida sin complicaciones. Recetas con pasos guiados, temporizadores y lista de ingredientes. La aplicación funciona en el navegador y conserva sus preferencias y progreso en el almacenamiento local del dispositivo.

## Trabajar en local

Con Node.js 20 o posterior:

```powershell
npm install
npm run check
npm test
npm run dev
```

## Publicación

El proyecto está preparado para desplegarse como Worker de archivos estáticos en `https://socarrat.games.pecomac.com`. La configuración y el procedimiento para nuevos proyectos están en [docs/CLOUDFLARE_GAMES.md](docs/CLOUDFLARE_GAMES.md). La dirección solo funcionará después de desplegar el Worker y comprobar el dominio en Cloudflare.

El proyecto utiliza fuentes de Google y jsPDF desde un CDN; esas funciones requieren conexión a esos servicios. El estado guardado en el navegador no se comparte automáticamente entre dispositivos ni entre distintos dominios.

## Catálogo y menús (28/11/2026)

El catálogo contiene 129 recetas: las 8 originales, la ampliación de 100 (35 entrantes, 40 principales y 25 postres) otras 20 al horno (5 entrantes y 15 principales) y carrilleras de cerdo guisadas. Las nuevas recetas se mantienen en `recetas-extra.js`; se cargan antes de `recetas.js`, que conserva las originales. Todas usan la plantilla compartida de ingredientes escalables, horario, PDF y modo cocina.

`catalogo.js` contiene búsqueda, clasificación temporal, frase explicativa y generación de menús. Las etiquetas se alternan con botones accesibles: OR dentro de cada categoría y AND entre categorías. La búsqueda textual ignora tildes y mayúsculas. Se muestran 18 resultados inicialmente, ampliables sin perder filtros.

El menú combina entrante, principal y postre y suma energía y tiempo secuencial. Respeta país, región, ocasión, dificultad, tiempo por receta y salud. Ignora texto, ingrediente y tipo, tal como explica su interfaz. Las preferencias vegetarianas admiten recetas veganas y las pescetarianas también vegetarianas; la opción carnívora exige carne en el principal. Si falta un tipo de plato, avisa y no relaja filtros silenciosamente.

Las calorías son orientativas por ración, no valores analíticos ni consejo médico. Las nuevas recetas suman cantidades comestibles con una tabla genérica editable en `recetas-extra.js`, incluyendo todo el aceite y redondeando a 10 kcal. Se explicitan los factores para conchas y huesos. Las ocho recetas anteriores usan estimaciones editoriales. El perfil Equilibrado/Moderado/Ocasional es editorial y sus criterios se muestran en la interfaz, con referencia a las recomendaciones generales de AESAN, sin atribuirle la evaluación de las recetas. País/región indican tradición o inspiración, y las ocasiones son sugerencias.

Validación: comprobación de sintaxis, 43 pruebas automáticas y generación de archivos públicos. La comprobación visual no pudo completarse: el control del navegador se detuvo al no poder verificar la URL de la ventana de Windows.

La ampliación al horno incluye lubina, merluza, bacalao, salmón, trucha, pollo, pavo, conejo, solomillo, albóndigas y opciones vegetales. La búsqueda compara palabras normalizadas y sus variantes de plural (-s, -es y -ces/-z), manteniendo la combinación de etiquetas y la frase explicativa.

## Especias

La sección `#especias`, enlazada desde la portada, agrupa 32 recomendaciones en carnes, aves, pescados, sopas, verduras, legumbres, arroces/pasta y postres. Cada ficha incluye el porqué, una dosis inicial para cuatro raciones y el momento de incorporación. Distingue hierbas y mezclas, enlaza recetas del catálogo y ofrece fuentes culinarias para ampliar. Sus datos están en `especias.js`.

El buscador reconoce equivalencias culinarias explícitas (por ejemplo, carrillada/carrillera, patata/papa, boniato/batata y lubina/róbalo), incluyendo plurales y tildes, y mantiene los filtros seleccionados. Las equivalencias están definidas en `catalogo.js`; no se reemplaza un corte concreto por todas las recetas de su carne.

## Procedimiento común de Games

Para regularizar el despliegue, publicar cambios o incorporar aplicaciones nuevas, seguir el [procedimiento común de Games](https://github.com/seachad/Cocina/blob/main/docs/CLOUDFLARE_GAMES.md). Incluye el inventario de los cinco sitios, credenciales por repositorio, plantilla de publicación, alta de proyectos, comprobaciones funcionales y recuperación. Un flujo correcto debe haber ejecutado la publicación; un paso omitido no acredita un despliegue.


## Ingredientes disponibles, lectura y reloj (13/12/2026)

«No tengo» guarda los ingredientes ausentes por receta en este navegador. `adaptaciones.js` crea una copia con pasos, guía y lectura coherentes; el PDF usa la lista adaptada. Las carrilleras admiten combinaciones de verduras, sal y romero ausentes, y agua en lugar de caldo. En otras recetas se sustituyen caldos por agua y se automatizan solo omisiones que pueden reescribirse sin perder acciones. Si no hay adaptación fiable, se explican opciones y se impide comenzar con instrucciones incompatibles. No se recalculan calorías ni etiquetas nutricionales; se avisa de que corresponden al original.

Las tarjetas de recetas y especias y los pasos tienen «Cuéntamelo». La ayuda breve conserva cantidades de referencia, fuego y punto; «Expláyate» abre las instrucciones largas y los motivos. La voz se solicita directamente desde el toque. Si el navegador no enumera voces se pide `es-ES`; si enumera solo voces de otros idiomas, se informa en lugar de elegir inglés. Los errores y el arranque sin respuesta se muestran en pantalla. El sonido real sigue dependiendo de las voces y del volumen del dispositivo.

«Seguir desde aquí» arranca el modo cocina en el paso elegido. «Reiniciar este paso desde ahora» repone su duración original y recalcula la hora de fin; en un paso manual reinicia el tiempo transcurrido. Las pruebas cubren faltas combinadas, restauración, cantidades, voz y reinicio estando en marcha, pausado o terminado.

## Identidad y prueba de sonido (13/12/2026)

La portada conserva SOCARRAT como marca y muestra «Cocina fácil, te guste cocinar o no». El tono actual se describe en la versión 1.3.0.

`ayuda-voz.html#prueba` distingue reproducción de un archivo WAV, síntesis con voz española seleccionada y síntesis alternativa solicitando es-ES sin fijar una voz. Muestra datos del navegador y voces enumeradas para que el usuario pueda comunicar el resultado; no envía esos datos a ningún servidor. `prueba-sonido.wav` contiene tres tonos generados localmente, sin servicios externos. La primera lectura no llama cancel sobre un sintetizador inactivo.

Comprobación de entorno: el usuario confirma que la lectura funciona en un navegador Windows normal, pero no en el panel integrado de ChatGPT. En iPhone usa Chrome; su resultado de las pruebas audibles está pendiente. Los eventos onstart/onend no demuestran que el usuario oiga el altavoz. No declarar resuelto el sonido de iPhone solo porque se emitan esos eventos.

## SOCARRAT y tono editorial (14/12/2026)

SOCARRAT conserva el título principal. Desde la versión 1.3.0, `tono.js` elimina los ganchos y remates humorísticos: las instrucciones escritas y habladas usan lenguaje directo, conservando cantidades, temperaturas y duraciones.

Se retira la interfaz «No tengo» por decisión del propietario. La aplicación ya no lee ni aplica las antiguas selecciones guardadas: todas las recetas vuelven a mostrarse completas y se conserva la ayuda desplegable de sustituciones. `adaptaciones.js` queda como módulo histórico probado, pero no se carga desde la página ni afecta a la receta. Los apartados anteriores sobre selección de faltas describen la versión anterior.


## Versión 1.3.0 · 20/12/2026

Propietario: Fernando Garcia Varela. Implementación: ChatGPT (Astra), Seachad - (FGV).

### Cocina por tandas

En las recetas que tienen un punto de corte revisado, «Organiza la cocina» permite elegir «Del tirón» o «Por tandas». El plan muestra qué preparar ahora, cómo conservarlo y qué hacer al volver. Puede elegirse una hora de vuelta o dejarla abierta; «Quiero comer a las» calcula cuándo retomar. La preparación inicial siempre empieza ahora. Los retrasos consumen el margen de la pausa antes de desplazar la hora de comer; no reducen tiempos de cocción.

`tandas.js` mantiene planes explícitos para sofritos antes de añadir arroz, pasta o huevos; salsas antes de cocinar pescado; y guisos después de completar la cocción. Bogavante y arroz con pollo separan la elaboración del sofrito de la preparación de la proteína: no conservan marisco o pollo solo dorados. El paso manual de guardar exige apagar el fuego, enfriar rápidamente y refrigerar. Al retomar se comprueba la conservación y se incluye el recalentado. La ventana de planificación es de 24 horas; no garantiza la conservación del alimento.

Las recetas sin un punto de corte revisado ofrecen preparación de ingredientes y conservan la cocción seguida. El resto del catálogo no recibe pausas automáticas basadas en palabras del título.

### Reloj y progreso

La interfaz inicia el motor con `confirmarPasos:true`. Al vencer el reloj, emite un aviso una sola vez y espera «Hecho». El paso no avanza por sí solo. «+1 min» concede un minuto completo desde el momento de pulsarlo si el temporizador ya venció. Pasos manuales, pausas, reinicios y retrasos recalculan tanto la previsión de fin como las horas de los pasos pendientes.

`sesion.js` valida y serializa el estado. El progreso se guarda por receta en localStorage y se recupera mediante «Continuar cocina». Cerrar la página o suspender la pestaña conserva los instantes reales; al volver, un reloj vencido espera confirmación. Entre tandas no empieza ningún paso hasta «Retomar cocina». La sesión queda ligada a este navegador y dominio. Cambiar IDs, fases, orden o duraciones invalida una sesión incompatible; un cambio de redacción usa la receta actual. «Empezar de nuevo» requiere una segunda pulsación para descartar el progreso.

El navegador no garantiza avisos de voz cuando la página está cerrada o el teléfono está bloqueado. Recuperar correctamente el tiempo no implica emitir alarmas en segundo plano.

### Maridajes

`maridajes.js` incluye 20 vinos y selecciona cuatro por receta: Cutre, Barato, Cool y Nivel Dios. Usa perfiles de pescado, marisco, carnes, aves con cítricos, setas, verduras y platos frescos. Los postres de fruta y repostería reciben moscateles; los de cacao, vinos dulces de Pedro Ximénez. Las 129 recetas tienen propuestas.

Cada ficha muestra tipo, zona, motivo del maridaje, precio aproximado, volumen real y referencia de precio. Las botellas de 37,5 o 50 cl se indican expresamente. Los precios son referencias de consulta del 20/12/2026, sin transporte; no son cotizaciones ni disponibilidad en tiempo real. Los maridajes son recomendaciones editoriales.

### Criterio editorial

Se eliminan bromas, ganchos, metáforas graciosillas y coletillas repetidas en tarjetas, recetas, explicaciones y voz. La ayuda mantiene el nombre «Para tontos», escrito completo. Ante la duda se conserva solo la explicación útil.

### Comprobación y publicación

Ejecutar `npm run check`, `npm test` y `npm run build`. La construcción copia únicamente activos públicos; los módulos nuevos se incluyen tanto en el sitio estático como en la validación. Las pruebas cubren relojes vencidos, retrasos, confirmación única, conservación de tiempos pendientes, recarga y pausas entre tandas, además de planes de recetas y maridajes.

La acción existente de Cloudflare requiere `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` configurados en el repositorio. La publicación de GitHub Pages es independiente: su resultado no demuestra que el dominio de Cloudflare se haya actualizado.

## Versión 1.3.1 · 24/12/2026

El catálogo llega a 130 recetas con el redondo de Angus al horno en salsa de cebolla y zanahoria. La receta está pensada para piezas enteras de vacuno sin rellenar. El modo cocina espera la confirmación de la temperatura de cada pieza antes del reposo de 10 minutos. Se aplica el criterio de [USDA FSIS para asados de vacuno](https://ask.fsis.usda.gov/article/To-what-temperature-should-I-cook-beef) de alcanzar 63 °C en el centro y dejar reposar al menos 3 minutos.

El buscador admite preguntas como «¿Cómo se cocinan los redondos de Angus?». Conserva los filtros y los términos del plato. Corrige erratas en títulos e ingredientes y mantiene la búsqueda exacta de etiquetas, evitando que «costillas» se confunda con «Castilla». Si no hay resultados, indica si los filtros ocultan coincidencias o si el texto tampoco coincide con el catálogo completo.

## Versión 1.3.2 · 25/12/2026 · Recuperación de voz

El usuario comunica que no oye la voz en Chrome en su iPhone. La salida audible de ese dispositivo sigue pendiente de confirmación; los eventos del navegador no permiten comprobarla desde el servidor.

«Probar voz alternativa» está disponible en las recetas, en el modo cocina y junto al estado de lectura. Repite el último texto solicitando `es-ES` al sistema, sin fijar la voz que pudo fallar. La elección queda guardada como «Español · voz del sistema» y se puede cambiar en el selector. La selección automática continúa sin asignar voces enumeradas de otros idiomas. La alternativa no instala voces: si el sistema no dispone de español, puede fallar también.

Todos los botones que solicitan voz desactivan el silencio guardado de Socarrat. Al continuar una cocina se narra el paso desde el mismo toque, respetando el silencio y las pausas entre tandas, y sin duplicar un aviso de tiempo cumplido. El reloj mantiene sus reglas anteriores.

El motor ignora los eventos de locuciones antiguas antes de modificar temporizadores. Si una lectura no inicia en ocho segundos, cancela esa petición y permite recuperarla. «Parar voz» actualiza también el estado de la interfaz. La página de pruebas usa el mismo motor, incluida la reanudación de síntesis pausada, sin servicios de voz externos.

Validación: sintaxis, 135 pruebas automatizadas (16 del motor de voz) y construcción de archivos públicos. Se comprobaron además cinco escenarios de integración con DOM y lector simulados: alternativa y silencio, continuación normal, continuación vencida sin duplicados, silencio conservado y pausa entre tandas. Estas comprobaciones no certifican la salida de audio del iPhone. Para confirmarla, usar `ayuda-voz.html#prueba` y comunicar si se oyen las notas, la voz seleccionada y la alternativa.
