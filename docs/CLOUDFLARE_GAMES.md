# Procedimiento común de publicación y mantenimiento de Games

Versión 1.0 · 28 de noviembre de 2026 · Responsable: propietario de la cuenta pecomac.com.

## 1. Objetivo y criterio de finalización

Aplicable a la portada y a cualquier aplicación actual o futura bajo games.pecomac.com. Cada aplicación tiene su propio repositorio, Worker y dominio exacto. La portada únicamente enlaza aplicaciones.

Un proyecto está terminado cuando se cumplen las tres condiciones:

1. **Accesible:** el dominio HTTPS devuelve la aplicación correcta, sin error de certificado.
2. **Actualizado:** se ha identificado el commit y la versión de Cloudflare realmente publicados. Un HTTP 200 no demuestra que sea la versión más reciente.
3. **Automático:** el flujo de publicación del commit pasa y el paso de despliegue se ha ejecutado, no omitido. Una prueba funcional confirma el resultado.

Este documento define el procedimiento; no acredita que se hayan configurado las credenciales ni completado las acciones pendientes. No contiene secretos.

Fuente de referencia versionada: https://github.com/seachad/Cocina/blob/main/docs/CLOUDFLARE_GAMES.md. La copia en C:/SEACHAD/games/docs/CLOUDFLARE_GAMES.md es un espejo local: actualizarla al modificar el documento de referencia.

## 2. Inventario inicial comprobado

Comprobación del 28/11/2026: las cinco páginas de entrada respondieron HTTP 200 con el título esperado. No se verificaron en esa comprobación las partidas, invitaciones ni la última versión de producción.

| Aplicación | Carpeta local | Repositorio | Worker | Dominio | Datos |
| --- | --- | --- | --- | --- | --- |
| Portada Games | C:/SEACHAD/games | No conectado en la carpeta inspeccionada | games | games.pecomac.com | Archivos estáticos |
| Socarrat | C:/SEACHAD/Cocina | seachad/Cocina | socarrat | socarrat.games.pecomac.com | Preferencias locales del navegador |
| Tres palabras | C:/SEACHAD/tres-palabras | seachad/tres-palabras | tres-palabras | palabras.games.pecomac.com | Durable Objects: SESIONES / Sesion |
| Amigo invisible | C:/SEACHAD/amigo-invisible | seachad/amigo-invisible, existente en GitHub; revisar enlace local | amigo-invisible | amigo-invisible.games.pecomac.com | Durable Objects: PARTIDAS / Partida |
| Celebrate (Navidad) | C:/SEACHAD/navidad-nochevieja | No conectado en la carpeta inspeccionada | celebrate | celebrate.games.pecomac.com | Durable Objects: CELEBRATIONS / Celebration |

Tres palabras mantiene también palabras.pecomac.com en su configuración: conservarlo mientras siga en uso.

### Pendientes por aplicación

| Aplicación | Acción necesaria |
| --- | --- |
| Games | Localizar si ya existe repositorio antes de crear uno; conectar la carpeta y su historial; configurar credenciales; eliminar el éxito aparente cuando se omite publicar. |
| Socarrat | Configurar los dos secretos de Cloudflare y volver a ejecutar el flujo. GitHub Pages sigue siendo una publicación independiente y no demuestra el despliegue en Cloudflare. |
| Tres palabras | Configurar los secretos; sustituir el salto silencioso del despliegue por una comprobación que falle con una explicación. El último flujo revisado omitió publicar. |
| Amigo invisible | Verificar/conectar el origen local al repositorio existente, configurar secretos y repetir el despliegue. El último fallo revisado fue por falta de token. |
| Celebrate | Localizar o crear repositorio, conectar el código actual, añadir flujo y credenciales; preservar su Worker y los datos existentes. |

En los tres repositorios consultados no había secretos de repositorio de Cloudflare. Los sitios pueden haberse publicado manualmente u otro mecanismo: identificarlo en Cloudflare antes de activar un segundo mecanismo automático.

## 3. Decisiones comunes

