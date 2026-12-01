<div align="center">

# NexusKM

**Conocimiento técnico conectado con sus responsables y dependencias**

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-7-23734a?style=flat-square&logo=mongodb&logoColor=white)
![Neo4j](https://img.shields.io/badge/Neo4j-5.26-008CC1?style=flat-square&logo=neo4j&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-REST-009688?style=flat-square&logo=fastapi&logoColor=white)
![Pruebas](https://img.shields.io/badge/pruebas-51%20aprobadas-23734a?style=flat-square)
![Entrega](https://img.shields.io/badge/entrega-27%20nov%202026-1d5fbf?style=flat-square)

[Inicio rápido](#inicio-rápido) · [Ocho entregables](docs/README.md) · [Informe y presentación](entrega/) · [Modelos](docs/02-modelado.md) · [Pruebas](docs/08-pruebas-y-manual.md)

</div>

NexusKM es una aplicación de gestión del conocimiento técnico. Conecta APIs, servicios, componentes, proyectos, documentos versionados y responsables. Permite investigar el impacto de un cambio y publicar documentación después de su revisión técnica y de seguridad.

**Nexus** significa vínculo o conexión y **KM** corresponde a *Knowledge Management*, gestión del conocimiento. El caso académico utiliza datos ficticios de Checkout, inventario, pagos y antifraude.

![Aplicación real consultando Inventory API](docs/pruebas/evidencias/01-impacto.jpg)

*Captura del servicio local ejecutado el 21 de noviembre de 2026. Inventory API conduce a checkout-service y CHECKOUT; la respuesta combina Neo4j, PostgreSQL y MongoDB.*

## Instalación en tu organización

Requiere Windows con [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto. [Tailscale](https://tailscale.com/download) es opcional, para que el resto del equipo entre desde su PC.

1. Descarga o clona el repositorio.
2. Doble clic en **`instalar.cmd`**.

El instalador comprueba requisitos, genera `.env` con secretos aleatorios, levanta las tres bases y la app, ofrece activar deepwiki-open con tu clave de OpenAI, asigna una contraseña propia por persona en `credenciales.local.txt` y ofrece compartir por Tailscale (privado o público). Se puede repetir: conserva datos y contraseñas. Sin preguntas: `scripts/install.ps1 -Share Private -SkipWiki`.

## Inicio rápido (desarrollo)

Requiere Docker Desktop con motor Linux y Compose v2. No requiere Python en el host para ejecutar la aplicación.

```powershell
git clone https://github.com/LuisNafate/NexusKM.git
Set-Location NexusKM
powershell -ExecutionPolicy Bypass -File scripts/start.ps1
```

Abre la **[portada de NexusKM](http://localhost:58000)** y pulsa **Abrir NexusKM**, o ve directamente a [la aplicación](http://localhost:58000/app). Elige **PER-002 · Carlos Ruiz · Seguridad** en el desplegable y pega solo el valor de **DEMO_PASSWORD** de tu archivo `.env` local, generado al primer arranque. [Manual y configuración](docs/08-pruebas-y-manual.md) · [Swagger](http://localhost:58000/docs).

```powershell
powershell -ExecutionPolicy Bypass -File scripts/test.ps1
powershell -ExecutionPolicy Bypass -File scripts/stop.ps1
```

El apagado conserva los datos. El script de pruebas pausa la app y la reinicia al terminar; crea y limpia sus propios registros. No lo ejecutes mientras editas documentos. La reconstrucción con volúmenes nuevos y el reinicio sin resembrar están [verificados](docs/pruebas/evidencias/reconstruccion.json).

## Qué organiza y qué permite hacer

| Área | Capacidad funcional |
| --- | --- |
| Impacto | API → dependencia → servicio → componente → repositorio → proyecto, con documentos vigentes autorizados |
| Documentos | Crear, consultar, renombrar, versionar, editar borrador y dar de baja con historial |
| Aprobaciones | Dos técnicos distintos, propietario real y seguridad para contenido restringido |
| Publicación | Verificar contenido sincronizado, retirar versión anterior y publicar en transacción |
| Auditoría | Actor, fecha y entidad por comando; alcance según rol |
| Consistencia | Outbox durable, revisiones, idempotencia y recuperación sin duplicados |
| Wiki de repositorios | Importa la wiki de un repo de GitHub generada por deepwiki-open como borrador; descarga MD o PDF |

### Compartir con tu organización (Tailscale)

NexusKM está pensado para que cada empresa u organización lo monte en privado en su propia máquina. Con [Tailscale](https://tailscale.com) instalado y `tailscale up` hecho:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/share.ps1          # privado: solo dispositivos de tu tailnet
powershell -ExecutionPolicy Bypass -File scripts/share.ps1 -Public  # presentación: URL https://...ts.net pública (Funnel)
powershell -ExecutionPolicy Bypass -File scripts/unshare.ps1        # retirar el acceso
docker compose exec app python -m scripts.passwords                 # una contraseña propia por persona
```

Las bases y deepwiki-open nunca se exponen: solo se publica la app. Entrega cada contraseña en privado; cada persona la cambia en **Cambiar contraseña**.

### Wiki de repositorios (opcional)

El instalador lo configura con tu clave de **Google Gemini** (recomendado: generación y embeddings con una sola clave) u OpenAI. Manual: `GOOGLE_API_KEY` en `.env` y `docker compose --profile wiki up -d --build`. En **Documentos → Wiki desde GitHub**, si la wiki no existe NexusKM pide a deepwiki-open que la genere; vuelve a importar en unos minutos. **Opción local sin costo:** [Ollama](https://ollama.com) con `DEEPWIKI_PROVIDER=ollama` y `DEEPWIKI_EMBEDDER_TYPE=ollama` (requiere buena RAM o GPU). El contenido de IA entra como borrador y sigue la revisión normal. [Propuesta y límites](contexto/propuesta_wiki_repos.md).

## Tres modelos con responsabilidades claras

```mermaid
flowchart TB
    UI[Interfaz web] --> API[FastAPI y servicios]
    API --> SQL[(PostgreSQL)]
    API --> DOC[(MongoDB)]
    API --> GRAPH[(Neo4j)]
    SQL --> OUT[Outbox y reintentos]
    OUT --> DOC
    OUT --> GRAPH
    classDef relational fill:#eff6ff,stroke:#336791,color:#173451
    classDef document fill:#edf7ef,stroke:#23734a,color:#16482f
    classDef graphDatabase fill:#ecfeff,stroke:#008cc1,color:#164e63
    class SQL relational
    class DOC document
    class GRAPH graphDatabase
```

PostgreSQL gobierna catálogos, versiones y aprobaciones; MongoDB conserva contenido anidado por versión; Neo4j conserva dependencias técnicas y proyecciones documentales. El servicio reutiliza IDs y coordina cambios con consistencia eventual explícita. [Comparación tecnológica y fuentes de verdad](docs/03-arquitectura.md).

## Entrega académica

| Entregable | Estado verificable | Recurso |
| --- | --- | --- |
| 1 Propuesta | Problema, usuarios, alcance y 12 RFI | [Propuesta](docs/01-propuesta.md) |
| 2 Modelado | Conceptual, SQL, documental, 23 etiquetas y 33 relaciones | [Modelos y diccionarios](docs/02-modelado.md) |
| 3 Arquitectura | Stack, comparación, autoridad por dato y recuperación | [Arquitectura](docs/03-arquitectura.md) |
| 4 Bases | Tres motores, scripts y carga reproducible | [Implementación](docs/04-implementacion.md) |
| 5 Consultas | 5 SQL, 4 documentales, 9 Cypher y operaciones integradas | [Catálogo](docs/05-operaciones.md) |
| 6 Backend | API, servicios, drivers, autorización y OpenAPI | [API](docs/06-api.md) |
| 7 Aplicación | Interfaz funcional y capturas reales desktop/tablet/móvil | [Aplicación](docs/07-aplicacion.md) |
| 8 Verificación | 51 pruebas aprobadas (1 dic 2026), reconstrucción y manual | [Pruebas y ejecución](docs/08-pruebas-y-manual.md) |

**[Informe PDF](entrega/NexusKM_informe_integrado.pdf)** · **[Informe editable](entrega/NexusKM_informe_integrado.docx)** · **[Presentación](entrega/NexusKM_presentacion_integrada.pptx)** · **[Guion de demostración](docs/demo.md)** · **[Paquete completo](entrega/NexusKM_entrega.zip)**

## Evidencia y límites

La [verificación actual](docs/pruebas/evidencias/verificacion-integrada.json) registra versiones, consultas completas, integridad y tiempos. [JUnit](docs/pruebas/evidencias/pytest.xml): 39 pruebas sin fallos ni omisiones. La carga nueva tiene 63 nodos y 87 relaciones; tras el ensayo UI conserva 65 nodos y 90 relaciones, incluidos un borrador dado de baja y la publicación de SOL-001. [Resultados y método de medición](docs/pruebas/resultados.md).

La aplicación es una demostración académica local. Los conectores Confluence/GitHub, excepciones con calendario laboral, delegación y escalamiento del grafo previo son extensiones modeladas, sin automatización productiva. SSO, alta disponibilidad, administración completa de usuarios y despliegue público del servicio quedan fuera del alcance. Los catálogos técnicos se mantienen mediante scripts.

## Organización

```text
instalar.cmd          instalador de doble clic (ejecuta scripts/install.ps1)
compose.yaml          bases, app y deepwiki-open opcional (perfil wiki)
compose.test.yaml     proyecto aislado nexuskm-test para scripts/test.ps1
backend/              API, dominio, autorización, wiki y repositorios
frontend/             interfaz web y licencia de tipografía
database/             esquemas, contenido y consultas
scripts/              instalación, arranque, Tailscale, contraseñas, pruebas, evidencia y paquete
tests/                pruebas contra los tres motores reales
docs/                 ocho entregables, modelos, manual y capturas
entrega/              informe, presentación y paquete entregados
contexto/             requisitos, decisiones, revisión, propuestas y grafo del proyecto
NexusKM/              antecedentes conservados del paquete original
```

Archivos locales que nunca se versionan: `.env` (secretos), `credenciales.local.txt` (contraseñas iniciales) y `output/` (videos, capturas y QA).

## Referencias y trazabilidad

[Guía oficial](contexto/fuentes/Guia_Proyecto_Final_Bases_Datos.pdf) · [Modelado de grafos](contexto/fuentes/Modelado%20de%20grafos%20para%20BD.pptx) · [Referencias técnicas](docs/referencias.md) · [Revisión adversaria](contexto/revision_adversaria.md) · [Seguimiento](contexto/seguimiento.md).

El inventario [migracion.json](contexto/migracion.json) registra los 33 archivos de origen y sus hashes; el [ZIP original](contexto/fuentes/antecedentes/NexusKM_paquete_final_ejecutado.zip) permite recuperar esa versión. Las correcciones posteriores están en Git. Los documentos y capturas de `NexusKM/` son antecedentes del 12 de noviembre; la entrega integrada vigente está en `docs/` y `entrega/`.

**Universidad Politécnica de Chiapas · Ingeniería de datos · Profesor Horacio Irán Solís Cisneros · Entrega anunciada 27 de noviembre de 2026.**
