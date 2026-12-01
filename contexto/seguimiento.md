# Seguimiento de NexusKM

**Actualización:** 21 de noviembre de 2026. **Entrega anunciada:** 27 de noviembre de 2026.

| Entregable | Estado y evidencia |
| --- | --- |
| 1 Propuesta | Completo: usuarios, problema, alcance y 12 RFI; docs/01-propuesta.md |
| 2 Modelado | Completo: conceptual, SQL, Mongo y grafo; diccionarios y 33 relaciones con min/max |
| 3 Arquitectura | Completo: stack, responsabilidades, consistencia eventual y comparación |
| 4 Bases | Implementadas y ejecutadas: PostgreSQL, MongoDB y Neo4j; reconstrucción verificada |
| 5 Catálogo | Completo: operaciones, validaciones, errores, 5 SQL, 4 Mongo y 9 Cypher |
| 6 Backend | Implementado: API, servicios, repositorios, permisos y OpenAPI |
| 7 Aplicación | Verificada: login, impacto, CRUD documental, publicación, auditoría y móvil |
| 8 Pruebas y manual | 39 pruebas aprobadas, recuperación y concurrencia; manual y evidencias actuales |

[Índice y enlaces de los ocho entregables](../docs/README.md). [Artefactos para entregar](../entrega/). [Guion de demostración](../docs/demo.md).

## Decisiones y procedencia

| Fecha | Hecho o decisión | Procedencia |
| --- | --- | --- |
| 16 nov | Guía, anuncio y clase organizados | Material del profesor |
| 18 nov | Tema NexusKM, migración de 33 archivos y ZIP | Solicitud del usuario; comparación SHA-256 |
| 18 nov | Repositorio público y retirada de referencia al chat | Autorización expresa del usuario |
| 21 nov | Completar entregables y aplicación integrada | Solicitud del usuario |
| 21 nov | PostgreSQL, MongoDB, Neo4j, FastAPI, interfaz local y Compose | Decisión de implementación razonada en docs/03-arquitectura.md |
| 21 nov | Aprobación del propietario por identidad exacta, baja lógica y outbox | Resolución de revisión adversaria y reglas del dominio |
| 21 nov | Nueva copia de guía idéntica por SHA-256 | Archivo aportado por el usuario |
| 26 nov | Póster ETEIA v13 en PPTX y PDF | Plantilla institucional, revisión crítica de v12 y [comprobaciones del cartel](revision_adversaria.md) |
| 26 nov | Copia corregida del póster activo de Google | Versión elegida por el usuario, exportación a PPTX y observaciones de revisión incorporadas |
| 26 nov | Revisión de redacción centrada en los tres modelos de bases de datos | Se recuperó el título del equipo y se ajustó el texto a partir de la observación de Luvia. [Versión editable](../entrega/NexusKM_Poster_ETEIA_enfoque_bases_de_datos.pptx) y [PDF](../entrega/NexusKM_Poster_ETEIA_enfoque_bases_de_datos.pdf). |
| 26 nov | Ajustes puntuales sobre la presentación original | Se conservó la redacción del equipo donde funcionaba y se corrigieron ambigüedades, conteos, rótulos y referencias. [PowerPoint](../entrega/NexusKM_Poster_ETEIA_ajustes_puntuales.pptx) y [PDF](../entrega/NexusKM_Poster_ETEIA_ajustes_puntuales.pdf). |
| 26 nov | Ajuste de legibilidad del póster | Se retiró la nota opcional de correspondencia, se mejoró el contraste de cifras y se acomodaron las cinco referencias con enlaces completos. [PowerPoint](../entrega/NexusKM_Poster_ETEIA_legible.pptx) y [PDF](../entrega/NexusKM_Poster_ETEIA_legible.pdf). |
| 27 nov | Cartel definitivo aprobado e informe final LaTeX | El usuario confirmó el [cartel definitivo](../entrega/NexusKM_Poster_ETEIA_aprobado.pptx). La guía adjunta coincide por SHA-256 con la copia del proyecto. El [informe final](../entrega/NexusKM_Informe_Final.pdf) usa la evidencia del 21 de noviembre y cubre los ocho entregables. |
| 30 nov | Grafo JSON para recuperar contexto | [Índice del proyecto](grafo_proyecto.json) con nodos y relaciones, fuentes y puntos de entrada por tema. |
| 30 nov | Identidad visual NexusKM aplicada a la aplicación | Logotipo propio, paleta pastel y recorrido de impacto rediseñado. La [documentación de la aplicación](../docs/07-aplicacion.md) registra el alcance y la verificación. |
| 30 nov | Portada interactiva y selector de acceso con IDs | La portada explica la consulta de Inventory API. La aplicación queda en `/app`; **Sincronización** permanece reservada a Administración. |
| 30 nov | Alta de usuarios, notas y búsqueda de contenido | Administración crea cuentas con contraseña propia. Documentos admite lotes de texto como borradores y relaciona resultados por palabras y permisos. Se ejecutaron 41 pruebas de integración en volúmenes aislados, incluidas las dos nuevas. |

## Evidencia actual

Entorno Docker Desktop en Windows, puertos de host 55432, 57017, 57687/57474 y app 58000. Base Neo4j aislada `neo4j`; no se modificó la instancia histórica nahl-1. Los comandos están en scripts/ y en el manual; versiones, fechas y resultados en docs/pruebas/evidencias.

La carga inicial es 63 nodos y 87 relaciones, 3 agregados y 3 documentos SQL. Después del ensayo UI hay 65 nodos y 90 relaciones, 4 agregados y 4 documentos SQL, 3 activos. La diferencia corresponde a historial de un borrador dado de baja y SOL-001 publicada, no a duplicación accidental. Las 39 pruebas crean y limpian sus propios IDs.

Se verificaron claves, rollback, validación documental, constraints, consultas positivas y negativas, permisos, concurrencia, idempotencia, aprobación, publicación y recuperación de un fallo inyectado. Un proyecto Compose separado con volúmenes vacíos reconstruyó las bases y conservó conteos y fechas después del reinicio.

## Información administrativa por completar

La hora y el canal exactos de envío y cualquier rúbrica adicional dependen del equipo y del profesor. El repositorio y los archivos están preparados para el envío académico. El alcance de las extensiones se documenta en la propuesta.

## Póster ETEIA del 23 de noviembre

El usuario proporcionó la guía y la plantilla institucionales, los tres nombres del equipo y la afiliación oficial, registrados en la [ficha del tema](tema.md). El [póster PDF](../entrega/NexusKM_poster_ETEIA.pdf) sintetiza las pruebas del 21 de noviembre, presenta la captura de impacto y conserva el formato vertical de 60 × 90 cm. El QR dirige al repositorio público del proyecto.

En la revisión del mismo día, el usuario pidió respetar la composición de la plantilla y ocupar sus espacios con figuras propias. Se recuperaron la tipografía Century Gothic y las dos columnas originales. Las figuras muestran el recorrido de impacto, la integración de las tres bases y el ensayo de recuperación. La gráfica usa la mediana y el p95 de las tres operaciones HTTP registradas en la verificación del 21 de noviembre.