- Mecanismo estándar: **GitHub Actions**, desplegando main después de validar. Los pull requests validan sin desplegar.
- Un solo mecanismo automático por aplicación. Si se usa Workers Builds en Cloudflare, registrarlo y desactivar el despliegue equivalente de Actions, conservando sus pruebas. No ejecutar ambos para el mismo Worker.
- Mantener los nombres actuales de Worker, bindings, clases y migraciones de los proyectos con datos. No crear un Worker distinto como sustitución accidental.
- Usar dominios exactos. No modificar el comodín *.pecomac.com ni borrar registros ajenos.
- Mantener package-lock.json y fijar la versión de Wrangler. Instalar en CI con npm ci.
- Los permisos del repositorio y la visibilidad del sitio son independientes. Para un repositorio nuevo, privado por defecto salvo decisión expresa distinta; el acceso del sitio se decide por separado.

## 4. Regularizar los sitios actuales

### A. Identificar qué está desplegado

1. Abrir Cloudflare → Workers & Pages y seleccionar el Worker indicado en el inventario.
2. Registrar cuenta, nombre, versión/despliegue activo, dominios y bindings. Comparar con wrangler.toml.
3. Revisar si tiene una conexión de Builds o si se publica manualmente. Elegir un único mecanismo.
4. En los proyectos con Durable Objects, comprobar que nombres y migraciones locales coinciden con los existentes antes de desplegar.
5. Revisar GitHub y la carpeta local. Si ya hay repositorio, clonar en una carpeta separada si hace falta y comparar los archivos; no reinicializar ni sobrescribir el historial. Si no existe, crear el repositorio y revisar lo que se va a subir antes del primer commit.

### B. Preparar credenciales

1. En Cloudflare, seleccionar la cuenta propietaria de pecomac.com y copiar su **Account ID**; no confundirlo con Zone ID.
2. Crear un API Token para el despliegue, usando como punto de partida la plantilla **Edit Cloudflare Workers**. Limitar los recursos a la cuenta y Workers que corresponda; permitir gestionar las rutas/dominios de la zona pecomac.com cuando el despliegue lo necesite.
3. Preferir un token por proyecto. Un token compartido solo sirve si su ámbito cubre esos Workers y la zona; compartirlo aumenta el alcance de una revocación o filtración. El Account ID puede ser el mismo para todos si están en la misma cuenta.
4. Guardar en cada repositorio, Settings → Secrets and variables → Actions → Repository secrets:

| Nombre exacto | Contenido |
| --- | --- |
| CLOUDFLARE_API_TOKEN | Token de despliegue de esa aplicación |
| CLOUDFLARE_ACCOUNT_ID | Identificador de su cuenta de Cloudflare |

5. No pegar tokens en documentación, chats, scripts, commits ni registros. Comprobar solo su presencia, nunca imprimir el valor.
6. Registrar responsable, alcance y fecha de caducidad sin guardar el secreto en la ficha del proyecto. Rotar sustituyendo el secreto y verificando un despliegue antes de revocar el token anterior.

Los secretos de Cocina no se heredan por los demás repositorios. Los secretos de organización, si se usa una organización, requieren autorizar expresamente los repositorios destinatarios y comprobar su disponibilidad.

### C. Preparar el flujo

Usar como punto de partida docs/plantillas/desplegar-games.yml. La plantilla no se activa mientras permanezca en docs; se adapta y se copia a .github/workflows/desplegar.yml del proyecto.

- Seleccionar Node.js compatible con la versión fijada de Wrangler y la aplicación.
- Instalar dependencias, ejecutar las validaciones y construir los archivos públicos cuando proceda.
- Configurar concurrencia para no publicar dos versiones simultáneamente.
- Comprobar que existen AMBOS secretos antes de publicar. Si falta alguno, el flujo debe fallar expresamente, no quedar verde con el despliegue omitido.
- Ejecutar npm run deploy sin permitir que una herramienta no fijada se descargue inesperadamente.
- No crear nuevos recursos de datos por copiar una plantilla estática sobre un proyecto con backend.

### D. Publicar y comprobar

