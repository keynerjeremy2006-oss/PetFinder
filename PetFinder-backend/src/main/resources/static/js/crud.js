
const CRUD_API = "/mascotas";

let crudMascotas = [];
let crudCargando = false;

function crudElemento(id) {
    return document.getElementById(id);
}

// OBTENER TOKEN CSRF

function crudHeadersCSRF() {

    const cookie = document.cookie
        .split(";")
        .map(fila => fila.trim())
        .find(fila => fila.startsWith("XSRF-TOKEN="));

    if (cookie) {

        const token = decodeURIComponent(
            cookie.substring("XSRF-TOKEN=".length)
        );

        return {
            "X-XSRF-TOKEN": token
        };
    }

    return {};
}

// CONEXION CON SPRING BOOT

async function crudSolicitarAPI(ruta = "", opciones = {}) {

    const respuesta = await fetch(CRUD_API + ruta, {

        ...opciones,

        credentials: "same-origin",

        headers: {
            "Content-Type": "application/json",
            ...(opciones.headers || {}),
            ...crudHeadersCSRF()
        }
    });

    if (respuesta.status === 401) {
        window.location.href = "/login";
        throw new Error("Sesión expirada.");
    }

    if (respuesta.status === 403) {
        throw new Error("Acceso denegado. Verifica tus permisos.");
    }

    if (!respuesta.ok) {
        throw new Error("Error HTTP: " + respuesta.status);
    }

    if (respuesta.status === 204) {
        return null;
    }

    const contenido = await respuesta.text();

    if (!contenido) {
        return null;
    }

    const tipo = respuesta.headers.get("content-type") || "";

    return tipo.includes("application/json")
        ? JSON.parse(contenido)
        : contenido;
}

// UTILIDADES

function crudTexto(valor) {
    return String(valor ?? "");
}

