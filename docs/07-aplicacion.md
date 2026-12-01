# 7 Aplicación e integración

La interfaz funcional ofrece Impacto, Documentos, Aprobaciones y Auditoría. Administración dispone de **Usuarios** para agregar cuentas y **Sincronización** para controlar pendientes y reintentos. La API sirve los archivos estáticos y valida permisos en el servidor. Después de arrancar Compose, la portada está en `http://localhost:58000` y el acceso directo a la aplicación en `http://localhost:58000/app`.

La portada explica el caso de Inventory API con una muestra interactiva de dependencias, responsable y documentación. Los perfiles de demostración aparecen en el desplegable. Las cuentas que crea Administración usan **Usar correo o ID** y su contraseña propia.

## Carga y búsqueda documental

En **Documentos** se pueden subir hasta ocho archivos TXT, Markdown o JSON en UTF-8 por lote, de hasta 10 000 caracteres cada uno. El proyecto y la clasificación se aplican a todo el lote. Cada archivo queda como nota técnica en borrador a nombre de quien lo subió. El alta usa la cola de sincronización y la misma clave de idempotencia para reintentos.

**Nuevo documento** permite redactar una nota con título, resumen y contenido en campos de texto. El buscador combina palabras del título, proyecto, propietario y contenido. Aplica los permisos documentales, busca el texto de las versiones vigentes y permite al propietario y a Administración encontrar el contenido de borradores y versiones en revisión. El panel de Impacto enlaza a la búsqueda por proyecto.

## Identidad visual

El 30 de noviembre de 2026 se agregó el [logotipo de NexusKM](../frontend/assets/nexuskm.png), una N formada por nodos conectados. El acceso, la navegación y las vistas comparten tipografía y paleta. El panel de impacto presenta los recorridos, proyectos afectados, documentos vigentes, criticidad, origen de los datos y estado de sincronización a partir de la respuesta de la API. El usuario puede copiar cada recorrido.

La revisión del diseño se realizó en un proyecto Compose aislado con los tres motores. Se comprobó en navegador el acceso, la consulta con y sin consumidores, la copia del recorrido, el filtro y detalle documental, las vistas de solicitudes y auditoría, y el acceso a sincronización por administración. Se revisaron anchos de 1440, 768 y 390 píxeles. Las capturas de evidencia de las secciones siguientes pertenecen a la interfaz del 21 de noviembre.

## Consulta de impacto

![Consulta integrada real](pruebas/evidencias/01-impacto.jpg)

La selección Inventory API consulta Neo4j y encuentra checkout-service, su componente y CHECKOUT. PostgreSQL aporta responsables y versiones vigentes; MongoDB entrega secciones y contenido. La pantalla informa las fuentes usadas. Después de publicar SOL-001, Carlos puede ver el runbook y el modelo de amenazas de Checkout; un usuario sin permiso recibe solo los documentos autorizados.

## Gestión documental

![Catálogo documental](pruebas/evidencias/02-documentos.jpg)

El propietario crea un documento con contenido acorde al tipo, abre su detalle, edita un borrador, modifica el título o crea una nueva versión. La baja exige confirmación en un diálogo de la propia aplicación y está limitada por las reglas de publicación y revisión. La revisión esperada viaja con la operación para detectar cambios concurrentes.

El ensayo en navegador creó `Runbook de verificación de interfaz`, editó su contenido, lo renombró y dio de baja. La captura [baja verificada](pruebas/evidencias/04-baja-verificada.jpg) muestra el catálogo activo de nuevo con tres documentos. El registro permanece en SQL/Mongo/Neo4j por la política de historial; no es un residuo de prueba fallida.

## Revisión y publicación

![Publicación verificada](pruebas/evidencias/06-publicacion.jpg)

Una solicitud nueva pasa a revisión, registra dos aprobaciones técnicas distintas, la del propietario y seguridad si aplica. Al cumplirlas, queda APROBADA; el propietario publica y la versión pasa a VIGENTE. La solicitud de ejemplo SOL-001 se publicó realmente desde el navegador; la imagen confirma PUBLICADA. El estado APROBADA del seed ya no describe esa instancia después de la demostración.

## Auditoría y adaptación

![Auditoría de acciones reales](pruebas/evidencias/07-auditoria.jpg)

La auditoría actual incluye alta, edición de contenido, cambio de título, baja y publicación con actor y fecha. Se verificaron anchos 1440, 768 y 390 píxeles; la navegación móvil abre sus secciones y las tablas conservan desplazamiento propio. [Vista móvil](pruebas/evidencias/09-movil.jpg).

Las capturas son del servicio ejecutado y no reconstrucciones. La [bitácora de interfaz](pruebas/evidencias/ui-verificacion.json) registra flujos y correcciones: confirmación propia para evitar bloqueo del navegador y protección frente a respuestas asíncronas que intentaban pintar una vista abandonada.

## Flujo completo entre motores

1. Un propietario crea metadatos y contenido; SQL confirma el comando y el evento de sincronización.
2. Mongo recibe el agregado por ID de versión y Neo4j la proyección por ID documental.
3. La interfaz consulta el detalle y refleja el contenido y la revisión.
4. La solicitud y aprobaciones cambian el estado oficial en SQL; Neo4j recibe el snapshot.
5. La publicación verifica contenido Mongo y reglas SQL; la consulta de impacto atraviesa el grafo y devuelve esa versión autorizada.
6. Si falla la proyección, la respuesta indica pendiente; ADMIN o el worker repite la entrega y converge sin duplicados.

La [matriz de pruebas](pruebas/matriz.md) enlaza los casos automatizados. El [guion](demo.md) permite repetir una demostración sin depender de los cambios ya realizados en la instancia actual.