1. Ejecutar las comprobaciones locales indicadas abajo y revisar git diff.
2. Commit y push a main, o ejecutar Actions → flujo de publicación → Run workflow sobre main.
3. Esperar al resultado y comprobar que el paso Publicar terminó correctamente.
4. Registrar URL del run, commit y versión/despliegue de Cloudflare.
5. Abrir el dominio HTTPS, comprobar un elemento propio de ese commit y hacer la prueba funcional correspondiente.
6. Verificar el enlace desde games.pecomac.com. Publicar la portada solo si se cambió su contenido.

No se considera terminado si solo se han enviado los cambios a GitHub.

## 5. Comprobaciones específicas

| Proyecto | Validación local previa | Prueba funcional tras desplegar |
| --- | --- | --- |
| Games | npm ci; npm run build; revisar enlaces y archivos de public | Abrir todas las tarjetas y comprobar dominio y aplicación correctos, también en móvil. |
| Socarrat | npm ci; npm run check; npm test; npm run build | Buscar carrillada y lubinas; alternar filtros; abrir una receta; ajustar comensales; comprobar especias, PDF y modo cocina. |
| Tres palabras | npm ci; npm test | Crear sesión de prueba, entrar desde otro navegador y comprobar sincronización, rondas y reconexión. |
| Amigo invisible | npm ci; npm test | Crear grupo de prueba, comprobar acceso de participantes, sorteo y que cada persona vea solo lo permitido. |
| Celebrate | npm ci; npm test | Crear celebración de prueba, menú e invitación; revisar permisos de organizador/invitado, persistencia y enlaces a Socarrat. |

Usar datos de prueba identificables, sin alterar partidas ni celebraciones reales. Un HTTP 200 solo verifica disponibilidad. En Celebrate, un enlace personal es una credencial: no copiarlo a logs, capturas públicas ni la ficha de despliegue.

## 6. Incorporar una aplicación nueva

1. Copiar docs/plantillas/ALTA_PROYECTO.md y completar propietario, nombre, carpeta, repositorio, Worker, dominio exacto y tipo de datos.
2. Comprobar en GitHub, Cloudflare y el inventario que nombre, Worker y dominio no estén ya usados. Si existen, tratar el trabajo como actualización.
3. Elegir arquitectura: estática cuando basta el navegador; Worker con backend si necesita API, datos compartidos o sesiones.
4. Crear o conectar repositorio y revisar .gitignore. Excluir node_modules, .wrangler, .dev.vars, .env con secretos y archivos privados. La salida pública contendrá solo los recursos necesarios.
5. Fijar Wrangler en devDependencies y guardar el lockfile. Definir npm run deploy y las comprobaciones aplicables. Si no necesita compilación, documentarlo; no inventar un build vacío para ocultar trabajo pendiente.
6. Preparar wrangler.toml. Para un sitio estático, adaptar este ejemplo:

```toml
name = "nombre-unico"
compatibility_date = "2025-09-01"
workers_dev = true
routes = [{ pattern = "nombre.games.pecomac.com", custom_domain = true }]

[assets]
directory = "./public"
```

La fecha es un ejemplo que se debe elegir y probar para el nuevo proyecto. Si hay backend, añadir su main, binding ASSETS y los recursos/migraciones que realmente utilice; no copiar clases de otro juego. La configuración de Durable Objects requiere un diseño y validación propios.

7. Configurar secretos y flujo siguiendo el apartado 4. Confirmar que pecomac.com está en la cuenta seleccionada y que no hay conflicto en el hostname. El dominio personalizado administra DNS y certificado; no crear registros alternativos por ensayo y error.
8. Validar, publicar y probar el dominio directo antes de añadir la tarjeta a Games.
9. Añadir título, descripción y enlace exacto a la portada; construir y publicar Games.
10. Registrar commit, despliegue, pruebas, almacenamiento, recuperación y responsable. Actualizar este inventario.

## 7. Actualizaciones ordinarias

Revisar cambios → validar → commit/push → despliegue real correcto → comprobar versión y función principal → registrar resultado.

No cambiar nombres de Worker o de clases persistentes como parte de una modificación visual. Si la actualización cambia datos o permisos, incluir pruebas de compatibilidad y autorización. Mantener alineada la copia de respaldo del catálogo de Socarrat utilizada por Celebrate cuando cambie su integración.

## 8. Fallos y recuperación

