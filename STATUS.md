# Estado del proyecto

- 2026-12-02 | Día 1, G1 abierto.
- GitHub REST público respondió a dos consultas de rama y una comparación por SHA. Cuota restante en la última respuesta: 56.
- Fuente fija de viabilidad: octocat/Hello-World. E001 documenta el cambio de «World» a «world» en README. SHA, diff y enlace en [la captura](docs/evidencias/github.json).
- Demo controlada local: `npm run demo` crea tres ramas con autores ficticios y casos de solapamiento positivo y negativo. Publicación pendiente de autorización.
- Pruebas: `node --test tests/github.test.mjs`, 3/3 aprobadas (filtrado y límites, cuota, Git reproducible).
- Motor local: JSON en español, validación Zod y pertenencia de IDs, presupuesto de entrada/salida, un reintento de formato y caché por snapshot/modelo/prompt.
- Prueba completa: `node --test`, 7/7 aprobadas. Las respuestas de modelo en estas pruebas son dobles de prueba.
- Cloudflare documenta 10 000 neuronas diarias gratuitas y modo JSON para el modelo candidato. [Cuotas](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Modelos JSON](https://developers.cloudflare.com/workers-ai/features/json-mode/)
- Bloqueo confirmado al ejecutar el CLI: faltan CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN. Sin inferencia real, latencia medida ni comprobación de cuota de la cuenta.
- Para continuar: en una cuenta Workers Free, guardar ambas variables en `.dev.vars` (ignorado por Git), una asignación por línea, y ejecutar `npm run handoff -- --workers-free`. [Credenciales REST](https://developers.cloudflare.com/workers-ai/get-started/rest-api/)
- Cierre de G1 pendiente: revisar en español cada afirmación del JSON real frente a E001 y conservar el resultado con su fecha y latencia.
