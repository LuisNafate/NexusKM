import time
from collections import defaultdict
from uuid import UUID

import psycopg
from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse, Response

from backend.auth import check_password, current_person, hash_password, issue_token
from backend.errors import DomainError
from backend.models import (
    ApprovalInput, ContentUpdate, DocumentImport, DocumentInput, Login, PasswordChange, RenameDocument,
    RequestInput, UserInput, VersionInput, WikiImport,
)
from backend.repositories.relational import audit, connection
from backend.service import new_id
from backend.synchronization import pending_count, process_pending
from backend.wiki import fetch_wiki, parse_repo_url, to_markdown, wiki_document

router = APIRouter(prefix="/api")

LOGIN_WINDOW = 900
LOGIN_MAX_FAILURES = 5
# shortcut: contador en memoria de un solo proceso; con varias réplicas, moverlo a PostgreSQL o Redis
login_failures = defaultdict(list)


def service(request: Request):
    return request.app.state.service


def administrator(person=Depends(current_person)):
    if person["role"] != "ADMIN":
        raise DomainError(403, "Esta operación corresponde a administración.")
    return person


def command_response(result, created=False):
    status = 202 if result["synchronization"]["pending"] else (201 if created else 200)
    return JSONResponse(jsonable_encoder(result), status_code=status)


@router.get("/health", tags=["Estado"])
def health(request: Request):
    states = {}
    try:
        with connection() as conn:
            conn.execute("SELECT 1")
        pending = pending_count()
        states["postgresql"] = True
    except psycopg.Error:
        pending = None
        states["postgresql"] = False
    for name, repository in [
        ("mongodb", request.app.state.service.documents),
        ("neo4j", request.app.state.service.graph),
    ]:
        try:
            states[name] = repository.ping()
        except Exception:
            states[name] = False
    healthy = all(states.values())
    return JSONResponse({"healthy": healthy, "databases": states, "pending_sync": pending}, status_code=200 if healthy else 503)


@router.post("/auth/login", tags=["Autenticación"])
def login(data: Login, request: Request):
    key = (data.person_id.lower(), request.client.host if request.client else "")
    now = time.time()
    if len(login_failures) > 10_000:  # poda claves vencidas sin reiniciar contadores activos
        for stale in [k for k, v in login_failures.items() if not v or now - v[-1] >= LOGIN_WINDOW]:
            del login_failures[stale]
    login_failures[key] = [moment for moment in login_failures[key] if now - moment < LOGIN_WINDOW]
    if len(login_failures[key]) >= LOGIN_MAX_FAILURES:
        raise DomainError(429, "Demasiados intentos fallidos. Espera 15 minutos.")
    with connection() as conn:
        person = conn.execute(
            "SELECT * FROM people WHERE (person_id=%s OR email=%s) AND active",
            (data.person_id, data.person_id.lower()),
        ).fetchone()
    if not person or not check_password(data.password, person["password_hash"]):
        login_failures[key].append(now)
        raise DomainError(401, "Usuario o contraseña incorrectos.")
    login_failures.pop(key, None)
    return {
        "access_token": issue_token(person["person_id"]),
        "token_type": "bearer",
        "expires_in": 3600,
        "person": {key: person[key] for key in ("person_id", "name", "role", "department_id")},
    }


@router.post("/auth/password", tags=["Autenticación"])
def change_password(data: PasswordChange, person=Depends(current_person)):
    with connection() as conn:
        saved = conn.execute(
            "SELECT password_hash FROM people WHERE person_id=%s FOR UPDATE", (person["person_id"],)
        ).fetchone()
        if not check_password(data.current_password, saved["password_hash"]):
            raise DomainError(403, "La contraseña actual no es correcta.")
        if data.new_password == data.current_password:
            raise DomainError(422, "La nueva contraseña debe ser distinta de la actual.")
        conn.execute(
            "UPDATE people SET password_hash=%s WHERE person_id=%s",
            (hash_password(data.new_password), person["person_id"]),
        )
        audit(conn, person["person_id"], "CONTRASENA_CAMBIADA", person["person_id"])
    return {"changed": True}


