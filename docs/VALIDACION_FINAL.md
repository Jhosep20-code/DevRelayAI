# Validación final · DevRelay AI

**Fecha:** 5 de diciembre de 2026 · **Producción:** Worker `devrelay-ai`, versión `bf9a3dbb-50cb-4eef-84b4-8a108c31bbbb` (desplegada el 5 de diciembre a las 11:38 UTC), base `devrelay-ai-db` con las migraciones 0001 y 0002 aplicadas.
**Código:** [Jhosep20-code/DevRelayAI](https://github.com/Jhosep20-code/DevRelayAI), rama `main`, sincronizada con `origin/main`. Desde el commit desplegado (`0cdf1cc`) solo ha cambiado la documentación, sin cambios en `src`, `public`, migraciones, dependencias ni configuración. Los hashes de JS y CSS del build local coinciden con los servidos.

Esta validación no consumió IA y no redesplegó nada. No hubo pruebas de carga.

## Comandos y resultados

| Comando | Resultado |
| --- | --- |
| `npx wrangler deployments list` | Versión activa al 100 %: `bf9a3dbb` |
| `npm run typecheck` | 0 errores |
| `npm test` | 23/23 aprobadas |
| `npm run build` | Aprobado: JS de 250 kB (77,9 kB gzip), CSS de 24 kB |
| `OFFLINE_SMOKE=1 PLAYWRIGHT_CHANNEL=msedge npx playwright test` | 2 aprobadas, 1 omitida (IA en vivo, opcional) |
| `npm audit --omit=dev` | 0 vulnerabilidades en dependencias de producción |
| `npm audit` | 0 vulnerabilidades, desarrollo incluido |
| GitHub Actions | La [última ejecución](https://github.com/Jhosep20-code/DevRelayAI/actions/workflows/ci.yml) previa a este documento (`2337597`) se aprobó. La CI de este commit se registra en `STATUS.md` |

## Producción (https://devrelay-ai.jnsoluciones.workers.dev)

| Comprobación | Resultado |
| --- | --- |
| Acceso sin autenticación | La app, `GET /api/demo`, el repositorio y el repo demo responden 200 |
| Playwright en Edge contra producción (`SMOKE_BASE_URL`) | Aprobado. Recorre vista general, radar con ambos diffs y la señal de la línea 1 compartida, rama `batch` con su diff, visor del commit `1a39c34` con su navegación y relevo desde caché verificada (sin IA). Sigue con cita E002 hasta su evidencia, corrección, reenvío, aceptación, persistencia tras recargar e historial. Una segunda sesión móvil de 390 px parte de los responsables iniciales y no tiene desbordamiento horizontal. Incluye además la recuperación ante una respuesta no JSON |
| Cabeceras del documento | CSP `default-src 'self'` con `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` |
| Cabeceras de la API | CSP `default-src 'none'`, `nosniff`, `private, no-store`. Cookie `HttpOnly; Secure; SameSite=Lax` |
| Control de acceso | Commit sin sesión: 401. Mutación sin origen: 403 |
| Assets | `index.html`, JS y CSS idénticos byte a byte al build |
| Evidencias frente a GitHub | En `batch` (`d010b43`), `retry` (`62fca4c`) y `guide` (`09bb4c2`), cada fragmento coincide con el parche de la API de comparación de GitHub para el mismo par de SHA. Los HEAD coinciden con GitHub y la vista no procede de la copia de respaldo |
| Visor de commits | El diff de `09bb4c2` servido por la app es idéntico al de GitHub. Autor: «Eva (demo)» |

## Repositorio

- El único correo en autores y committers es la dirección `noreply` de GitHub. No aparece el correo personal en el historial.
- No hay patrones de token ni claves privadas en todo el historial. No hay `.dev.vars`, `.env`, respaldos ni `.local/` versionados.
- La única dirección de correo en los archivos es la de contacto público del reto, en `docs/PLAN_MAESTRO.md`.
- Los enlaces relativos de README, STATUS y docs no están rotos, y los enlaces públicos responden 200.

## Correcciones en este cierre

- `README.md` citaba la versión `6b59de05`; ahora cita `bf9a3dbb`. `docs/REVISION_FINAL.md` conserva `6b59de05` y `060c2eb7` como historial y aclara que `bf9a3dbb` las sustituyó.

## Limitaciones conocidas

- La validación de la IA es sintáctica: citas, cifras, rutas y literales. No comprueba el significado; un relevo real de `guide` describió como añadida una línea de contexto. El receptor debe revisar cada fragmento.
- La transferencia es interna a la sesión de DevRelay. No cambia permisos ni ramas en GitHub, y los perfiles son ficticios, sin autenticación.
- Solo se lee un repositorio demo fijo. Los diffs se recortan (1000 caracteres por evidencia, 6000 por archivo de commit) con aviso.
- Las cuotas se aplican por cliente (8 sesiones nuevas por hora, 6 llamadas de IA al día) y globalmente (18 llamadas de IA al día). Varias personas en una misma red comparten límites.
- Las inferencias de `batch` y `retry` son resultados reales de G2 reutilizados. La generación en vivo se verificó el 4 de diciembre con `guide`, en 5047 ms.
- Sin un `GITHUB_READ_TOKEN`, GitHub admite 60 consultas por hora. Si se superan, la app muestra la última copia completa guardada, con su fecha.

## Pendiente

- Video de presentación (≤20 min, rostro visible).
- Validación con participantes: sin respuestas ni mediciones. No se presentan resultados de entrevistas ni métricas de productividad.
- Envío de la entrega dentro del plazo comunicado.