function crudNormalizar(valor) {

    return crudTexto(valor)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function crudEscapar(valor) {

    return crudTexto(valor)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// MENSAJES

function crudMostrarMensaje(mensaje, tipo = "info") {

    const caja = crudElemento("crudMensaje");

    caja.className = "alert alert-" + tipo;
    caja.textContent = mensaje;
}

function crudOcultarMensaje() {

    const caja = crudElemento("crudMensaje");

    caja.textContent = "";
    caja.className = "alert d-none";
}

function crudMostrarError(id, mensaje) {

    const caja = crudElemento(id);

    caja.textContent = mensaje;
    caja.classList.remove("d-none");
}

function crudOcultarError(id) {

    const caja = crudElemento(id);

    caja.textContent = "";
    caja.classList.add("d-none");
}

function crudMensajeTabla(mensaje) {

    crudElemento("crudTablaMascotas").innerHTML = `
        <tr>
            <td colspan="8" class="text-center py-4 text-muted">
                ${crudEscapar(mensaje)}
            </td>
        </tr>
    `;
}

// CARGAR MASCOTAS - GET

async function crudCargarMascotas() {

    if (crudCargando) return false;

    crudCargando = true;

    const boton = crudElemento("crudBtnActualizar");

    boton.disabled = true;

    crudMensajeTabla("Cargando mascotas...");

    try {

        const mascotas = await crudSolicitarAPI();

        if (!Array.isArray(mascotas)) {
            throw new Error("El servidor no devolvió una lista.");
        }

        crudMascotas = mascotas;

        crudOcultarMensaje();
        crudActualizarEstadisticas();
        crudFiltrarMascotas();

        return true;

    } catch (error) {

        crudMascotas = [];

        crudActualizarEstadisticas();

        crudElemento("crudContadorRegistros").textContent = 0;

        crudMensajeTabla("No se pudieron cargar las mascotas.");

        crudMostrarMensaje(error.message, "danger");

        return false;

    } finally {

        crudCargando = false;
        boton.disabled = false;
    }
}

// ESTADISTICAS

function crudActualizarEstadisticas() {

    crudElemento("crudTotalMascotas").textContent =
        crudMascotas.length;

    crudElemento("crudTotalPerdidas").textContent =
        crudMascotas.filter(mascota =>
            crudNormalizar(mascota.estado) === "perdida"
        ).length;

    crudElemento("crudTotalEncontradas").textContent =
        crudMascotas.filter(mascota =>
            crudNormalizar(mascota.estado) === "encontrada"
        ).length;
}

// BUSCADOR Y FILTROS

function crudFiltrarMascotas() {

    const texto = crudNormalizar(
        crudElemento("crudBuscador").value
    );

    const estado = crudNormalizar(
        crudElemento("crudFiltroEstado").value
    );

    const filtradas = crudMascotas.filter(mascota => {

        const informacion = crudNormalizar([
            mascota.id,
            mascota.nombre,
            mascota.especie,
            mascota.raza,
            mascota.color,
            mascota.lugar,
            mascota.descripcion
        ].join(" "));

        const coincideTexto = informacion.includes(texto);

        const coincideEstado =
            !estado ||
            crudNormalizar(mascota.estado) === estado;

        return coincideTexto && coincideEstado;
    });

    crudMostrarTabla(filtradas);

    crudElemento("crudContadorRegistros").textContent =
        filtradas.length;
}

// MOSTRAR TABLA

function crudMostrarTabla(mascotas) {

    const cuerpo = crudElemento("crudTablaMascotas");

    if (mascotas.length === 0) {

        crudMensajeTabla("No se encontraron mascotas.");

        return;
    }

    cuerpo.innerHTML = mascotas.map(mascota => {

        const estado = crudNormalizar(mascota.estado);

        let claseEstado = "bg-secondary";

        if (estado === "perdida") {
            claseEstado = "estado-perdida";
        }

        if (estado === "encontrada") {
            claseEstado = "estado-encontrada";
        }

        if (estado === "en adopcion") {
            claseEstado = "estado-adopcion";
        }

        const id = crudEscapar(mascota.id);

        return `
            <tr>

                <td>${id}</td>

                <td>
                    <strong>${crudEscapar(mascota.nombre)}</strong>
                </td>

                <td>${crudEscapar(mascota.especie)}</td>

                <td>${crudEscapar(mascota.raza || "-")}</td>

                <td>${crudEscapar(mascota.color || "-")}</td>

                <td>${crudEscapar(mascota.lugar)}</td>

                <td>
                    <span class="badge ${claseEstado}">
                        ${crudEscapar(mascota.estado)}
                    </span>
                </td>

                <td class="text-center">

                    <div class="d-flex justify-content-center gap-2">

                        <button type="button"
                                class="btn btn-editar btn-sm"
                                data-crud-accion="editar"
                                data-crud-id="${id}">

                            <i class="bi bi-pencil-square"></i>
                            Editar
                        </button>

                        <button type="button"
                                class="btn btn-eliminar btn-sm"
                                data-crud-accion="eliminar"
                                data-crud-id="${id}">

                            <i class="bi bi-trash"></i>
                            Eliminar
                        </button>

                    </div>

                </td>

            </tr>
        `;

    }).join("");
}

// BUSCAR POR ID

function crudBuscarPorId(id) {

    return crudMascotas.find(
        mascota => String(mascota.id) === String(id)
    );
}

// ABRIR MODAL EDITAR

function crudAbrirEditar(id) {

    const mascota = crudBuscarPorId(id);

    if (!mascota) {

        crudMostrarMensaje(
            "No se encontró la mascota.",
            "warning"
        );

        return;
    }

    crudElemento("crudEditarId").value =
        mascota.id;

    crudElemento("crudEditarNombre").value =
        mascota.nombre || "";

    crudElemento("crudEditarEspecie").value =
        mascota.especie || "";

    crudElemento("crudEditarRaza").value =
        mascota.raza || "";

    crudElemento("crudEditarColor").value =
        mascota.color || "";

    crudElemento("crudEditarLugar").value =
        mascota.lugar || "";

    crudElemento("crudEditarEstado").value =
        mascota.estado || "";

    crudElemento("crudEditarDescripcion").value =
        mascota.descripcion || "";

    crudOcultarError("crudErrorEditar");

    bootstrap.Modal.getOrCreateInstance(
        crudElemento("crudModalEditar")
    ).show();
}

// ACTUALIZAR MASCOTA - PUT

async function crudGuardarEdicion(evento) {

    evento.preventDefault();

    const id = crudElemento("crudEditarId").value;

    const original = crudBuscarPorId(id);

    if (!original) {

        crudMostrarError(
            "crudErrorEditar",
            "No se encontró el registro."
        );

        return;
    }

    const mascotaActualizada = {

        ...original,

        nombre:
            crudElemento("crudEditarNombre").value.trim(),

        especie:
        crudElemento("crudEditarEspecie").value,

        raza:
            crudElemento("crudEditarRaza").value.trim(),

        color:
            crudElemento("crudEditarColor").value.trim(),

        lugar:
            crudElemento("crudEditarLugar").value.trim(),

        estado:
        crudElemento("crudEditarEstado").value,

        descripcion:
            crudElemento("crudEditarDescripcion").value.trim()
    };

    if (!mascotaActualizada.nombre ||
        !mascotaActualizada.especie ||
        !mascotaActualizada.lugar ||
        !mascotaActualizada.estado) {

        crudMostrarError(
            "crudErrorEditar",
            "Completa todos los campos obligatorios."
        );

        return;
    }

    const boton = crudElemento("crudBtnGuardar");

    boton.disabled = true;

    crudOcultarError("crudErrorEditar");

    try {

        await crudSolicitarAPI("/" + encodeURIComponent(id), {

            method: "PUT",

            body: JSON.stringify(mascotaActualizada)
        });

        bootstrap.Modal.getOrCreateInstance(
            crudElemento("crudModalEditar")
        ).hide();

        const cargado = await crudCargarMascotas();

        crudMostrarMensaje(
            cargado
                ? "Mascota actualizada correctamente."
                : "Mascota actualizada. Recarga la tabla.",
            cargado ? "success" : "warning"
        );

    } catch (error) {

        crudMostrarError(
            "crudErrorEditar",
            error.message
        );

    } finally {

        boton.disabled = false;
    }
}

// ABRIR MODAL ELIMINAR

function crudAbrirEliminar(id) {

    const mascota = crudBuscarPorId(id);

    if (!mascota) {

        crudMostrarMensaje(
            "No se encontró la mascota.",
            "warning"
        );

        return;
    }

    crudElemento("crudEliminarId").value =
        mascota.id;

    crudElemento("crudNombreEliminar").textContent =
        mascota.nombre || "Sin nombre";

    crudOcultarError("crudErrorEliminar");

    bootstrap.Modal.getOrCreateInstance(
        crudElemento("crudModalEliminar")
    ).show();
}

// ELIMINAR MASCOTA - DELETE

async function crudConfirmarEliminar() {

    const id = crudElemento("crudEliminarId").value;

    if (!id) return;

    const boton = crudElemento("crudBtnConfirmarEliminar");

    boton.disabled = true;

    crudOcultarError("crudErrorEliminar");

    try {

        await crudSolicitarAPI("/" + encodeURIComponent(id), {

            method: "DELETE"
        });

        bootstrap.Modal.getOrCreateInstance(
            crudElemento("crudModalEliminar")
        ).hide();

        const cargado = await crudCargarMascotas();

        crudMostrarMensaje(
            cargado
                ? "Mascota eliminada correctamente."
                : "Mascota eliminada. Recarga la tabla.",
            cargado ? "success" : "warning"
        );

    } catch (error) {

        crudMostrarError(
            "crudErrorEliminar",
            error.message
        );

    } finally {

        boton.disabled = false;
    }
}

// CERRAR SESION

async function crudCerrarSesion() {

    try {

        const respuesta = await fetch("/logout", {

            method: "POST",

            credentials: "same-origin",

            headers: crudHeadersCSRF()
        });

        if (!respuesta.ok) {
            throw new Error("No se pudo cerrar sesión.");
        }

        window.location.href = "/login";

    } catch (error) {

        crudMostrarMensaje(error.message, "danger");
    }
}

// CONFIGURAR EVENTOS

document.addEventListener("DOMContentLoaded", () => {

    crudElemento("crudBuscador")
        .addEventListener("input", crudFiltrarMascotas);

    crudElemento("crudFiltroEstado")
        .addEventListener("change", crudFiltrarMascotas);

    crudElemento("crudBtnActualizar")
        .addEventListener("click", crudCargarMascotas);

    crudElemento("crudFormularioEditar")
        .addEventListener("submit", crudGuardarEdicion);

    crudElemento("crudBtnConfirmarEliminar")
        .addEventListener("click", crudConfirmarEliminar);

    crudElemento("crudBtnCerrarSesion")
        .addEventListener("click", crudCerrarSesion);

    crudElemento("crudTablaMascotas")
        .addEventListener("click", evento => {

            const boton = evento.target.closest(
                "button[data-crud-accion]"
            );

            if (!boton) return;

            const id = boton.dataset.crudId;

            const accion = boton.dataset.crudAccion;

            if (accion === "editar") {
                crudAbrirEditar(id);
            }

            if (accion === "eliminar") {
                crudAbrirEliminar(id);
            }
        });

    crudCargarMascotas();
});
