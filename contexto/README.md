# Contexto de NexusKM

**Índice actualizado el 30 de noviembre de 2026.** Actividad 2026.C3.EVA03.INGENIERIA DE DATOS. Entrega anunciada el 27 de noviembre, 100 puntos. Universidad Politécnica de Chiapas, profesor Horacio Irán Solís Cisneros.

NexusKM integra PostgreSQL, MongoDB y Neo4j mediante FastAPI y una interfaz funcional. El [grafo JSON del proyecto](grafo_proyecto.json) es el punto de entrada al contexto. Los ocho entregables están en [docs](../docs/README.md) y los archivos finales en [entrega](../entrega/README.md).

## Consultar el grafo

Busca un ID como `ejecucion-local`, `informe-final`, `impacto`, `RFI11` o `P36`. Cada nodo incluye un resumen y, cuando corresponde, rutas relativas a la raíz del repositorio. Cada relación contiene `[origen, relación, destino]`. Una búsqueda por ID devuelve tanto el nodo como las conexiones en las que participa. Desde la raíz, por ejemplo:

```powershell
rg -n --fixed-strings '"RFI11"' contexto/grafo_proyecto.json
```

`entrada` reúne los IDs iniciales para arranque, dominio, entrega, rúbrica, resultados y límites. Abre las fuentes enlazadas cuando necesites el contrato exacto, el resultado bruto o el contenido completo. Si cambia un requisito, una operación, una evidencia o un archivo final, actualiza su nodo y las relaciones afectadas. Las rutas y los identificadores deben seguir resolviendo.

| Archivo | Función |
| --- | --- |
| [grafo_proyecto.json](grafo_proyecto.json) | Índice navegable de arquitectura, requisitos, operaciones, pruebas y entregables |
| [tema.md](tema.md) | Dominio, alcance actual y extensiones |
| [requisitos.md](requisitos.md) | Exigencias académicas y fuentes del profesor |
| [arquitectura_propuesta.md](arquitectura_propuesta.md) | Evolución del borrador a la implementación |
| [revision_adversaria.md](revision_adversaria.md) | Hallazgos originales y resolución con evidencia |
| [seguimiento.md](seguimiento.md) | Avance, decisiones y pendientes reales |
| [propuesta_wiki_repos.md](propuesta_wiki_repos.md) | Wiki automática desde GitHub con deepwiki-open (implementada) |
| [grafo_proyecto](grafo_proyecto/README.md) | Grafo jerárquico del proyecto; se actualiza en cada cambio |
| [migracion.json](migracion.json) | Hashes del paquete original, no de la versión modificada |

La guía proporcionada nuevamente el 21 de noviembre se comparó por SHA-256 y es idéntica a [la fuente organizada](fuentes/Guia_Proyecto_Final_Bases_Datos.pdf). Los requisitos proceden de esa guía, el anuncio y las diapositivas del profesor; los textos del paquete previo son antecedentes, no autorizaciones nuevas.

El ZIP original y los informes del 12 de noviembre se conservan para trazabilidad. Las pruebas actuales del 21 de noviembre se encuentran en [docs/pruebas](../docs/pruebas/). El usuario autorizó un repositorio público con la referencia al chat retirada; credenciales y tokens permanecen fuera de Git.

El [cartel aprobado](../entrega/NexusKM_Poster_ETEIA_aprobado.pptx) fue confirmado el 27 de noviembre y el [informe final](../entrega/NexusKM_Informe_Final.pdf) usa la evidencia del 21 de noviembre. El [manual](../docs/08-pruebas-y-manual.md) contiene el arranque local. El [seguimiento](seguimiento.md) conserva la cronología y los pendientes administrativos.