@router.get("/me", tags=["Autenticación"])
def me(person=Depends(current_person)):
    return person


@router.get("/catalog", tags=["Catálogo"])
def catalog(nexus=Depends(service), person=Depends(current_person)):
    with connection() as conn:
        projects = conn.execute("SELECT * FROM projects WHERE active ORDER BY code").fetchall()
        people = conn.execute("SELECT person_id,name,role FROM people WHERE active ORDER BY name").fetchall()
    apis = nexus.graph.query("MATCH (a:API) RETURN a.apiId AS api_id,a.nombre AS name ORDER BY name")
    return {"projects": projects, "people": people, "apis": apis}


@router.get("/documents", tags=["Documentos"])
def documents(q: str = Query(default="", max_length=160),
              nexus=Depends(service), person=Depends(current_person)):
    return nexus.search_documents(person, q) if q.strip() else nexus.list_documents(person)


@router.get("/documents/{document_id}", tags=["Documentos"])
def document_detail(document_id: str, nexus=Depends(service), person=Depends(current_person)):
    return nexus.document_detail(person, document_id)


@router.post("/documents", tags=["Documentos"])
def create_document(data: DocumentInput, idempotency_key: UUID = Header(),
                    nexus=Depends(service), person=Depends(current_person)):
    return command_response(
        nexus.create_document(person, idempotency_key, data.model_dump(mode="json", exclude_none=True)), True,
    )


@router.post("/documents/import", tags=["Documentos"])
def upload_documents(data: DocumentImport, idempotency_key: UUID = Header(),
                     nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.import_documents(
        person, idempotency_key, data.model_dump(mode="json"),
    ), True)


@router.patch("/documents/{document_id}", tags=["Documentos"])
def rename_document(document_id: str, data: RenameDocument, idempotency_key: UUID = Header(),
                    nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.rename_document(
        person, idempotency_key, document_id, data.model_dump(mode="json"),
    ))


@router.delete("/documents/{document_id}", tags=["Documentos"])
def delete_document(document_id: str, expected_revision: int = Query(ge=1),
                    idempotency_key: UUID = Header(), nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.delete_document(person, idempotency_key, document_id, expected_revision))


@router.post("/documents/{document_id}/versions", tags=["Versiones"])
def create_version(document_id: str, data: VersionInput, idempotency_key: UUID = Header(),
                   nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.create_version(
        person, idempotency_key, document_id, data.model_dump(mode="json", exclude_none=True),
    ), True)


@router.put("/versions/{version_id}/content", tags=["Versiones"])
def edit_content(version_id: str, data: ContentUpdate, idempotency_key: UUID = Header(),
                 nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.edit_content(
        person, idempotency_key, version_id, data.model_dump(mode="json", exclude_none=True),
    ))


@router.get("/requests", tags=["Aprobaciones"])
def requests(nexus=Depends(service), person=Depends(current_person)):
    return nexus.list_requests(person)


@router.post("/requests", tags=["Aprobaciones"])
def create_request(data: RequestInput, idempotency_key: UUID = Header(),
                   nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.create_request(person, idempotency_key, data.model_dump()), True)


@router.post("/requests/{request_id}/approvals", tags=["Aprobaciones"])
def approve(request_id: str, data: ApprovalInput, idempotency_key: UUID = Header(),
            nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.approve(person, idempotency_key, request_id, data.model_dump()))


@router.post("/requests/{request_id}/publish", tags=["Aprobaciones"])
def publish(request_id: str, idempotency_key: UUID = Header(),
            nexus=Depends(service), person=Depends(current_person)):
    return command_response(nexus.publish(person, idempotency_key, request_id))


@router.get("/impact/{api_id}", tags=["Impacto"])
def impact(api_id: str, nexus=Depends(service), person=Depends(current_person)):
    return nexus.impact(person, api_id)


@router.get("/audit", tags=["Auditoría"])
def audit_events(person=Depends(current_person)):
    with connection() as conn:
        return conn.execute(
            """SELECT e.*,p.name AS actor FROM audit_events e LEFT JOIN people p ON p.person_id=e.actor_id
               WHERE (%s OR e.actor_id=%s) ORDER BY e.event_id DESC LIMIT 100""",
            (person["role"] in ("ADMIN", "SEGURIDAD"), person["person_id"]),
        ).fetchall()


