# DevRelay AI

[Abrir la demo pública](https://devrelay-ai.jnsoluciones.workers.dev)

Demo sin login para continuar una rama con un resumen en español, consultar los cambios que lo respaldan y transferir la responsabilidad entre perfiles ficticios. El Worker lee exclusivamente [Jhosep20-code/devrelay-demo](https://github.com/Jhosep20-code/devrelay-demo).

## Ejecutar en local

Con Node 24 y Git instalados, ejecuta:

```sh
npm ci
npm run dev
```

Abre la URL local que muestra Wrangler. El comando compila React y Tailwind y aplica la migración al emulador D1. GitHub requiere acceso a Internet. Para una inferencia nueva en desarrollo, configura `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN` de Workers AI en `.dev.vars` con la cuenta Workers Free. En producción el Worker utiliza el binding AI.

## Probar un relevo

1. Abre **batch** con el perfil de Ana. Revisa los commits y la coincidencia de `limits.js` con **retry**. La rama **guide** cambia otro archivo.
2. Selecciona a Luis y genera el relevo. Sigue E001 y E002 hasta los fragmentos y el diff por SHA. Para los dos snapshots multiarchivo verificados se reutiliza la inferencia real fechada y etiquetada como caché.
3. Cambia al perfil de Luis. Solicita una corrección con motivo, vuelve a Ana, añade una nota y reenvía. El historial conserva la versión anterior.
4. Como Luis, acepta. La rama cambia de responsable dentro de tu sesión. Una ventana privada empieza con los responsables iniciales. La aceptación vuelve a leer los SHA en GitHub y bloquea versiones obsoletas.

## Arquitectura y límites

React consume la API Hono del mismo Worker. D1 guarda las sesiones, los responsables, las versiones de relevo, las decisiones, la caché y las cuotas. La aceptación condiciona la transición al destinatario, al estado y al responsable vigente. Un trigger actualiza al responsable en la misma transacción.

El radar intersecta rutas de ramas activas comparadas con su base común. Las rutas coincidentes abren ambas comparaciones. El motor limita cada entrada a seis fragmentos de hasta 1000 caracteres y valida el esquema y las citas. La nota humana viaja con el relevo y queda fuera del prompt y de la caché compartida.

Las sesiones caducan a las 24 horas y admiten 120 mutaciones. El servidor reserva cada llamada de IA, incluidos los reintentos, contra los límites diarios de 6 por sesión y 18 globales. GitHub puede limitar el acceso público. Los permisos de los perfiles solo tienen significado dentro de la simulación.

## Verificación

```sh
npm run typecheck
npm test
npm run build
npm run test:browser
```

Playwright usa Chromium instalado mediante `npx playwright install chromium` o el canal indicado en `PLAYWRIGHT_CHANNEL` (por ejemplo, `msedge`). La prueba inicia un Worker local, recorre el relevo y comprueba una segunda sesión en tamaño móvil. Para regenerar las evidencias multiarchivo con Workers Free, ejecuta `node --env-file=.dev.vars scripts/check-demo.mjs`.

El estado de la entrega figura en [STATUS.md](STATUS.md), junto con los resultados de las pruebas y las evidencias.
