# Socarrat

Recetas fáciles con pasos guiados, temporizadores y lista de ingredientes. La aplicación funciona en el navegador y conserva sus preferencias y progreso en el almacenamiento local del dispositivo.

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

La portada presenta «Cocina para torpes, torpísimos e inútiles» con el lema «Para quedar como Dios, aunque no tengas ni idea». Se conserva el dominio de Socarrat y los enlaces existentes.

`ayuda-voz.html#prueba` distingue reproducción de un archivo WAV, síntesis con voz española seleccionada y síntesis alternativa solicitando es-ES sin fijar una voz. Muestra datos del navegador y voces enumeradas para que el usuario pueda comunicar el resultado; no envía esos datos a ningún servidor. `prueba-sonido.wav` contiene tres tonos generados localmente, sin servicios externos. La primera lectura no llama cancel sobre un sintetizador inactivo.

Comprobación de entorno: el usuario confirma que la lectura funciona en un navegador Windows normal, pero no en el panel integrado de ChatGPT. En iPhone usa Chrome; su resultado de las pruebas audibles está pendiente. Los eventos onstart/onend no demuestran que el usuario oiga el altavoz. No declarar resuelto el sonido de iPhone solo porque se emitan esos eventos.

## SOCARRAT y tono editorial (14/12/2026)

SOCARRAT vuelve a ser el título principal. «Cocina para torpes, torpísimos e inútiles» es el subtítulo. `tono.js` aporta los ganchos por receta y el tono coloquial de pasos, ayudas, medidas, sustituciones, especias y narración, sin alterar ingredientes, cantidades, temperaturas ni duraciones.

Se retira la interfaz «No tengo» por decisión del propietario. La aplicación ya no lee ni aplica las antiguas selecciones guardadas: todas las recetas vuelven a mostrarse completas y se conserva la ayuda desplegable de sustituciones. `adaptaciones.js` queda como módulo histórico probado, pero no se carga desde la página ni afecta a la receta. Los apartados anteriores sobre selección de faltas describen la versión anterior.