@router.get("/admin/users", tags=["Administración"])
def users(_admin=Depends(administrator)):
    with connection() as conn:
        people = conn.execute(
            """SELECT p.person_id,p.name,p.email,p.role,p.active,d.name AS department
               FROM people p JOIN departments d USING(department_id) ORDER BY p.name"""
        ).fetchall()
        departments = conn.execute("SELECT department_id,name FROM departments ORDER BY name").fetchall()
    return {"people": people, "departments": departments}


@router.post("/admin/users", status_code=201, tags=["Administración"])
def create_user(data: UserInput, admin=Depends(administrator)):
    password_hash = hash_password(data.password.get_secret_value())
    with connection() as conn:
        if not conn.execute("SELECT 1 FROM departments WHERE department_id=%s", (data.department_id,)).fetchone():
            raise DomainError(404, "Departamento inexistente.")
        person = conn.execute(
            """INSERT INTO people(person_id,name,email,department_id,role,password_hash)
               VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT (email) DO NOTHING
               RETURNING person_id,name,email,department_id,role,active""",
            (new_id("PER"), data.name, data.email.lower(), data.department_id, data.role, password_hash),
        ).fetchone()
        if not person:
            raise DomainError(409, "Ya existe una cuenta con ese correo.")
        audit(conn, admin["person_id"], "USUARIO_CREADO", person["person_id"], {"role": person["role"]})
    return person


@router.get("/synchronization", tags=["Sincronización"])
def synchronization(person=Depends(current_person)):
    if person["role"] != "ADMIN":
        raise DomainError(403, "Esta vista corresponde a administración.")
    with connection() as conn:
        return conn.execute(
            """SELECT event_id,document_id,action,state,attempts,last_error,created_at,completed_at
               FROM outbox ORDER BY event_id DESC LIMIT 100"""
        ).fetchall()


@router.post("/synchronization/retry", tags=["Sincronización"])
def retry(nexus=Depends(service), person=Depends(current_person)):
    if person["role"] != "ADMIN":
        raise DomainError(403, "El reintento corresponde a administración.")
    return process_pending(nexus.documents, nexus.graph, limit=100)


@router.get("/versions/{version_id}/export", tags=["Versiones"])
def export_version(version_id: str, nexus=Depends(service), person=Depends(current_person)):
    with connection() as conn:
        row = conn.execute("SELECT document_id FROM versions WHERE version_id=%s", (version_id,)).fetchone()
    if not row:
        raise DomainError(404, "Versión inexistente.")
    detail = nexus.document_detail(person, row["document_id"])
    version = next(item for item in detail["versions"] if item["version_id"] == version_id)
    if not version["content_ready"]:
        raise DomainError(409, "El contenido aún está pendiente de sincronización.")
    return Response(
        to_markdown(detail["document"], version, version["content"]),
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{version_id}.md"'},
    )


@router.post("/wiki/import", tags=["Wiki"])
def import_wiki(data: WikiImport, idempotency_key: UUID = Header(),
                nexus=Depends(service), person=Depends(current_person)):
    owner, repo = parse_repo_url(data.repo_url)
    body = wiki_document(fetch_wiki(owner, repo, data.language), data.repo_url, owner, repo,
                         person["person_id"], data.project_id)
    if data.document_id:
        with connection() as conn:
            major = conn.execute(
                """SELECT coalesce(max(split_part(number,'.',1)::int),0)+1 AS major
                   FROM versions WHERE document_id=%s""",
                (data.document_id,),
            ).fetchone()["major"]
        version = VersionInput(number=f"{major}.0", expires_at=body["expires_at"], content=body["content"])
        return command_response(nexus.create_version(
            person, idempotency_key, data.document_id, version.model_dump(mode="json", exclude_none=True),
        ), True)
    return command_response(nexus.create_document(
        person, idempotency_key, DocumentInput(**body).model_dump(mode="json", exclude_none=True),
    ), True)
