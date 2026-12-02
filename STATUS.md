# Estado del proyecto

- 2026-12-02 | Día 1, G1 abierto.
- GitHub REST público respondió a dos consultas de rama y una comparación por SHA. Cuota restante en la última respuesta: 56.
- Fuente fija de viabilidad: octocat/Hello-World. E001 documenta el cambio de «World» a «world» en README. SHA, diff y enlace en [la captura](docs/evidencias/github.json).
- Demo controlada local: `npm run demo` crea tres ramas con autores ficticios y casos de solapamiento positivo y negativo. Publicación pendiente de autorización.
- Pruebas: `node --test tests/github.test.mjs`, 3/3 aprobadas (filtrado y límites, cuota, Git reproducible).
- Pendiente: ejecutar Workers AI en una cuenta Free y verificar referencias y contenido de la salida real.
