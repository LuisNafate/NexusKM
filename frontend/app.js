const state = {
  token: sessionStorage.getItem("nexuskm-token"),
  person: null,
  catalog: null,
  view: "impact",
  apiId: "API-002",
  documentQuery: "",
  departments: [],
  detail: null,
  pendingCommand: null,
};
const viewNames = {
  impact: ["Impacto técnico", "Identifica los proyectos y el conocimiento afectados por una API."],
  documents: ["Documentos", "Contenido versionado y responsables del equipo."],
  requests: ["Solicitudes", "Revisión técnica, del propietario y de seguridad."],
  audit: ["Auditoría", "Acciones registradas y responsables de cada cambio."],
  users: ["Usuarios", "Crea cuentas del equipo y consulta sus roles."],
  synchronization: ["Sincronización", "Operaciones pendientes entre las bases y recuperación de fallos."],
};
const roleNames = {
  LIDER: "Líder de proyecto", TECNICO: "Revisión técnica", SEGURIDAD: "Seguridad",
  PROPIETARIO: "Propietaria documental", ADMIN: "Administración",
};
const $ = (selector) => document.querySelector(selector);
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[character]));
}
const e = escapeHtml;
function date(value) {
  return value ? new Date(value).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" }) : "—";
}
function tag(value) {
  const appearance = ["PUBLICADA", "VIGENTE", "COMPLETA"].includes(value) ? "positive" : "warning";
  return `<span class="tag ${appearance}">${e(value.replaceAll("_", " "))}</span>`;
}
async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (state.token) headers.Authorization = "Bearer " + state.token;
  const response = await fetch("/api" + path, { ...options, headers });
  const body = await response.json();
  if (!response.ok) {
    const detail = Array.isArray(body.detail) ? body.detail.map((item) => item.msg).join(". ") : body.detail;
    if (response.status === 401 && state.person) logout();
    throw new Error(detail || "La operación no pudo completarse.");
  }
  return body;
}
function notice(message, retry = false) {
  const element = $("#message");
  element.hidden = false;
  element.innerHTML = `<span>${e(message)}</span>${retry ? '<button id="retry-command">Reintentar operación</button>' : ""}`;
}
async function command(path, body, method = "POST") {
  const fingerprint = JSON.stringify({ path, body, method });
  if (!state.pendingCommand || state.pendingCommand.fingerprint !== fingerprint) {
    state.pendingCommand = { path, body, method, key: crypto.randomUUID(), fingerprint };
  }
  const operation = state.pendingCommand;
  const result = await api(operation.path, {
    method: operation.method,
    headers: { "Idempotency-Key": operation.key },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  state.pendingCommand = null;
  notice(
    result.synchronization.pending
      ? "Cambio registrado. La sincronización está pendiente y se reintentará automáticamente."
      : "Cambio guardado y sincronizado.",
  );
  return result;
}
async function guarded(task, errorSelector = "#message") {
  try {
    return await task();
  } catch (error) {
    if (errorSelector === "#message") notice(error.message, Boolean(state.pendingCommand));
    else $(errorSelector).textContent = error.message;
    return null;
  }
}
function logout() {
  sessionStorage.removeItem("nexuskm-token");
  state.token = null;
  state.person = null;
  state.pendingCommand = null;
  state.documentQuery = "";
  $(".sidebar").classList.remove("open");
  $("#menu-toggle").setAttribute("aria-expanded", "false");
  $("#workspace").hidden = true;
  $("#login-screen").hidden = false;
  $("#password").value = "";
  $("#editor").close();
}
async function openWorkspace() {
  state.person = await api("/me");
  state.catalog = await api("/catalog");
  const initials = state.person.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("");
  $("#identity").innerHTML = `<span class="identity-avatar" aria-hidden="true">${e(initials)}</span>
    <div><div class="identity-name">${e(state.person.name)}</div><div class="identity-role">${e(roleNames[state.person.role])}</div></div>`;
  $("#sync-navigation").hidden = state.person.role !== "ADMIN";
  $("#users-navigation").hidden = state.person.role !== "ADMIN";
  if (state.person.role !== "ADMIN" && ["users", "synchronization"].includes(state.view)) state.view = "impact";
  $("#login-screen").hidden = true;
  $("#workspace").hidden = false;
  await renderView();
}
async function renderView() {
  const [title, description] = viewNames[state.view];
  $("#view-title").textContent = title;
  $("#view-description").textContent = description;
  $("#header-actions").innerHTML = {
    documents: '<button id="import-wiki">Wiki desde GitHub</button><button id="new-document">Nuevo documento</button><button class="primary" id="upload-documents">Subir archivos</button>',
  }[state.view] || "";
  document.querySelectorAll("[data-view]").forEach((button) => {
    const current = button.dataset.view === state.view;
    button.classList.toggle("selected", current);
    if (current) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $("#view").innerHTML = '<div class="empty">Cargando información…</div>';
  $("#view").setAttribute("aria-busy", "true");
  await {
    impact: renderImpact,
    documents: renderDocuments,
    requests: renderRequests,
    audit: renderAudit,
    users: renderUsers,
    synchronization: renderSynchronization,
  }[state.view]();
}
async function renderImpact() {
  $("#view").setAttribute("aria-busy", "true");
  const apiId = state.apiId;
  let result;
  try {
    result = await api("/impact/" + encodeURIComponent(apiId));
  } finally {
    if (state.view === "impact" && state.apiId === apiId) $("#view").setAttribute("aria-busy", "false");
  }
  if (state.view !== "impact" || state.apiId !== apiId) return;
  const paths = result.paths.filter((path) => path.service);
  const uniqueProjects = new Set(paths.map((path) => path.project_id).filter(Boolean));
  const options = state.catalog.apis.map((item) =>
    `<option value="${e(item.api_id)}" ${item.api_id === state.apiId ? "selected" : ""}>${e(item.name)}</option>`,
  ).join("");
  const pathMarkup = paths.map((path) => {
    const nodes = [
      ["API consumida", result.api_name], ["Servicio consumidor", path.service],
      ["Componente", path.component], ["Repositorio", path.repository], ["Proyecto", path.project],
    ];
    const routeText = nodes.map(([, name]) => name || "Sin asociación").join(" → ");
    return `<article class="impact-route">
      <div class="route-meta"><span class="route-id">${e(path.dependency_id)}</span><span class="tag ${path.criticality === "CRITICA" ? "critical" : "warning"}">${e(path.criticality === "CRITICA" ? "CRÍTICA" : path.criticality)}</span></div>
      <ol class="dependency-path" aria-label="Ruta de impacto">${nodes.map(([kind, name], index) =>
        `<li class="path-node ${index === 0 ? "source" : ""}"><small>${e(kind)}</small><span class="node-name">${e(name || "Sin asociación")}</span></li>`,
      ).join("")}</ol>
      <button type="button" class="copy-route" data-copy-route="${e(routeText)}">Copiar recorrido <span aria-hidden="true">↗</span></button>
    </article>`;
  }).join("");
  $("#view").innerHTML = `
    <div class="toolbar query-bar">
      <div class="field"><label for="api-selection">API que cambiará</label><select id="api-selection">${options}</select></div>
      <button class="primary" id="consult-impact">Consultar impacto</button>
    </div>
    <div class="impact-board">
    <section class="panel impact-panel" aria-labelledby="impact-path-title">
      <div class="section-header"><h2 id="impact-path-title">Recorrido de dependencias</h2></div>
      ${pathMarkup || '<p class="empty">La API existe y aún no tiene consumidores registrados.</p>'}
    </section>
    <aside class="panel impact-context" aria-labelledby="impact-result-title">
      <div class="section-header"><h2 id="impact-result-title">Resumen de consulta</h2></div>
      <p class="context-api">${e(result.api_name)}</p>
      <dl class="impact-metrics">
        <div><dt>Rutas de impacto</dt><dd>${paths.length}</dd></div>
        <div><dt>Proyectos afectados</dt><dd>${uniqueProjects.size}</dd></div>
        <div><dt>Documentos vigentes</dt><dd>${result.documents.length}</dd></div>
      </dl>
      <p class="sync-state ${result.synchronization_pending ? "waiting" : ""}">${result.synchronization_pending ? "Actualización pendiente" : "Proyecciones sincronizadas"}</p>
      <ul class="source-list" aria-label="Fuentes de la consulta">${result.sources.map((source) => `<li>${e(source)}</li>`).join("")}</ul>
    </aside>
    </div>
    <div class="results-grid">
      <section class="panel people-panel">
        <div class="section-header"><h2>Responsables del impacto</h2></div>
        <ul class="detail-list">${result.projects.map((project) =>
          `<li>${e(project.name)}<p>${e(project.leader)} · Líder de ${e(project.code)}</p>
          <button type="button" class="text-action" data-document-query="${e(project.name)}">Buscar documentos del proyecto</button></li>`,
        ).join("") || "<li>Sin proyectos asociados.</li>"}</ul>
      </section>
      <section class="panel knowledge-panel">
        <div class="section-header"><h2>Conocimiento vigente</h2></div>
        <ul class="detail-list">${result.documents.map((document) =>
          `<li><button class="text-action" data-open-document="${e(document.document_id)}">${e(document.title)}</button>
          <p>Versión ${e(document.number)} · ${document.content_ready ? e(document.content.summary) : "Contenido pendiente de sincronización"}</p></li>`,
        ).join("") || "<li>Sin documentación vigente autorizada.</li>"}</ul>
      </section>
    </div>`;
}
async function renderDocuments() {
  const query = state.documentQuery;
  const rows = await api("/documents?q=" + encodeURIComponent(query));
  if (state.view !== "documents") return;
  $("#view").innerHTML = `
    <form class="toolbar catalog-search" id="search-form">
      <div class="field"><label for="document-search">Buscar en documentos</label>
        <input id="document-search" type="search" maxlength="160" value="${e(query)}" placeholder="Título, proyecto o palabra del contenido"></div>
      <button type="submit">Buscar</button>
    </form>
    <p class="muted catalog-count" id="document-count" role="status"></p>
    <div class="table-frame"><table><thead><tr><th>Documento</th><th>Proyecto</th><th>Propietario</th><th class="num">Versiones</th><th></th></tr></thead>
    <tbody id="document-rows"></tbody></table></div>
    <p id="documents-empty" class="empty" hidden></p>`;
  showDocumentRows(rows, query);
  $("#view").setAttribute("aria-busy", "false");
}
function showDocumentRows(rows, query) {
  const body = $("#document-rows");
  body.innerHTML = rows.map((document) => `<tr><td>${e(document.title)}
      <span class="subline">${e(document.kind)} · ${e(document.classification)}${document.sync_pending ? " · Sincronización pendiente" : ""}</span>
      ${document.match ? `<span class="subline search-match">Versión ${e(document.match.number)} · ${e(document.match.state.replaceAll("_", " "))}<br>${e(document.match.excerpt)}</span>` : ""}</td>
      <td>${e(document.project)}</td><td>${e(document.owner)}</td><td class="num">${document.version_count}</td>
      <td><button type="button" data-open-document="${e(document.document_id)}">Abrir</button></td></tr>`).join("");
  body.closest(".table-frame").hidden = !rows.length;
  $("#document-count").textContent = rows.length === 1 ? "1 documento" : `${rows.length} documentos`;
  $("#documents-empty").hidden = rows.length > 0;
  $("#documents-empty").textContent = query ? "No encontramos documentos con esos términos." : "Todavía no hay documentos para mostrar.";
}

let searchTimer;
async function searchCatalog(form) {
  const query = $("#document-search").value.trim();
  state.documentQuery = query;
  await guarded(async () => {
    const rows = await api("/documents?q=" + encodeURIComponent(query));
    if (form === $("#search-form") && state.documentQuery === query
        && $("#document-search").value.trim() === query) showDocumentRows(rows, query);
  });
}

async function renderUsers() {
  const result = await api("/admin/users");
  if (state.view !== "users") return;
  state.departments = result.departments;
  $("#header-actions").innerHTML = '<button class="primary" id="new-user">Agregar usuario</button>';
  $("#view").innerHTML = `<div class="table-frame"><table><thead><tr><th>Persona</th><th>Correo</th><th>Departamento</th><th>Rol</th><th>Estado</th></tr></thead>
    <tbody>${result.people.map((person) => `<tr><td>${e(person.name)}<span class="subline">${e(person.person_id)}</span></td>
    <td>${e(person.email)}</td><td>${e(person.department)}</td><td>${e(roleNames[person.role])}</td><td>${person.active ? "Activa" : "Inactiva"}</td></tr>`).join("")}</tbody></table></div>`;
  $("#view").setAttribute("aria-busy", "false");
}

function showUserForm() {
  openDialog("Agregar usuario", `<form id="user-form">
    <label for="user-name">Nombre</label><input id="user-name" name="name" minlength="3" maxlength="100" required>
    <label for="user-email">Correo para iniciar sesión</label><input id="user-email" name="email" type="email" maxlength="160" required>
    <div class="form-grid">
      <div><label for="user-department">Departamento</label><select id="user-department" name="department_id" required>${state.departments.map((d) => `<option value="${e(d.department_id)}">${e(d.name)}</option>`).join("")}</select></div>
      <div><label for="user-role">Rol</label><select id="user-role" name="role">${Object.entries(roleNames).map(([id, title]) => `<option value="${id}" ${id === "TECNICO" ? "selected" : ""}>${e(title)}</option>`).join("")}</select></div>
    </div>
    <label for="user-password">Contraseña inicial</label><input id="user-password" name="password" type="password" autocomplete="new-password" minlength="12" maxlength="200" required>
    <p class="help">Al menos 12 caracteres. La cuenta entrará con este correo y su propia contraseña.</p>
    <button type="submit" class="primary">Crear cuenta</button>
  </form>`);
}

function showUploadForm() {
  openDialog("Subir archivos", `<form id="upload-form">
    <label for="upload-files">Archivos</label>
    <input id="upload-files" name="files" type="file" accept=".txt,.md,.json" multiple required aria-describedby="upload-help">
    <p class="help" id="upload-help">Selecciona hasta 8 archivos TXT, MD o JSON, con un máximo de 10 000 caracteres cada uno.</p>
    <div class="form-grid">
      <div><label for="upload-project">Proyecto</label><select id="upload-project" name="project_id" required><option value="">Elige un proyecto</option>${state.catalog.projects.map((p) => `<option value="${e(p.project_id)}">${e(p.name)}</option>`).join("")}</select></div>
      <div><label for="upload-classification">Clasificación</label><select id="upload-classification" name="classification"><option value="INTERNO">Interno</option><option value="RESTRINGIDO">Restringido</option></select></div>
    </div>
    <p class="help">Cada archivo se guarda como un borrador a tu nombre. Puedes buscar su contenido y enviarlo a revisión.</p>
    <button type="submit" class="primary">Guardar borradores</button>
  </form>`);
}
async function renderRequests() {
  const rows = await api("/requests");
  if (state.view !== "requests") return;
  $("#view").innerHTML = rows.map((request) => {
    const kinds = [];
    if (state.person.role === "TECNICO" && state.person.person_id !== request.requester_id) kinds.push("TECNICA");
    if (state.person.role === "SEGURIDAD") kinds.push("SEGURIDAD");
    if (state.person.person_id === request.owner_id) kinds.push("PROPIETARIO");
    const closed = ["PUBLICADA", "CANCELADA"].includes(request.state);
    const canPublish = request.state === "APROBADA" && (state.person.person_id === request.owner_id || state.person.role === "ADMIN");
    return `<article class="panel request-card">
      <div class="section-header"><div><h2>${e(request.title)}</h2><p>${e(request.request_id)} · Versión ${e(request.version_number)} · Solicitó ${e(request.requester)}</p></div>${tag(request.state)}</div>
      <div class="approvals">${request.approvals.map((approval) =>
        `<span>${e(approval.reviewer)} · ${e(approval.kind)}</span>`,
      ).join('<span aria-hidden="true"> / </span>') || '<span class="muted">Sin aprobaciones registradas.</span>'}</div>
      <div class="actions">
        <button data-open-document="${e(request.document_id)}">Consultar versión</button>
        ${!closed && kinds.length ? `<select aria-label="Tipo de aprobación para ${e(request.request_id)}" id="kind-${e(request.request_id)}">${kinds.map((kind) => `<option>${kind}</option>`).join("")}</select><button data-approve="${e(request.request_id)}">Registrar aprobación</button>` : ""}
        ${canPublish ? `<button class="primary" data-publish="${e(request.request_id)}">Publicar versión</button>` : ""}
      </div></article>`;
  }).join("") || '<p class="empty">No hay solicitudes de revisión para tus documentos autorizados.</p>';
  $("#view").setAttribute("aria-busy", "false");
}
async function renderAudit() {
  const rows = await api("/audit");
  if (state.view !== "audit") return;
  $("#view").innerHTML = `<div class="table-frame"><table><thead><tr><th>Acción</th><th>Entidad</th><th>Responsable</th><th class="num">Fecha</th></tr></thead><tbody>${rows.map((row) =>
    `<tr><td>${e(row.action.replaceAll("_", " "))}</td><td>${e(row.entity_id)}</td><td>${e(row.actor || "Sistema")}</td><td class="num">${e(date(row.created_at))}</td></tr>`,
  ).join("")}</tbody></table></div>${rows.length ? "" : '<p class="empty">Todavía no tienes acciones registradas.</p>'}`;
  $("#view").setAttribute("aria-busy", "false");
}
async function renderSynchronization() {
  const rows = await api("/synchronization");
  if (state.view !== "synchronization") return;
  $("#header-actions").innerHTML = '<button class="primary" id="retry-sync">Reintentar pendientes</button>';
  $("#view").innerHTML = `<div class="table-frame"><table><thead><tr><th>Documento</th><th>Operación</th><th>Estado</th><th class="num">Intentos</th><th>Último error</th></tr></thead><tbody>${rows.map((row) =>
    `<tr><td>${e(row.document_id)}</td><td>${e(row.action)}</td><td>${tag(row.state)}</td><td class="num">${row.attempts}</td><td>${e(row.last_error || "—")}</td></tr>`,
  ).join("")}</tbody></table></div>`;
  $("#view").setAttribute("aria-busy", "false");
}
function openDialog(title, content) {
  $("#dialog-title").textContent = title;
  $("#dialog-body").innerHTML = content;
  $("#dialog-error").textContent = "";
  if (!$("#editor").open) $("#editor").showModal();
}
const contentSamples = {
  RUNBOOK: {
    summary: "Procedimiento de operación y recuperación del servicio.",
    sections: [{ heading: "Alcance", body: "Describe los servicios y responsables cubiertos." }],
    steps: [{ title: "Comprobar estado", instruction: "Verificar el estado del servicio antes de reintentar." }],
  },
  API: {
    summary: "Contrato de integración y compatibilidad para consumidores.",
    sections: [{ heading: "Contrato", body: "Describe entradas, salidas y condiciones de uso." }],
    endpoints: [{ path: "/resources", method: "GET" }],
  },
  SEGURIDAD: {
    summary: "Análisis de amenazas y medidas de protección del servicio.",
    sections: [{ heading: "Activos", body: "Describe los activos y los riesgos del servicio." }],
    threats: [{ title: "Acceso indebido", mitigation: "Validar identidad y autorización en cada solicitud." }],
  },
};
function showVersionForm(document = null) {
  const kind = document?.kind || "NOTA";
  const ownerOptions = state.catalog.people.filter((person) =>
    state.person.role === "ADMIN" || person.person_id === state.person.person_id,
  ).map((person) => `<option value="${e(person.person_id)}">${e(person.name)}</option>`).join("");
  const projectOptions = state.catalog.projects.map((project) =>
    `<option value="${e(project.project_id)}">${e(project.name)}</option>`,
  ).join("");
  const expiration = new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);
  openDialog(document ? "Nueva versión" : "Nuevo documento", `
    <form id="document-form" data-document-id="${e(document?.document_id || "")}" data-kind="${e(kind)}">
      ${document ? "" : `<label for="document-title">Título</label><input id="document-title" name="title" required minlength="3" maxlength="160">
      <div class="form-grid">
        <div><label for="document-kind">Tipo</label><select id="document-kind" name="kind"><option value="NOTA">Nota técnica</option><option>RUNBOOK</option><option>API</option><option>SEGURIDAD</option></select></div>
        <div><label for="classification">Clasificación</label><select id="classification" name="classification"><option>INTERNO</option><option>RESTRINGIDO</option></select></div>
        <div><label for="owner-id">Propietario</label><select id="owner-id" name="owner_id">${ownerOptions}</select></div>
        <div><label for="project-id">Proyecto</label><select id="project-id" name="project_id">${projectOptions}</select></div>
      </div>`}
      <div class="form-grid">
        <div><label for="version-number">Número de versión</label><input id="version-number" name="number" value="${document ? "1.1" : "1.0"}" pattern="[0-9]+\.[0-9]+(\.[0-9]+)?" required></div>
        <div><label for="expires-at">Vencimiento</label><input id="expires-at" name="expires_at" type="date" value="${expiration}" required></div>
      </div>
      <div id="plain-note">
        <label for="note-summary">Resumen</label><input id="note-summary" name="noteSummary" minlength="10" maxlength="2000" required>
        <label for="note-body">Contenido</label><textarea id="note-body" name="noteBody" minlength="3" maxlength="10000" required></textarea>
      </div>
      <div id="structured-note">
        <label for="version-content">Contenido estructurado JSON</label>
        <textarea id="version-content" name="content" spellcheck="false" required></textarea>
        <p class="help">Cada tipo conserva secciones y una estructura propia de pasos, operaciones de API o amenazas.</p>
      </div>
      <button type="submit" class="primary">Guardar borrador</button>
    </form>`);
  setDocumentKind(kind);
}
function setDocumentKind(kind) {
  const plain = kind === "NOTA";
  $("#plain-note").hidden = !plain;
  $("#structured-note").hidden = plain;
  $("#note-summary").disabled = !plain;
  $("#note-body").disabled = !plain;
  $("#version-content").disabled = plain;
  if (!plain) $("#version-content").value = JSON.stringify(contentSamples[kind], null, 2);
}
async function showDocument(documentId) {
  const detail = await api("/documents/" + encodeURIComponent(documentId));
  state.detail = detail;
  const document = detail.document;
  const owner = document.owner_id === state.person.person_id || state.person.role === "ADMIN";
  openDialog(document.title, `
    <p class="muted">${e(document.document_id)} · ${e(document.kind)} · ${e(document.classification)}</p>
    ${detail.sync_pending ? '<p class="notice">Hay una sincronización pendiente. Los cambios de este documento se habilitarán al completarla.</p>' : ""}
    ${owner ? `<form id="rename-form"><label for="rename-title">Título del documento</label>
      <input id="rename-title" name="title" value="${e(document.title)}" required minlength="3" maxlength="160">
      <div class="form-actions"><button type="submit">Guardar título</button><button type="button" id="new-version">Nueva versión</button><button type="button" id="regenerate-wiki">Regenerar wiki</button><button type="button" id="delete-document" class="danger">Dar de baja</button></div></form>` : ""}
    ${detail.versions.map((version) => `<section class="version-block">
      <div class="section-header"><h3>Versión ${e(version.number)}</h3>${tag(version.state)}</div>
      <p class="muted">Vence ${e(date(version.expires_at))}${version.expired ? " · Vencida" : ""}</p>
      ${version.content_ready ? `<p>${e(version.content.summary)}</p>${version.content.sections.map((section) =>
        `<h3>${e(section.heading)}</h3><p class="content-text">${e(section.body)}</p>`,
      ).join("")}<div class="form-actions"><button data-export-md="${e(version.version_id)}">Descargar MD</button><button data-print="${e(version.version_id)}">Descargar PDF</button></div>` : '<p class="notice">El contenido aún está pendiente de sincronización.</p>'}
      ${owner && version.state === "BORRADOR" ? `<div class="form-actions"><button data-edit-content="${e(version.version_id)}">Editar contenido</button><button data-create-request="${e(version.version_id)}">Enviar a revisión</button></div>` : ""}
    </section>` ).join("")}`);
}
function showWikiForm(documentId = "") {
  const projectOptions = state.catalog.projects.map((project) =>
    `<option value="${e(project.project_id)}">${e(project.name)}</option>`,
  ).join("");
  openDialog(documentId ? "Regenerar wiki" : "Wiki desde GitHub", `<form id="wiki-form" data-document-id="${e(documentId)}">
    <label for="wiki-url">Repositorio público de GitHub</label>
    <input id="wiki-url" name="repo_url" type="url" required placeholder="https://github.com/organizacion/repositorio">
    <div class="form-grid">
      <div><label for="wiki-project">Proyecto</label><select id="wiki-project" name="project_id">${projectOptions}</select></div>
      <div><label for="wiki-language">Idioma</label><select id="wiki-language" name="language"><option value="es">Español</option><option value="en">Inglés</option></select></div>
    </div>
    <p class="help">Si la wiki aún no existe, deepwiki-open empieza a generarla: vuelve a pulsar Importar en unos minutos. El contenido de IA entra como borrador y pasa por la revisión habitual.</p>
    <div class="form-actions"><button class="primary" type="submit">Importar borrador</button></div></form>`);
}
async function downloadMarkdown(versionId) {
  const response = await fetch("/api/versions/" + encodeURIComponent(versionId) + "/export", {
    headers: { Authorization: "Bearer " + state.token },
  });
  if (!response.ok) throw new Error((await response.json()).detail || "No se pudo exportar la versión.");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await response.blob());
  link.download = versionId + ".md";
  link.click();
  URL.revokeObjectURL(link.href);
}
function printVersion(versionId) {
  const version = state.detail.versions.find((item) => item.version_id === versionId);
  const page = window.open("", "_blank");
  if (!page) throw new Error("Permite ventanas emergentes para generar el PDF.");
  page.document.write(`<!doctype html><meta charset="utf-8"><title>${e(state.detail.document.title)} ${e(version.number)}</title>
    <style>body{font:12pt/1.5 system-ui,sans-serif;max-width:46rem;margin:2rem auto}pre,p{white-space:pre-wrap}</style>
    <h1>${e(state.detail.document.title)}</h1><p><em>${e(state.detail.document.document_id)} · versión ${e(version.number)} · ${e(version.state)}</em></p>
    <p>${e(version.content.summary)}</p>${version.content.sections.map((section) =>
      `<h2>${e(section.heading)}</h2><p>${e(section.body)}</p>`).join("")}`);
  page.document.close();
  page.print();
}
function showContentEditor(versionId) {
  const version = state.detail.versions.find((item) => item.version_id === versionId);
  if (state.detail.document.kind === "NOTA" && version.content?.sections.length === 1) {
    openDialog("Editar nota técnica", `<form id="content-form" data-version-id="${e(versionId)}" data-revision="${e(version.content_revision)}">
      <label for="note-summary">Resumen</label><input id="note-summary" minlength="10" maxlength="2000" required>
      <label for="note-body">Contenido</label><textarea id="note-body" minlength="3" maxlength="10000" required></textarea>
      <div class="form-actions"><button class="primary" type="submit">Guardar contenido</button></div></form>`);
    $("#note-summary").value = version.content.summary;
    $("#note-body").value = version.content.sections[0].body;
    return;
  }
  openDialog("Editar contenido del borrador", `<form id="content-form" data-version-id="${e(versionId)}" data-revision="${version.content_revision}">
    <label for="content-editor">Contenido estructurado JSON</label><textarea id="content-editor" spellcheck="false" required></textarea>
    <div class="form-actions"><button class="primary" type="submit">Guardar contenido</button></div></form>`);
  $("#content-editor").value = JSON.stringify(version.content, null, 2);
}
$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("#login-error").textContent = "";
  const button = event.submitter;
  button.disabled = true;
  await guarded(async () => {
    const values = Object.fromEntries(new FormData(event.target));
    const result = await api("/auth/login", { method: "POST", body: JSON.stringify(values) });
    state.token = result.access_token;
    sessionStorage.setItem("nexuskm-token", state.token);
    $("#password").value = "";
    await openWorkspace();
  }, "#login-error");
  button.disabled = false;
});
document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (form.id === "search-form") {
    event.preventDefault();
    clearTimeout(searchTimer);
    await searchCatalog(form);
    return;
  }
  if (!["document-form", "rename-form", "content-form", "user-form", "upload-form", "wiki-form", "password-form"].includes(form.id)) return;
  event.preventDefault();
  event.submitter.disabled = true;
  const result = await guarded(async () => {
    if (form.id === "user-form") {
      const values = Object.fromEntries(new FormData(form));
      const person = await api("/admin/users", { method: "POST", body: JSON.stringify(values) });
      state.catalog.people.push(person);
      notice(`Cuenta creada para ${person.name}. Puede entrar con su correo o con el ID ${person.person_id}.`);
    } else if (form.id === "upload-form") {
      const values = new FormData(form);
      const files = values.getAll("files");
      if (files.length > 8) throw new Error("Selecciona 8 archivos como máximo.");
      const imported = [];
      for (const file of files) {
        if (file.size > 40000) throw new Error(`${file.name} supera el tamaño permitido.`);
        let text;
        try { text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()).trim(); }
        catch { throw new Error(`${file.name} debe guardarse como texto UTF-8.`); }
        const length = [...text].length;
        if (length < 3 || length > 10000) throw new Error(`${file.name} debe contener entre 3 y 10 000 caracteres.`);
        imported.push({ name: file.name, text });
      }
      const response = await command("/documents/import", {
        project_id: values.get("project_id"), classification: values.get("classification"), files: imported,
      });
      state.documentQuery = "";
      notice(response.synchronization.pending
        ? `${response.documents.length} borradores guardados. Sincronización pendiente.`
        : `${response.documents.length} borradores guardados. Busca sus títulos o abre un borrador para enviarlo a revisión.`);
    } else if (form.id === "document-form") {
      const values = Object.fromEntries(new FormData(form));
      if (values.noteSummary !== undefined) {
        values.content = { summary: values.noteSummary, sections: [{ heading: "Contenido", body: values.noteBody }] };
        delete values.noteSummary;
        delete values.noteBody;
      } else {
        values.content = JSON.parse(values.content);
      }
      values.expires_at += "T23:59:00-06:00";
      await command(form.dataset.documentId ? "/documents/" + form.dataset.documentId + "/versions" : "/documents", values);
    } else if (form.id === "password-form") {
      await api("/auth/password", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      $("#editor").close();
      notice("Contraseña actualizada.");
      return true;
    } else if (form.id === "wiki-form") {
      const values = Object.fromEntries(new FormData(form));
      if (form.dataset.documentId) values.document_id = form.dataset.documentId;
      await command("/wiki/import", values);
    } else if (form.id === "rename-form") {
      await command("/documents/" + state.detail.document.document_id, {
        title: $("#rename-title").value, expected_revision: state.detail.document.revision,
      }, "PATCH");
    } else {
      const version = state.detail.versions.find((item) => item.version_id === form.dataset.versionId);
      const content = $("#content-editor") ? JSON.parse($("#content-editor").value) : {
        summary: $("#note-summary").value,
        sections: [{ heading: version.content.sections[0].heading, body: $("#note-body").value }],
      };
      await command("/versions/" + form.dataset.versionId + "/content", {
        content, expected_revision: Number(form.dataset.revision),
      }, "PUT");
    }
    $("#editor").close();
    await renderView();
    return true;
  }, "#dialog-error");
  if (!result) event.submitter.disabled = false;
});
document.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.form && button.type === "submit") return;
  if (button.id === "login-mode") {
    const custom = $("#account-field").hidden;
    $("#account-field").hidden = !custom;
    $("#account-id").disabled = !custom;
    $("#account-id").required = custom;
    $("#person-id").hidden = custom;
    $("#person-id").disabled = custom;
    $("#demo-person-label").hidden = custom;
    $("#login-help").hidden = custom;
    $("#password").value = "";
    $("#login-error").textContent = "";
    $("#password-label").textContent = custom ? "Contraseña de tu cuenta" : "Contraseña de demostración";
    button.textContent = custom ? "Usar el desplegable de demostración" : "Usar correo o ID";
    button.setAttribute("aria-expanded", String(custom));
    (custom ? $("#account-id") : $("#person-id")).focus();
    return;
  }
  if (button.dataset.view) {
    $(".sidebar").classList.remove("open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
    if (state.view === button.dataset.view) return;
    state.view = button.dataset.view;
    $("#message").hidden = true;
    await guarded(renderView);
    return;
  }
  if (button.id === "logout") return logout();
  if (button.id === "close-dialog") return $("#editor").close();
  if (button.id === "menu-toggle") {
    $(".sidebar").classList.toggle("open");
    button.setAttribute("aria-expanded", String($(".sidebar").classList.contains("open")));
    return;
  }
  if (button.id === "new-document") return showVersionForm();
  if (button.id === "new-user") return showUserForm();
  if (button.id === "upload-documents") return showUploadForm();
  if (button.dataset.documentQuery) {
    state.documentQuery = button.dataset.documentQuery;
    state.view = "documents";
    await guarded(renderView);
    return;
  }
  if (button.id === "new-version") return showVersionForm(state.detail.document);
  if (button.dataset.editContent) return showContentEditor(button.dataset.editContent);
  if (button.id === "import-wiki") return showWikiForm();
  if (button.id === "change-password") {
    return openDialog("Cambiar contraseña", `<form id="password-form">
      <label for="current-password">Contraseña actual</label><input id="current-password" name="current_password" type="password" autocomplete="current-password" required>
      <label for="new-password">Nueva contraseña</label><input id="new-password" name="new_password" type="password" autocomplete="new-password" minlength="12" required>
      <p class="help">Mínimo 12 caracteres.</p>
      <div class="form-actions"><button class="primary" type="submit">Guardar contraseña</button></div></form>`);
  }
  if (button.id === "regenerate-wiki") return showWikiForm(state.detail.document.document_id);
  if (button.dataset.print) return guarded(async () => printVersion(button.dataset.print), "#dialog-error");
  if (button.dataset.exportMd) return guarded(() => downloadMarkdown(button.dataset.exportMd), "#dialog-error");
  if (button.id === "delete-document") {
    return openDialog("Dar de baja el documento", `<p>El documento dejará de aparecer en el catálogo. Su contenido y su historial se conservarán.</p><div class="form-actions"><button id="confirm-delete-document" class="danger">Confirmar baja</button></div>`);
  }
  button.disabled = true;
  await guarded(async () => {
    if (button.id === "consult-impact") {
      state.apiId = $("#api-selection").value;
      await renderImpact();
    } else if (button.dataset.copyRoute) {
      await navigator.clipboard.writeText(button.dataset.copyRoute);
      button.textContent = "Recorrido copiado";
    } else if (button.dataset.openDocument) {
      await showDocument(button.dataset.openDocument);
    } else if (button.dataset.approve) {
      await command("/requests/" + button.dataset.approve + "/approvals", {
        kind: document.getElementById("kind-" + button.dataset.approve).value,
      });
      await renderView();
    } else if (button.dataset.publish) {
      await command("/requests/" + button.dataset.publish + "/publish", undefined);
      await renderView();
    } else if (button.dataset.createRequest) {
      await command("/requests", { version_id: button.dataset.createRequest });
      $("#editor").close();
      state.view = "requests";
      await renderView();
    } else if (button.id === "confirm-delete-document") {
      await command("/documents/" + state.detail.document.document_id + "?expected_revision=" + state.detail.document.revision, undefined, "DELETE");
      $("#editor").close();
      await renderView();
    } else if (button.id === "retry-sync") {
      const result = await api("/synchronization/retry", { method: "POST" });
      notice(`${result.processed} operaciones recuperadas. ${result.pending} pendientes.`);
      await renderSynchronization();
    } else if (button.id === "retry-command" && state.pendingCommand) {
      const operation = state.pendingCommand;
      await command(operation.path, operation.body, operation.method);
      $("#editor").close();
      await renderView();
    }
  });
  button.disabled = false;
});
document.addEventListener("change", (event) => {
  if (event.target.id === "document-kind") {
    setDocumentKind(event.target.value);
  }
});
document.addEventListener("input", (event) => {
  if (event.target.id !== "document-search") return;
  const form = event.target.form;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (form === $("#search-form")) searchCatalog(form);
  }, 220);
});
if (state.token) guarded(openWorkspace).then((result) => {
  if (!state.person) logout();
});