| Síntoma | Acción |
| --- | --- |
| Flujo verde pero sitio antiguo | Verificar si Publicar fue omitido, rama y commit usados, Worker/dominio de destino y versión activa. |
| Falta CLOUDFLARE_API_TOKEN | Configurar secreto en ESE repositorio; repetir el flujo. No imprimir el token. |
| Error de autorización | Revisar caducidad, cuenta, Worker y permisos de zona; no ampliar permisos globalmente sin identificar el que falta. |
| npm ci falla | Revisar coherencia entre package.json y package-lock.json y versión de Node; corregir y volver a probar. |
| DNS, certificado o dominio en conflicto | Revisar el hostname exacto en Cloudflare. No borrar registros ni tocar comodines para probar. |
| Página carga pero función compartida falla | Revisar backend, bindings, migraciones, errores del Worker y permisos de participante; no dar por válido el despliegue por un 200. |

Ante una regresión, identificar la última versión comprobada en Cloudflare y valorar rollback desde Deployments o `npx wrangler rollback <VERSION_ID>` usando la configuración del proyecto correcto. Después verificar el dominio y corregir/revertir el código en Git para que el siguiente push no republique el fallo.

**Un rollback de código no restaura datos.** Cambios en recursos o en el ciclo de vida de clases Durable Objects pueden impedir volver a una versión anterior. Antes de una migración, documentar compatibilidad y un mecanismo real de respaldo/exportación o recuperación adecuado a la aplicación. No prometer recuperación de datos si no se ha implementado y probado. No borrar clases, namespaces, celebraciones ni sesiones para solucionar un despliegue.

## 9. Registro obligatorio por publicación

- Aplicación, responsable y fecha.
- Repositorio, rama y commit.
- Cuenta y Worker (identificadores, nunca tokens).
- URL del flujo y resultado del paso de publicación.
- Identificador de versión/despliegue de Cloudflare.
- Dominio y versión comprobada.
- Pruebas funcionales realizadas y resultado.
- Migraciones aplicadas, si las hay, y procedimiento de recuperación.
- Pendientes expresos. No marcar «resuelto» un paso no comprobado.

## 10. Referencias oficiales

- [GitHub Actions y autenticación](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
- [Encontrar Account ID](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/)
- [Permisos de Workers y dominios](https://developers.cloudflare.com/workers/authorization/)
- [Dominios personalizados](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [Rollback y limitaciones](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
- [Configuración de Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/)


## Lectura en voz alta: requisito común (13/12/2026)

Toda web actual o nueva que incorpore lectura debe mostrar, junto al control de voz y a sus errores, «¿No se oye? · iPhone y Windows», enlazando una copia local de `ayuda-voz.html` o la ayuda común en https://seachad.github.io/games/ayuda-voz.html. La fuente de esa ayuda está en el repositorio Games; Socarrat mantiene una copia para no depender de otro dominio. Sincronizar ambas copias al cambiar instrucciones.

La ayuda explica cómo descargar voces españolas en iPhone y Windows, volver a abrir el navegador y comprobar volumen y salida de audio. No requiere activar VoiceOver ni el Narrador. Distinguir «preparando», «leyendo» y «sin voz/error»: mostrar «Parar voz» solo mientras se prepara o reproduce, y ofrecer «Volver a probar» y la ayuda cuando falle. No presentar una lectura fallida como si estuviese sonando. Comprobar el caso de dispositivo con voces solo inglesas, recuperación después de instalar una española y enlaces de ayuda en móvil y escritorio.

Inventario de código revisado en esta fecha: Socarrat usa síntesis de voz. Games, Tres palabras, Amigo invisible y Celebrate no incorporan síntesis de voz; la portada Games enlaza la ayuda común para las aplicaciones que la necesiten.

La ayuda común incluye ahora `prueba-voz.js`, `prueba-sonido.wav` y `voz.js`. Mantener esas dependencias al copiarla a una nueva aplicación. La prueba compara audio normal, voz seleccionada y voz española elegida por el sistema; ofrece datos locales copiables sin enviarlos a servicios externos. Diferenciar el navegador habitual del panel integrado de ChatGPT al diagnosticar.
