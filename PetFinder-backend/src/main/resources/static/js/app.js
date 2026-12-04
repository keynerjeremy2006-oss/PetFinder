// ==========================================
// PETFINDER - FRONTEND
// Spring Boot + PostgreSQL + JWT + CSRF
// ==========================================

const API_URL = "/mascotas";

let mascotasPerdidas = [];
let mascotasEncontradas = [];
let errorConexion = false;

const $ = id => document.getElementById(id);


// ==========================================
// FUNCIONES GENERALES
// ==========================================

function normalizarTexto(valor) {
    return String(valor ?? "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(
        /[&<>"']/g,
        caracter => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[caracter]
    );
}

function texto(valor, alternativo = "No especificado") {
    return escaparHTML(
        String(valor ?? "").trim() || alternativo
    );
}

function mensajeError(error) {
    return error instanceof Error
        ? error.message
        : "Ocurrió un error inesperado.";
}

function obtenerHeadersCSRF() {

    const cookie = document.cookie
        .split("; ")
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

// ==========================================
// SEGURIDAD CSRF
// ==========================================




// ==========================================
// CONEXION CON SPRING BOOT
// ==========================================

async function solicitarAPI(ruta = "", opciones = {}) {

    let respuesta;

    try {

        respuesta = await fetch(`${API_URL}${ruta}`, {

            ...opciones,

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json",
                ...(opciones.headers || {}),
                ...obtenerHeadersCSRF()
            }

        });

    } catch (error) {

        throw new Error(
            "No se pudo conectar con Spring Boot."
        );

    }

    if (respuesta.status === 401) {

        window.location.href = "/login";

        throw new Error(
            "Tu sesión ha expirado."
        );
    }

    if (respuesta.status === 403) {

        throw new Error(
            "Acceso denegado. Verifica tus permisos " +
            "o vuelve a iniciar sesión."
        );
    }

    if (!respuesta.ok) {

        let detalle = `Error HTTP ${respuesta.status}`;

        try {

            const cuerpo = await respuesta.json();

            detalle = cuerpo.message ||
                cuerpo.detail ||
                cuerpo.error ||
                detalle;

        } catch (_) {
            // Respuesta sin contenido JSON.
        }

        throw new Error(detalle);
    }

    if (respuesta.status === 204) {
        return null;
    }

    const contenido = await respuesta.text();

    return contenido
        ? JSON.parse(contenido)
        : null;
}


// ==========================================
// CARGAR MASCOTAS
// ==========================================

function separarMascotas(registros) {

    mascotasPerdidas = registros.filter(
        m => normalizarTexto(m.estado) === "perdida"
    );

    mascotasEncontradas = registros.filter(
        m => normalizarTexto(m.estado) === "encontrada"
    );
}

async function cargarMascotas() {

    try {

        const registros = await solicitarAPI();

        if (!Array.isArray(registros)) {

            throw new Error(
                "La API no devolvió una lista de mascotas."
            );
        }

        separarMascotas(registros);

        errorConexion = false;

    } catch (error) {

        errorConexion = true;

        mascotasPerdidas = [];
        mascotasEncontradas = [];

        console.error(
            "Error al cargar mascotas:",
            error
        );
    }

    buscarMascotas();
    actualizarEstadisticas();

    if (errorConexion) {

        mostrarAvisoConexion(
            "No se pudieron cargar los registros."
        );
    }
}

function mostrarAvisoConexion(mensaje) {

    const contenedor = $("listaPerdidas");

    if (!contenedor) return;

    $("avisoConexionPetFinder")?.remove();

    const aviso = document.createElement("div");

    aviso.id = "avisoConexionPetFinder";
    aviso.className = "col-12 alert alert-warning";
    aviso.textContent = mensaje;

    contenedor.prepend(aviso);
}


// ==========================================
// TARJETAS DE MASCOTAS
// ==========================================

function tarjetaMascota(mascota, tipo) {

    const perdida = tipo === "perdida";

    const estadoTexto = perdida
        ? "Perdida"
        : "Encontrada";

    const color = perdida
        ? "danger"
        : "success";

    const icono = perdida
        ? "bi-search"
        : "bi-check-circle";

    const indice = (
        perdida
            ? mascotasPerdidas
            : mascotasEncontradas
    ).indexOf(mascota);

    return `
        <div class="col-md-6 col-lg-4">

            <div class="card mascota-card shadow-sm h-100">

                <div class="imagen-mascota"
                     style="flex-direction: column;">

                    <i class="bi ${icono}"
                       style="font-size: 55px;"></i>

                    <span class="fs-6 mt-2 fw-semibold">
                        ${texto(mascota.especie)}
                    </span>

                </div>

                <div class="card-body">

                    <span class="badge bg-${color}">
                        ${estadoTexto}
                    </span>

                    <h4 class="mt-2">
                        ${texto(mascota.nombre, "Sin nombre")}
                    </h4>

                    <p class="text-muted mb-1">

                        <i class="bi bi-tag"></i>

                        ${texto(mascota.especie)}
                        -
                        ${texto(mascota.raza)}

                    </p>

                    <p class="text-muted mb-1">

                        <i class="bi bi-palette"></i>

                        ${texto(mascota.color)}

                    </p>

                    <p class="text-muted">

                        <i class="bi bi-geo-alt"></i>

                        ${texto(mascota.lugar)}

                    </p>

                    <button type="button"
                            class="btn btn-outline-primary w-100"
                            onclick="${
        perdida
            ? "verMascotaPerdida"
            : "verMascotaEncontrada"
    }(${indice})">

                        <i class="bi bi-eye"></i>
                        Ver información

                    </button>

                </div>

            </div>

        </div>
    `;
}


// ==========================================
// FILTRAR MASCOTAS
// ==========================================

function filtrarMascotas(lista) {

    const busqueda = normalizarTexto(
        $("buscadorMascotas")?.value
    );

    const especie = normalizarTexto(
        $("filtroEspecie")?.value
    );

    const lugar = normalizarTexto(
        $("filtroLugar")?.value
    );

    return lista.filter(mascota => {

        const datos = [
            mascota.nombre,
            mascota.especie,
            mascota.raza,
            mascota.color,
            mascota.lugar,
            mascota.descripcion
        ].map(normalizarTexto).join(" ");

        const coincideBusqueda =
            !busqueda || datos.includes(busqueda);

        const coincideEspecie =
            !especie ||
            normalizarTexto(mascota.especie) === especie;

        const coincideLugar =
            !lugar ||
            normalizarTexto(mascota.lugar).includes(lugar);

        return coincideBusqueda &&
            coincideEspecie &&
            coincideLugar;
    });
}


// ==========================================
// MOSTRAR MASCOTAS PERDIDAS
// ==========================================

function mostrarMascotasPerdidas(
    lista = mascotasPerdidas
) {

    const contenedor = $("listaPerdidas");

    if (!contenedor) return;

    if (lista.length === 0) {

        contenedor.innerHTML = `
            <div class="col-12 text-center py-5">

                <i class="bi bi-search text-secondary"
                   style="font-size: 50px;"></i>

                <h4 class="mt-3">
                    No se encontraron mascotas perdidas
                </h4>

                <p class="text-muted">
                    Intenta cambiar los filtros de búsqueda.
                </p>

            </div>
        `;

        return;
    }

    contenedor.innerHTML = lista.map(
        mascota => tarjetaMascota(mascota, "perdida")
    ).join("");
}


// ==========================================
// MOSTRAR MASCOTAS ENCONTRADAS
// ==========================================

function mostrarMascotasEncontradas(
    lista = mascotasEncontradas
) {

    const contenedor = $("listaEncontradas");

    if (!contenedor) return;

    if (lista.length === 0) {

        contenedor.innerHTML = `
            <div class="col-12 text-center py-5">

                <i class="bi bi-clipboard-check text-secondary"
                   style="font-size: 50px;"></i>

                <h4 class="mt-3">
                    No se encontraron mascotas encontradas
                </h4>

                <p class="text-muted">
                    Todavía no hay resultados disponibles.
                </p>

            </div>
        `;

        return;
    }

    contenedor.innerHTML = lista.map(
        mascota => tarjetaMascota(mascota, "encontrada")
    ).join("");
}


// ==========================================
// BUSCADOR
// ==========================================

function buscarMascotas() {

    const perdidasFiltradas =
        filtrarMascotas(mascotasPerdidas);

    const encontradasFiltradas =
        filtrarMascotas(mascotasEncontradas);

    mostrarMascotasPerdidas(perdidasFiltradas);

    mostrarMascotasEncontradas(encontradasFiltradas);

    actualizarContadorResultados(
        perdidasFiltradas.length,
        encontradasFiltradas.length
    );
}

function actualizarContadorResultados(
    totalPerdidas,
    totalEncontradas
) {

    if ($("contadorPerdidas")) {

        $("contadorPerdidas").textContent =
            totalPerdidas;
    }

    if ($("contadorEncontradas")) {

        $("contadorEncontradas").textContent =
            totalEncontradas;
    }

    if ($("contadorResultados")) {

        $("contadorResultados").textContent =
            totalPerdidas + totalEncontradas;
    }
}


// ==========================================
// ESTADISTICAS
// ==========================================

function actualizarEstadisticas() {

    const perdidas = mascotasPerdidas.length;

    const encontradas = mascotasEncontradas.length;

    const total = perdidas + encontradas;

    const estadisticas = {

        totalReportes: total,
        totalPerdidas: perdidas,
        totalEncontradas: encontradas,

        estadisticaTotal: total,
        estadisticaPerdidas: perdidas,
        estadisticaEncontradas: encontradas

    };

    for (const [id, valor] of Object.entries(estadisticas)) {

        if ($(id)) {
            $(id).textContent = valor;
        }
    }
}


// ==========================================
// LIMPIAR FILTROS
// ==========================================

function limpiarFiltros() {

    const campos = [
        "buscadorMascotas",
        "filtroEspecie",
        "filtroLugar"
    ];

    campos.forEach(id => {

        if ($(id)) {
            $(id).value = "";
        }

    });

    buscarMascotas();
}

function configurarBuscador() {

    $("buscadorMascotas")?.addEventListener(
        "input",
        buscarMascotas
    );

    $("filtroEspecie")?.addEventListener(
        "change",
        buscarMascotas
    );

    $("filtroLugar")?.addEventListener(
        "input",
        buscarMascotas
    );

    $("btnBuscarMascotas")?.addEventListener(
        "click",
        buscarMascotas
    );

    $("btnLimpiarFiltros")?.addEventListener(
        "click",
        limpiarFiltros
    );

    $("btnRecargar")?.addEventListener(
        "click",
        cargarMascotas
    );
}


// ==========================================
// MODAL DE INFORMACION
// ==========================================

function mostrarInformacionMascota(mascota) {

    if (!mascota) return;

    const contenido = $("contenidoModalMascota");

    const modalElemento = $("modalInformacionMascota");

    if (!contenido || !modalElemento) return;

    const perdida =
        normalizarTexto(mascota.estado) === "perdida";

    const color = perdida ? "danger" : "success";

    contenido.innerHTML = `

        <div class="text-center mb-4">

            <i class="bi bi-info-circle"
               style="font-size: 55px; color: #087f8c;"></i>

            <h3 class="fw-bold mt-3">
                ${texto(mascota.nombre, "Sin nombre")}
            </h3>

            <span class="badge bg-${color}">
                ${texto(mascota.estado)}
            </span>

        </div>

        <div class="row g-3">

            <div class="col-md-6">

                <strong>Especie:</strong>

                <p>${texto(mascota.especie)}</p>

            </div>

            <div class="col-md-6">

                <strong>Raza:</strong>

                <p>${texto(mascota.raza)}</p>

            </div>

            <div class="col-md-6">

                <strong>Color:</strong>

                <p>${texto(mascota.color)}</p>

            </div>

            <div class="col-md-6">

                <strong>Ubicación:</strong>

                <p>${texto(mascota.lugar)}</p>

            </div>

            <div class="col-12">

                <strong>Descripción:</strong>

                <p>${texto(mascota.descripcion)}</p>

            </div>

        </div>
    `;

    const modal = bootstrap.Modal.getOrCreateInstance(
        modalElemento
    );

    modal.show();
}

function verMascotaPerdida(indice) {

    mostrarInformacionMascota(
        mascotasPerdidas[indice]
    );
}

function verMascotaEncontrada(indice) {

    mostrarInformacionMascota(
        mascotasEncontradas[indice]
    );
}


// ==========================================
// OBTENER DATOS DEL FORMULARIO
// ==========================================

function obtenerValor(id) {

    return String(
        $(id)?.value ?? ""
    ).trim();
}

function obtenerDatosFormulario(tipo) {

    const esPerdida = tipo === "perdida";

    const sufijo = esPerdida
        ? "Perdida"
        : "Encontrada";

    return {

        nombre: obtenerValor("nombre" + sufijo),

        especie: obtenerValor("especie" + sufijo),

        raza: obtenerValor("raza" + sufijo),

        color: obtenerValor("color" + sufijo),

        lugar: obtenerValor("lugar" + sufijo),

        descripcion: obtenerValor("descripcion" + sufijo),

        estado: esPerdida
            ? "PERDIDA"
            : "ENCONTRADA"

    };
}


// ==========================================
// MENSAJES
// ==========================================

function mostrarMensaje(mensaje, tipo = "success") {

    const contenedor = $("mensajeRegistro");

    if (contenedor) {

        contenedor.textContent = mensaje;

        contenedor.className =
            `alert alert-${tipo} mt-3`;

        contenedor.style.display = "block";

    } else {

        alert(mensaje);
    }
}


// ==========================================
// VALIDAR DATOS
// ==========================================

function validarDatosMascota(mascota) {

    if (!mascota.nombre?.trim()) {

        mostrarMensaje(
            "El nombre es obligatorio.",
            "warning"
        );

        return false;
    }

    if (!mascota.especie?.trim()) {

        mostrarMensaje(
            "Selecciona una especie.",
            "warning"
        );

        return false;
    }

    if (!mascota.lugar?.trim()) {

        mostrarMensaje(
            "La ubicación es obligatoria.",
            "warning"
        );

        return false;
    }

    const estadosPermitidos = [
        "PERDIDA",
        "ENCONTRADA",
        "EN ADOPCION"
    ];

    if (!estadosPermitidos.includes(mascota.estado)) {

        mostrarMensaje(
            "El estado de la mascota no es válido.",
            "warning"
        );

        return false;
    }

    const limites = {

        nombre: 100,
        especie: 50,
        raza: 100,
        color: 50,
        lugar: 150,
        descripcion: 500

    };

    for (const [campo, limite] of Object.entries(limites)) {

        if (String(mascota[campo] ?? "").length > limite) {

            mostrarMensaje(
                `El campo ${campo} supera ${limite} caracteres.`,
                "warning"
            );

            return false;
        }
    }

    return true;
}


// ==========================================
// REGISTRAR MASCOTA
// ==========================================

async function registrarMascota(mascota) {

    if (!validarDatosMascota(mascota)) {

        throw new Error("Los datos no son válidos.");
    }

    return await solicitarAPI("", {

        method: "POST",

        body: JSON.stringify(mascota)

    });
}

async function registrarMascotaPerdida(mascota) {

    return await registrarMascota({

        ...mascota,

        estado: "PERDIDA"

    });
}

async function registrarMascotaEncontrada(mascota) {

    return await registrarMascota({

        ...mascota,

        estado: "ENCONTRADA"

    });
}


// ==========================================
// PROCESAR FORMULARIOS
// ==========================================

async function procesarFormulario(evento, tipo) {

    evento.preventDefault();

    const formulario = evento.currentTarget;

    const mascota = obtenerDatosFormulario(tipo);

    if (!validarDatosMascota(mascota)) {
        return;
    }

    const boton = formulario.querySelector(
        'button[type="submit"]'
    );

    if (boton) {
        boton.disabled = true;
    }

    try {

        await registrarMascota(mascota);

        mostrarMensaje(
            "Mascota registrada correctamente.",
            "success"
        );

        formulario.reset();

        await cargarMascotas();

    } catch (error) {

        console.error(
            "Error al registrar mascota:",
            error
        );

        mostrarMensaje(
            "No se pudo registrar: " + mensajeError(error),
            "danger"
        );

    } finally {

        if (boton) {
            boton.disabled = false;
        }
    }
}

function configurarFormularios() {

    $("formMascotaPerdida")?.addEventListener(
        "submit",
        evento => procesarFormulario(evento, "perdida")
    );

    $("formMascotaEncontrada")?.addEventListener(
        "submit",
        evento => procesarFormulario(evento, "encontrada")
    );
}


// ==========================================
// OPERACIONES DEL ADMINISTRADOR
// ==========================================

async function obtenerTodasLasMascotas() {

    return await solicitarAPI();
}

async function actualizarMascota(id, mascota) {

    return await solicitarAPI(
        "/" + encodeURIComponent(id),
        {

            method: "PUT",

            body: JSON.stringify(mascota)

        }
    );
}

async function eliminarMascota(id) {

    return await solicitarAPI(
        "/" + encodeURIComponent(id),
        {

            method: "DELETE"

        }
    );
}


// ==========================================
// INICIAR PETFINDER
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    if ($("listaPerdidas") || $("listaEncontradas")) {

        configurarBuscador();

        configurarFormularios();

        cargarMascotas();

    }

});