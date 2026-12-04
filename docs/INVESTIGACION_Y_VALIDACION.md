# Investigación y validación del relevo de rama

## Comparación documental · 2 de diciembre de 2026

Se revisó documentación oficial de cinco productos. Para el relevo se buscó aceptación por un nuevo responsable de rama. Para el radar se buscó coincidencia de rutas modificadas entre ramas activas. «Sin verificar» indica que la fuente citada deja abierta esa pregunta. La comparación cubre documentación, sin pruebas de uso de los productos.

| Producto | Resumen de cambios | Evidencia que puede consultar el receptor | Responsabilidad | Radar entre ramas | Fuente |
| --- | --- | --- | --- | --- | --- |
| GitHub Copilot | Resume un PR y explica cambios seleccionados. | El receptor puede preguntar desde archivos o líneas del diff del PR. | Aceptación de rama sin verificar. | Sin verificar. | [Explorar pull requests](https://docs.github.com/en/copilot/tutorials/explore-pull-requests) |
| Atlassian Rovo | Responde preguntas sobre fuentes de trabajo. Resumen específico de un diff sin verificar. | La búsqueda devuelve las fuentes utilizadas. | Puede cambiar el asignado de un elemento Jira. Aceptación de rama sin verificar. | Sin verificar. | [Acciones de Rovo](https://support.atlassian.com/rovo/docs/chat-actions/) |
| Swarmia | El registro de trabajo reúne contexto del PR, su autor y sus revisores. Resumen textual del cambio sin verificar. | URL compartible del PR seleccionado y vinculación con incidencias. | Permite identificar participantes. Aceptación de rama sin verificar. | Sin verificar. | [Contexto de PR, 25 de enero de 2022](https://www.swarmia.com/changelog/2022-01-25-more-context-on-prs-insights-and-work-log/) |
| LinearB | Automatiza la descripción de PR. | El PR contiene la descripción. Citas por afirmación sin verificar. | Orienta la selección de revisores mediante expertos por área de código. Aceptación de rama sin verificar. | Sin verificar. | [Funciones de LinearB](https://linearb.io/pricing) |
| Loom | Produce resúmenes y capítulos de una grabación. | El receptor dispone del video y su transcripción. Vinculación con un SHA sin verificar. | Aceptación de rama sin verificar. | Sin verificar. | [Condiciones para resúmenes y capítulos](https://support.atlassian.com/loom/docs/make-videos-eligible-for-ai-editing-features/) |

En G1, DevRelay produjo un hecho contrastable con un diff fijado por SHA. Queda por medir si un receptor identifica el cambio, sus límites y su fuente más rápidamente con el relevo. La aceptación y el radar públicos corresponden a G2.

## Entrevistas breves

Muestra prevista de tres a cinco desarrolladores. El responsable del proyecto gestiona las entrevistas por WhatsApp. Al 4 de diciembre no hay respuestas ni mediciones comunicadas en este repositorio. Guía para el primer contacto:

> Estoy probando una herramienta para retomar una rama que dejó otra persona. ¿Podrías contarme un caso reciente sin incluir nombres ni información privada? Si autorizas resumir tu respuesta de forma anónima para la demo, indícalo al final.
>
> 1. Al retomar una rama ajena por última vez, ¿en qué momento te faltó contexto y cómo lo recuperaste?
> 2. Cuando entregas tu propia rama, ¿qué compartes y cómo sabes que la otra persona asumió el trabajo?
> 3. ¿Qué evidencia consultarías antes de confiar en una afirmación sobre lo que cambió o quedó pendiente?

## Prueba de comprensión

Los dos casos publicados parten de `c025574531afb093c322701fe7fa4998ed4fa1ec`. Cada rama modifica dos archivos. La clave de corrección procede de las comparaciones de GitHub conservadas en las [evidencias de batch](evidencias/demo-batch.json) y [retry](evidencias/demo-retry.json).

| Caso | HEAD | Respuesta esperada | Evidencia sobre pendientes |
| --- | --- | --- | --- |
| batch | `d010b43a1cce41c2b17c293d6e2710599ea659aa` | En limits.js, limit pasa de 3 a 5. Se añade batch.json con size igual a 5. | El diff deja los pendientes indeterminados. |
| retry | `62fca4cb306586365dac07811bc61f18565e804e` | En limits.js, limit pasa de 3 a 2. Se añade retry.json con limit igual a 2. | El diff deja los pendientes indeterminados. |

Cada participante resolverá un caso con GitHub y otro con GitHub y el relevo. Alternar el caso y el orden entre participantes para reducir el efecto de aprendizaje.

1. Identificar el archivo y describir con precisión el cambio.
2. Distinguir qué sigue pendiente de lo que la evidencia permite afirmar sobre ello.
3. Localizar el fragmento que respalda el cambio.

Antes de empezar, cotejar la respuesta esperada de cada caso con el diff. Registrar segundos por caso y un punto por respuesta correcta. En la segunda pregunta se acepta «desconocido» cuando el snapshot carece de evidencia sobre pendientes. Conservar únicamente respuestas anonimizadas con consentimiento, informar el tamaño de la muestra y presentar los resultados individuales. Medición pendiente.
