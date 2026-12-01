from uuid import uuid4

from backend.repositories.relational import connection


def test_admin_creates_user_with_independent_login(client, headers):
    address = f"qa-{uuid4().hex}@nexuskm.test"
    password = uuid4().hex
    payload = {
        "name": "Cuenta de verificación",
        "email": address,
        "department_id": "DEP-001",
        "role": "TECNICO",
        "password": password,
    }
    path = "/api/admin/users"
    assert client.get(path, headers=headers["PER-003"]).status_code == 403
    assert client.post(path, headers=headers["PER-003"], json=payload).status_code == 403
    invalid = client.post(path, headers=headers["PER-004"], json={**payload, "password": "shortpw"})
    assert invalid.status_code == 422 and "shortpw" not in invalid.text
    result = client.post(path, headers=headers["PER-004"], json=payload)
    assert result.status_code == 201
    person_id = result.json()["person_id"]
    try:
        assert "password" not in result.text
        duplicate = client.post(path, headers=headers["PER-004"], json={**payload, "email": address.upper()})
        assert duplicate.status_code == 409
        listing = client.get(path, headers=headers["PER-004"]).json()
        assert any(user["person_id"] == person_id for user in listing["people"])
        assert "password_hash" not in str(listing)
        login = client.post("/api/auth/login", json={"person_id": address.upper(), "password": password})
        assert login.status_code == 200
        assert login.json()["person"]["person_id"] == person_id
    finally:
        with connection() as conn:
            conn.execute("DELETE FROM audit_events WHERE entity_id=%s", (person_id,))
            conn.execute("DELETE FROM people WHERE person_id=%s", (person_id,))


def test_batch_import_replays_and_searches_authorized_content(client, headers, created_documents, request):
    suffix = uuid4().hex[:8]
    token = f"conciliación{suffix}"
    upload = {
        "project_id": "PRY-001",
        "classification": "RESTRINGIDO",
        "files": [
            {"name": f"Notas de prueba {suffix}.md", "text": f"## Investigación\nTexto para {token}."},
            {"name": f"Configuración de prueba {suffix}.json", "text": '{"flag": "diagnostico"}'},
        ],
    }
    path = "/api/documents/import"
    authorization = {**headers["PER-003"], "Idempotency-Key": str(uuid4())}

    def remove_operation():
        with connection() as conn:
            conn.execute("DELETE FROM operations WHERE operation_id=%s", (authorization["Idempotency-Key"],))

    request.addfinalizer(remove_operation)
    invalid = client.post(path, headers=authorization, json={**upload, "files": [*upload["files"], {"name": "archivo.pdf", "text": "inválido"}]})
    assert invalid.status_code == 422
    result = client.post(path, headers=authorization, json=upload)
    assert result.status_code in (201, 202), result.text
    records = result.json()["documents"]
    ids = [row["document_id"] for row in records]
    created_documents.extend(ids)
    assert len(ids) == len(set(ids)) == 2
    repeat = client.post(path, headers=authorization, json=upload)
    assert repeat.json()["replayed"]
    assert [row["document_id"] for row in repeat.json()["documents"]] == ids
    if repeat.json()["synchronization"]["pending"]:
        retry = client.post("/api/synchronization/retry", headers=headers["PER-004"])
        assert retry.status_code == 200
    query = {"q": f"checkout conciliacion{suffix}"}
    matches = client.get("/api/documents", headers=headers["PER-003"], params=query).json()
    assert [row["document_id"] for row in matches] == [ids[0]]
    assert matches[0]["match"]["state"] == "BORRADOR"
    assert token in matches[0]["match"]["excerpt"]
    for person in ("PER-001", "PER-006"):
        assert client.get("/api/documents", headers=headers[person], params=query).json() == []
