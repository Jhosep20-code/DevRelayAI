# Estado del proyecto

- 2026-12-03 · G1 aprobado; G2 en validación.
- GitHub /user confirmó Jhosep20-code. Se publicó únicamente [devrelay-demo](https://github.com/Jhosep20-code/devrelay-demo) desde un repo Git independiente. Cuatro refs verificadas por ls-remote, seis commits y tres autores sintéticos.
- batch y retry añaden un archivo de configuración y modifican limits.js; guide toca únicamente README.md. Los SHA de los dos casos del protocolo original siguen en el historial.
- Workers Free, modelo Llama 3.3 70B: [batch](docs/evidencias/demo-batch.json) en 5541 ms y [retry](docs/evidencias/demo-retry.json) en 5763 ms, un intento cada uno con g2.2.
- Revisión: cuatro hechos respaldados por cuatro citas en los dos snapshots. Una versión previa omitía comillas JSON; ahora se proporcionan campos estructurados y se rechazan literales de objeto ausentes del diff.
- Entrevistas a cargo del usuario por WhatsApp; respuestas pendientes.
- MVP local: React y Hono sobre Worker, migración D1 aplicada, sesiones privadas, perfiles ficticios, historial con corrección y reenvío, aceptación condicional y radar por rutas.
- Pruebas: typecheck y build aprobados, 11/11 pruebas Node (incluido D1), 2/2 pruebas Playwright en Edge. Wrangler deploy --dry-run empaquetó assets, DB y AI. Auditoría npm final sin avisos.
- Navegador: batch desde caché real; corrección → reenvío → aceptación; persistencia tras recarga y aislamiento en una segunda sesión móvil. guide generado en vivo desde la interfaz en 3006 ms, E001 coincide con el texto añadido al README.
- Bloqueo G2 público: autorización para D1/despliegue aún pendiente. La cuenta de .dev.vars rechaza listar D1 (HTTP 401 por REST, código 10000 con Wrangler). Hace falta autenticar Wrangler en esa cuenta con permisos D1 y Workers Scripts.
- Arranque local: `npm ci` y `npm run dev`. La base en wrangler.jsonc tiene un identificador local; sustituirlo por el ID real únicamente al provisionar D1. URL pública y prueba de humo remota pendientes.
