# Publicar proyectos de Games en Cloudflare

## Estructura

Cada aplicación tiene su propio repositorio y Worker, y un dominio concreto bajo `games.pecomac.com`. La portada enlaza a cada dominio. No hay que modificar el comodín `*.pecomac.com`, utilizado por otros servicios. El repositorio es independiente de la visibilidad pública del sitio.

| Aplicación | Dominio | Worker previsto |
| --- | --- | --- |
| Portada | `games.pecomac.com` | `games` |
| Socarrat | `socarrat.games.pecomac.com` | `socarrat` |
| Tres palabras | `palabras.games.pecomac.com` | `tres-palabras` |
| Amigo invisible | `amigo-invisible.games.pecomac.com` | `amigo-invisible` |

La tabla indica la configuración deseada; comprobar en la cuenta qué servicios y dominios están realmente activos. Tres palabras y Amigo invisible necesitan además sus propios Durable Objects; esta guía de archivos estáticos no sustituye sus configuraciones.

## Preparar un proyecto estático

1. Crear el repositorio y elegir su visibilidad. Si debe ser privado, comprobar los permisos de colaboradores e integraciones. No incluir tokens ni datos privados en Git.
2. Preparar un directorio de salida que contenga exclusivamente archivos públicos, incluido `index.html`. En Socarrat `npm run build` copia los siete archivos necesarios a `public/`.
3. Configurar `wrangler.toml` con un nombre de Worker único, `compatibility_date`, `[assets]` y el dominio exacto:

   ```toml
   name = "nombre-del-proyecto"
   compatibility_date = "2025-09-01"
   workers_dev = true
   routes = [{ pattern = "nombre.games.pecomac.com", custom_domain = true }]

   [assets]
   directory = "./public"
   ```

4. Instalar Node.js y las dependencias del proyecto. Ejecutar `npm run check`, `npm test` y `npm run build`. Revisar `public/` para confirmar que no se publican documentación, pruebas, archivos de estado ni secretos.
5. Autenticarse con `npx wrangler login` y seleccionar la cuenta que administra la zona `pecomac.com`. Verificar que el nombre y el dominio no están asignados a otro servicio; no sustituir una ruta o registro existente sin investigarlo. Ejecutar `npm run deploy`.
6. En Cloudflare, comprobar que el Worker está desplegado y el dominio personalizado y su certificado están activos. Abrir la URL HTTPS, recargar y probar las funciones principales y el móvil. La propagación o emisión del certificado pueden tardar.
7. Añadir o revisar el enlace del juego en la portada Games y desplegar también la portada. Comprobar el recorrido completo desde `https://games.pecomac.com`.

## Despliegue automático

Elegir un único mecanismo de despliegue automático para evitar publicaciones duplicadas: integración Git de Cloudflare o GitHub Actions. El flujo incluido en este proyecto usa GitHub Actions tras cada push a `main` y exige configurar los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` en el repositorio. Conceder al token solamente los permisos necesarios de Workers y dominio; no guardarlo en el código. El flujo falla si no puede desplegar, por lo que un resultado correcto implica que se ha ejecutado ese paso; verificar también el dominio en Cloudflare.

Si se elige la integración Git de Cloudflare, desactivar o retirar el flujo de publicación de GitHub Actions para ese repositorio y configurar allí el comando de construcción y directorio de salida. Confirmar que la integración solo tiene acceso a los repositorios necesarios.

## Funcionamiento y comprobaciones

- `workers.dev` puede quedar activo como dirección adicional. Comprobar si se quiere conservar y que muestra la misma versión.
- Las aplicaciones estáticas no necesitan túnel ni GitHub Pages. Si guardan datos en `localStorage`, los datos permanecen en cada navegador y dominio; no hay sincronización en la nube por el mero hecho de desplegar.
- Si hay API, sesiones o datos compartidos, diseñar y probar almacenamiento, privacidad y autenticación por separado. Conservar las configuraciones de Durable Objects de cada aplicación que los use.
- Ante un fallo, revisar primero el resultado de construcción y despliegue, el dominio personalizado, el estado DNS/certificado, conflictos con otros servicios y la consola del navegador. No borrar registros para resolver un conflicto sin identificar su uso.
