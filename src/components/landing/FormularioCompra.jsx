import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Container, Row, Col, Form, Button, Alert, Card } from "react-bootstrap";
import { FaShoppingCart, FaCreditCard, FaTruck } from "react-icons/fa";
import Swal from "sweetalert2";
import * as api from "../../Services/api-cotizacion-landing/cotizacion-landing";
import { getVariantesByProducto } from '../../Services/api-productos/variantes';
import NavbarComponent from "../landing/NavBarLanding";
import FooterComponent from "../landing/footer";
import { crearVenta } from '../../Services/api-ventas/ventas';

const FormularioCompra = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const producto = location.state?.producto;

    // Usuario
    const [usuario, setUsuario] = useState(null);

    // Selección de producto
    const [colorID, setColorID] = useState("");
    const [tallaID, setTallaID] = useState("");
    const [telaID, setTelaID] = useState("");
    const [cantidad, setCantidad] = useState(1);

    // Método de pago
    const [metodoPago, setMetodoPago] = useState("");
    const [mostrarQR, setMostrarQR] = useState(false);

    // Datos para transferencia
    const [comprobanteArchivo, setComprobanteArchivo] = useState(null);

    // Datos para contraentrega
    const [direccionEntrega, setDireccionEntrega] = useState("");
    const [telefonoEntrega, setTelefonoEntrega] = useState("");
    const [nombreReceptor, setNombreReceptor] = useState("");

    // Catálogos
    const [colores, setColores] = useState([]);
    const [tallas, setTallas] = useState([]);
    const [telas, setTelas] = useState([]);

    // Variantes del producto
    const [variantesProducto, setVariantesProducto] = useState([]);
    const [cargando, setCargando] = useState(false);

    // ==================== EFECTOS ====================
    useEffect(() => {
        verificarAutenticacion();
        if (!producto) {
            navigate("/productosLanding");
            return;
        }
        cargarCatalogos();
    }, [producto, navigate]);

    // Limpiar selecciones cuando cambian las opciones disponibles
    useEffect(() => {
        if (!producto || variantesProducto.length === 0) return;

        const coloresDisp = obtenerColoresDisponibles();
        const tallasDisp = obtenerTallasDisponibles();
        const telasDisp = obtenerTelasDisponibles();

        // Si el color seleccionado ya no está disponible, limpiarlo
        if (colorID && !coloresDisp.some(c => c.ColorID === parseInt(colorID))) {
            setColorID("");
            setTallaID("");
            setTelaID("");
            return;
        }

        // Si la talla seleccionada ya no está disponible, limpiarla
        if (tallaID && !tallasDisp.some(t => t.TallaID === parseInt(tallaID))) {
            setTallaID("");
            setTelaID("");
            return;
        }

        // Si la tela seleccionada ya no está disponible, limpiarla
        if (telaID && !telasDisp.some(t => t.InsumoID === parseInt(telaID))) {
            setTelaID("");
        }
    }, [colorID, tallaID, variantesProducto]);

    // ==================== FUNCIONES ====================
    const verificarAutenticacion = () => {
        const usuarioStorage = localStorage.getItem("usuario");
        if (!usuarioStorage) {
            Swal.fire({
                icon: "warning",
                title: "Autenticación requerida",
                text: "Debes iniciar sesión para comprar productos",
            }).then(() => {
                navigate("/login");
            });
            return;
        }
        const user = JSON.parse(usuarioStorage);
        setUsuario(user);

        setNombreReceptor(user.Nombre || "");
        setTelefonoEntrega(user.Telefono || "");
        setDireccionEntrega(user.Direccion || "");
    };

    const cargarCatalogos = async () => {
        try {
            const [colData, tallData, telData] = await Promise.all([
                api.getColores(),
                api.getTallas(),
                api.getTelas()
            ]);

            setColores(colData || []);
            setTallas(tallData || []);
            setTelas(telData || []);

            const variantesRes = await getVariantesByProducto(producto.ProductoID);
            const variantes = variantesRes.datos || variantesRes;
            setVariantesProducto(variantes.filter(v => v.Estado && v.Stock > 0));

        } catch (error) {
            console.error("Error al cargar catálogos:", error);
            Swal.fire("Error", "No se pudieron cargar los datos del producto", "error");
        }
    };

    // ==================== FILTRADO EN CASCADA ====================
    const obtenerColoresDisponibles = () => {
        if (variantesProducto.length === 0) {
            return colores;
        }

        const coloresUnicos = [...new Set(
            variantesProducto
                .filter(v => v.Estado && v.Stock > 0)
                .map(v => v.ColorID)
        )];

        return colores.filter(c => coloresUnicos.includes(c.ColorID));
    };

    const obtenerTallasDisponibles = () => {
        if (variantesProducto.length === 0) {
            return tallas;
        }

        if (colorID) {
            const tallasUnicos = [...new Set(
                variantesProducto
                    .filter(v =>
                        v.Estado &&
                        v.Stock > 0 &&
                        v.ColorID === parseInt(colorID)
                    )
                    .map(v => v.TallaID)
            )];
            return tallas.filter(t => tallasUnicos.includes(t.TallaID));
        }

        const tallasUnicos = [...new Set(
            variantesProducto
                .filter(v => v.Estado && v.Stock > 0)
                .map(v => v.TallaID)
        )];
        return tallas.filter(t => tallasUnicos.includes(t.TallaID));
    };

    const obtenerTelasDisponibles = () => {
        if (variantesProducto.length === 0) {
            return telas;
        }

        const variantesFiltradas = variantesProducto.filter(v => {
            const cumpleColor = !colorID || v.ColorID === parseInt(colorID);
            const cumpleTalla = !tallaID || v.TallaID === parseInt(tallaID);
            return v.Estado && v.Stock > 0 && cumpleColor && cumpleTalla;
        });

        const telasUnicos = [...new Set(
            variantesFiltradas
                .filter(v => v.TelaID)
                .map(v => v.TelaID)
        )];

        return telas.filter(t => telasUnicos.includes(t.InsumoID));
    };

    const coloresDisponibles = obtenerColoresDisponibles();
    const tallasDisponibles = obtenerTallasDisponibles();
    const telasDisponibles = obtenerTelasDisponibles();

    // ==================== VALIDACIONES ====================
    const validarNombreReceptor = (nombre) => {
        const nombreTrimmed = nombre.trim();

        if (nombreTrimmed.length === 0) {
            return { valido: false, mensaje: "El nombre no puede estar vacío" };
        }

        if (nombreTrimmed.length < 3) {
            return { valido: false, mensaje: "El nombre debe tener al menos 3 caracteres" };
        }

        if (nombreTrimmed.length > 100) {
            return { valido: false, mensaje: "El nombre es demasiado largo (máximo 100 caracteres)" };
        }

        const regexNombre = /^[a-záéíóúñA-ZÁÉÍÓÚÑ\s'-]+$/;
        if (!regexNombre.test(nombreTrimmed)) {
            return { valido: false, mensaje: "El nombre solo puede contener letras, espacios y guiones" };
        }

        return { valido: true };
    };

    const validarTelefono = (telefono) => {
        const telefonoTrimmed = telefono.trim();

        if (telefonoTrimmed.length === 0) {
            return { valido: false, mensaje: "El teléfono no puede estar vacío" };
        }

        const telefonoLimpio = telefonoTrimmed.replace(/[\s\-()]/g, '');

        if (!/^\d+$/.test(telefonoLimpio)) {
            return { valido: false, mensaje: "El teléfono solo puede contener números" };
        }

        if (telefonoLimpio.length < 7 || telefonoLimpio.length > 10) {
            return { valido: false, mensaje: "El teléfono debe tener entre 7 y 10 dígitos" };
        }

        if (telefonoLimpio.length === 10 && !telefonoLimpio.startsWith('3')) {
            return { valido: false, mensaje: "Los números móviles deben empezar con 3" };
        }

        return { valido: true, telefonoLimpio };
    };

    const validarDireccion = (direccion) => {
        const direccionTrimmed = direccion.trim();

        if (direccionTrimmed.length === 0) {
            return { valido: false, mensaje: "La dirección no puede estar vacía" };
        }

        if (direccionTrimmed.length < 10) {
            return { valido: false, mensaje: "La dirección debe tener al menos 10 caracteres" };
        }

        if (direccionTrimmed.length > 250) {
            return { valido: false, mensaje: "La dirección es demasiado larga (máximo 250 caracteres)" };
        }

        if (!/\d/.test(direccionTrimmed)) {
            return { valido: false, mensaje: "La dirección debe incluir números (Ej: Calle 123 #45-67)" };
        }

        return { valido: true };
    };

    const validarCantidad = (cantidad, stockDisponible) => {
        const cantidadNum = parseInt(cantidad);

        if (isNaN(cantidadNum)) {
            return { valido: false, mensaje: "La cantidad debe ser un número válido" };
        }

        if (cantidadNum < 1) {
            return { valido: false, mensaje: "La cantidad mínima es 1" };
        }

        if (cantidadNum > 100) {
            return { valido: false, mensaje: "La cantidad máxima permitida es 100 unidades" };
        }

        if (stockDisponible !== undefined && cantidadNum > stockDisponible) {
            return {
                valido: false,
                mensaje: `Solo hay ${stockDisponible} unidad(es) disponible(s)`
            };
        }

        return { valido: true };
    };

    const validarStockDisponible = () => {
        const cantidadSolicitada = parseInt(cantidad) || 0;

        const varianteSeleccionada = variantesProducto.find(v => {
            const coincideColor = !colorID || v.ColorID === parseInt(colorID);
            const coincideTalla = !tallaID || v.TallaID === parseInt(tallaID);
            const coincideTela = !telaID || v.TelaID === parseInt(telaID);
            return coincideColor && coincideTalla && coincideTela && v.Estado;
        });

        if (!varianteSeleccionada) {
            return {
                valido: false,
                mensaje: "No existe esta combinación de producto. Por favor verifica tu selección."
            };
        }

        const stockDisponible = varianteSeleccionada.Stock || 0;

        if (stockDisponible < cantidadSolicitada) {
            return {
                valido: false,
                mensaje: `Stock insuficiente. Solo hay ${stockDisponible} unidad(es) disponible(s).`,
                stockDisponible
            };
        }

        return { valido: true, stockDisponible };
    };

    const validarFormularioCompleto = () => {
        if (!metodoPago) {
            Swal.fire("Atención", "Selecciona un método de pago", "warning");
            return false;
        }

        if (metodoPago === "transferencia") {
            if (!comprobanteArchivo) {
                Swal.fire("Atención", "Debes subir el comprobante de transferencia", "warning");
                return false;
            }

            const tiposPermitidos = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
            if (!tiposPermitidos.includes(comprobanteArchivo.type)) {
                Swal.fire("Atención", "El comprobante debe ser una imagen (JPG, PNG) o PDF", "warning");
                return false;
            }

            const tamañoMaximo = 5 * 1024 * 1024;
            if (comprobanteArchivo.size > tamañoMaximo) {
                Swal.fire("Atención", "El comprobante no puede pesar más de 5MB", "warning");
                return false;
            }
        }

        if (metodoPago === "contraentrega") {
            const validacionNombre = validarNombreReceptor(nombreReceptor);
            if (!validacionNombre.valido) {
                Swal.fire("Atención", validacionNombre.mensaje, "warning");
                return false;
            }

            const validacionTelefono = validarTelefono(telefonoEntrega);
            if (!validacionTelefono.valido) {
                Swal.fire("Atención", validacionTelefono.mensaje, "warning");
                return false;
            }

            const validacionDireccion = validarDireccion(direccionEntrega);
            if (!validacionDireccion.valido) {
                Swal.fire("Atención", validacionDireccion.mensaje, "warning");
                return false;
            }
        }

        if (coloresDisponibles.length > 0 && !colorID) {
            Swal.fire("Atención", "Debes seleccionar un color", "warning");
            return false;
        }

        if (tallasDisponibles.length > 0 && !tallaID) {
            Swal.fire("Atención", "Debes seleccionar una talla", "warning");
            return false;
        }

        if (telasDisponibles.length > 0 && !telaID) {
            Swal.fire("Atención", "Debes seleccionar una tela", "warning");
            return false;
        }

        const validacionStock = validarStockDisponible();
        const validacionCantidadResult = validarCantidad(cantidad, validacionStock.stockDisponible);

        if (!validacionCantidadResult.valido) {
            Swal.fire("Atención", validacionCantidadResult.mensaje, "warning");
            return false;
        }

        if (!validacionStock.valido) {
            Swal.fire({
                icon: "error",
                title: "Stock insuficiente",
                html: `
                <p>${validacionStock.mensaje}</p>
                ${validacionStock.stockDisponible !== undefined ?
                        `<p class="mt-2"><strong>Stock disponible:</strong> ${validacionStock.stockDisponible} unidades</p>` :
                        ''
                    }
            `,
                confirmButtonColor: "#d33"
            });
            return false;
        }

        return true;
    };

    // ==================== HANDLERS ====================
    const handleNombreChange = (e) => {
        const valor = e.target.value;
        const valorFiltrado = valor.replace(/[^a-záéíóúñA-ZÁÉÍÓÚÑ\s'-]/g, '');
        setNombreReceptor(valorFiltrado);
    };

    const handleTelefonoChange = (e) => {
        const valor = e.target.value;
        const valorFiltrado = valor.replace(/[^\d\s\-()]/g, '');
        setTelefonoEntrega(valorFiltrado);
    };

    const handleCantidadChange = (e) => {
        const valor = e.target.value;
        if (valor === '' || (parseInt(valor) > 0 && parseInt(valor) <= 100)) {
            setCantidad(valor);
        }
    };

    const calcularPrecioTotal = () => {
        const tallaObj = tallasDisponibles.length > 0 && tallaID
            ? tallas.find(t => t.TallaID === parseInt(tallaID))
            : null;
        const precioTalla = parseFloat(tallaObj?.Precio) || 0;

        const telaObj = telasDisponibles.length > 0 && telaID
            ? telas.find(t => t.InsumoID === parseInt(telaID))
            : null;
        const precioTela = parseFloat(telaObj?.PrecioTela) || 0;

        const precioBaseProducto = parseFloat(producto?.PrecioBase) || 0;
        const precioUnitario = precioBaseProducto + precioTalla + precioTela;
        const cantidadUnidades = parseInt(cantidad) || 1;
        const subtotal = precioUnitario * cantidadUnidades;

        return {
            precioBaseProducto,
            precioTalla,
            precioTela,
            precioUnitario,
            cantidadUnidades,
            subtotal
        };
    };

    const convertirArchivoABase64 = (archivo) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(archivo);
            reader.onload = () => resolve(reader.result);
            reader.onerror = (error) => reject(error);
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!usuario) {
            Swal.fire("Error", "No hay usuario autenticado", "error");
            return;
        }

        if (!validarFormularioCompleto()) {
            return;
        }

        setCargando(true);
        try {
            const precios = calcularPrecioTotal();

            let comprobanteBase64 = null;
            if (metodoPago === "transferencia" && comprobanteArchivo) {
                comprobanteBase64 = await convertirArchivoABase64(comprobanteArchivo);
            }

            const ventaData = {
                DocumentoID: usuario.DocumentoID,
                Subtotal: precios.subtotal,
                Total: precios.subtotal,
                EstadoID: 8,
                detalles: [{
                    ProductoID: producto.ProductoID,
                    ColorID: colorID ? parseInt(colorID) : null,
                    TallaID: tallaID ? parseInt(tallaID) : null,
                    Cantidad: parseInt(cantidad),
                    PrecioUnitario: precios.precioUnitario
                }],
                metodoPago: metodoPago,
                ...(metodoPago === "transferencia" && {
                    comprobanteTransferencia: comprobanteBase64,
                    fechaTransferencia: new Date().toISOString()
                }),
                ...(metodoPago === "contraentrega" && {
                    nombreReceptor,
                    telefonoEntrega,
                    direccionEntrega
                })
            };

            const response = await crearVenta(ventaData);

            Swal.fire({
                icon: "success",
                title: "¡Pedido registrado!",
                html: `
                    <p><strong>Número de pedido:</strong> #${response.venta?.VentaID || 'N/A'}</p>
                    <p><strong>Método de pago:</strong> ${metodoPago === "transferencia" ? "Transferencia bancaria" : "Contraentrega"}</p>
                    <p><strong>Total:</strong> $${precios.subtotal.toLocaleString()}</p>
                    <hr style="margin: 15px 0;">
                    ${metodoPago === "transferencia" ?
                        '<p class="mt-2 text-muted">Tu pedido será procesado una vez verifiquemos el pago</p>' :
                        '<p class="mt-2 text-muted">Pagarás al recibir tu pedido en la dirección indicada</p>'
                    }
                    <p class="text-muted small">El stock ha sido reservado automáticamente</p>
                `,
                confirmButtonText: "OK",
                confirmButtonColor: "#28a745"
            }).then(() => {
                navigate("/productosLanding");
            });

        } catch (error) {
            console.error("Error al crear pedido:", error);
            Swal.fire({
                icon: "error",
                title: "Error",
                text: error?.response?.data?.message || "Error al procesar tu pedido",
                confirmButtonColor: "#d33"
            });
        } finally {
            setCargando(false);
        }
    };

    if (!producto) return null;

    const precios = calcularPrecioTotal();
    const validacionStock = validarStockDisponible();

    return (
        <>
            <NavbarComponent />

            <Container className="py-4" style={{ maxWidth: '1000px' }}>
                <h3 className="text-center mb-4 fw-bold" style={{ color: '#2c3e50' }}>
                    Comprar: {producto.Nombre}
                </h3>

                <Form onSubmit={handleSubmit}>
                    <Row>
                        {/* Columna izquierda - Imagen y resumen */}
                        <Col lg={5}>
                            <div className="sticky-top" style={{ top: '20px' }}>
                                <Card className="shadow-sm mb-3">
                                    <Card.Img
                                        variant="top"
                                        src={producto.ImagenProducto}
                                        alt={producto.Nombre}
                                        style={{ height: '300px', objectFit: 'contain', padding: '1rem' }}
                                    />
                                </Card>

                                <Card className="shadow-sm">
                                    <Card.Header className="bg-primary text-white">
                                        <h6 className="mb-0">Resumen del Pedido</h6>
                                    </Card.Header>
                                    <Card.Body>
                                        <div className="d-flex justify-content-between mb-2">
                                            <span>Precio base:</span>
                                            <strong>${precios.precioBaseProducto.toLocaleString()}</strong>
                                        </div>
                                        {tallasDisponibles.length > 0 && tallaID && (
                                            <div className="d-flex justify-content-between mb-2">
                                                <span>Talla:</span>
                                                <strong>+${precios.precioTalla.toLocaleString()}</strong>
                                            </div>
                                        )}
                                        {telasDisponibles.length > 0 && telaID && (
                                            <div className="d-flex justify-content-between mb-2">
                                                <span>Tela:</span>
                                                <strong>+${precios.precioTela.toLocaleString()}</strong>
                                            </div>
                                        )}
                                        <hr />
                                        <div className="d-flex justify-content-between mb-2">
                                            <span>Precio unitario:</span>
                                            <strong>${precios.precioUnitario.toLocaleString()}</strong>
                                        </div>
                                        <div className="d-flex justify-content-between mb-2">
                                            <span>Cantidad:</span>
                                            <strong>x {precios.cantidadUnidades}</strong>
                                        </div>
                                        <hr />
                                        <div className="d-flex justify-content-between">
                                            <span className="fw-bold fs-5">Total:</span>
                                            <strong className="text-success fs-4">
                                                ${precios.subtotal.toLocaleString()}
                                            </strong>
                                        </div>
                                    </Card.Body>
                                </Card>
                            </div>
                        </Col>

                        {/* Columna derecha - Formulario */}
                        <Col lg={7}>
                            {/* Características del producto */}
                            <Card className="shadow-sm mb-3">
                                <Card.Header className="bg-light">
                                    <h6 className="mb-0">Características del Producto</h6>
                                </Card.Header>
                                <Card.Body>
                                    <Row className="g-3">
                                        {coloresDisponibles.length > 0 && (
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label className="fw-medium">
                                                        Color <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Select
                                                        value={colorID}
                                                        onChange={(e) => {
                                                            setColorID(e.target.value);
                                                            setTallaID("");
                                                            setTelaID("");
                                                        }}
                                                        required
                                                    >
                                                        <option value="">Seleccionar...</option>
                                                        {coloresDisponibles.map(c => (
                                                            <option key={c.ColorID} value={c.ColorID}>
                                                                {c.Nombre}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                        )}

                                        {tallasDisponibles.length > 0 && (
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label className="fw-medium">
                                                        Talla <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Select
                                                        value={tallaID}
                                                        onChange={(e) => {
                                                            setTallaID(e.target.value);
                                                            setTelaID("");
                                                        }}
                                                        required
                                                    >
                                                        <option value="">
                                                            {!colorID
                                                                ? "Primero selecciona un color"
                                                                : tallasDisponibles.length === 0
                                                                    ? "No hay tallas disponibles para este color"
                                                                    : "Seleccionar..."}
                                                        </option>
                                                        {tallasDisponibles.map(t => (
                                                            <option key={t.TallaID} value={t.TallaID}>
                                                                {t.Nombre} - +${t.Precio?.toLocaleString()}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                        )}

                                        {telasDisponibles.length > 0 && (
                                            <Col md={12}>
                                                <Form.Group>
                                                    <Form.Label className="fw-medium">
                                                        Tipo de Tela <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Select
                                                        value={telaID}
                                                        onChange={(e) => setTelaID(e.target.value)}
                                                        required
                                                    >
                                                        <option value="">
                                                            {!colorID || !tallaID
                                                                ? "Primero selecciona color y talla"
                                                                : telasDisponibles.length === 0
                                                                    ? "No hay telas disponibles para esta combinación"
                                                                    : "Seleccionar..."}
                                                        </option>
                                                        {telasDisponibles.map(t => (
                                                            <option key={t.InsumoID} value={t.InsumoID}>
                                                                {t.Nombre} - +${t.PrecioTela?.toLocaleString()}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                        )}

                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label className="fw-medium">
                                                    Cantidad <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    min="1"
                                                    max="100"
                                                    value={cantidad}
                                                    onChange={handleCantidadChange}
                                                    required
                                                />
                                                {validacionStock.stockDisponible !== undefined && (
                                                    <Form.Text className="text-muted">
                                                        Stock disponible: {validacionStock.stockDisponible} unidades
                                                    </Form.Text>
                                                )}
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>

                            {/* Método de pago */}
                            <Card className="shadow-sm mb-3">
                                <Card.Header className="bg-light">
                                    <h6 className="mb-0">Método de Pago</h6>
                                </Card.Header>
                                <Card.Body>
                                    <div className="mb-3">
                                        <Form.Check
                                            type="radio"
                                            id="pago-transferencia"
                                            name="metodoPago"
                                            label={
                                                <span className="d-flex align-items-center">
                                                    <FaCreditCard className="me-2 text-primary" />
                                                    <strong>Transferencia Bancaria</strong>
                                                </span>
                                            }
                                            value="transferencia"
                                            checked={metodoPago === "transferencia"}
                                            onChange={(e) => setMetodoPago(e.target.value)}
                                            className="mb-2"
                                        />

                                        {/* METODO DE PAGO */}
                                        {metodoPago === "transferencia" && (
                                            <div className="mt-3 p-3 bg-light rounded">
                                                <h6 className="mb-3">Información de pago</h6>

                                                {/* Botón Ver QR */}
                                                <div className="text-center mb-3">
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={() => setMostrarQR(!mostrarQR)}
                                                    >
                                                        {mostrarQR ? "Ocultar QR" : "Ver código QR"}
                                                    </Button>
                                                </div>

                                                {/* Imagen QR (cuando está visible) */}
                                                {mostrarQR && (
                                                    <div className="text-center mb-3">
                                                        <img
                                                            src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALoAAAC6CAMAAAAu0KfDAAAABlBMVEX///8AAABVwtN+AAABxklEQVR4nO3QUZKDQAwD0eT+l94DgJQeCAXOtr4oGKzneb2MMebivHHSX31mbzljkC5d+hT6tj6dIcuQ+vRMDNKlS59I5zX9ZKKQ98QgXbr0X6X3f9P5NEG6dOnSSTGnk6/SpUv/PXrHEXpHHLsa6dKlT6cfq/nuMzdIly59Cv18SMGF9Wci/Y5IvyM301N9quxEshJZAy0sXbr0x9NJWRqXWH2NnnQR0qVLn0XvUL79KqVfFmmULl36FHpC9xBoByFi+ipduvQh9D4ivUllqwvwq5EuXfpEOjoK6NsJxy6iLyxduvRZ9M4lX8mSx7rieenSpQ+hry6z/TdVrl5E/1e6dOmz6H2B/kyI6TmtmhaLy0iXLv3B9FXWauXq5NSyE+nSpT+enupTyEoESto/oKVLl/54emKREemvPqf/tWCQLl36EHpfKYWc54vxLunSpU+hr2Zbn3Dkfb+yPkG6dOnPp79xTtWErmPXIV269Fn0nQ/hTHomK5FeflK6dOmz6O9N+Lgz6/XsoKVLl/6j9PS1V/LFert06dL/A31nUM13J0iXLn0inRfz9JnbM/3ipEuXPpF+DEGInN5bpEuXPpFujDEX5A/WVTvF1c+o+gAAAABJRU5ErkJggg=="
                                                            alt="Código QR de pago"
                                                            style={{
                                                                maxWidth: '200px',
                                                                border: '2px solid #ddd',
                                                                borderRadius: '8px',
                                                                padding: '10px',
                                                                backgroundColor: 'white'
                                                            }}
                                                        />
                                                        <p className="text-muted mt-2 small">
                                                            Escanea este código para realizar el pago
                                                        </p>
                                                    </div>
                                                )}

                                                {/* Datos bancarios siempre visibles */}
                                                <Alert variant="info" className="mb-3">
                                                    <small>
                                                        <strong>Datos bancarios:</strong><br />
                                                        <strong>Banco:</strong> Bancolombia<br />
                                                        <strong>Cuenta:</strong> 1234-5678-9012<br />
                                                        <strong>Titular:</strong> La Empresa
                                                    </small>
                                                </Alert>
                                            </div>
                                        )}
                                    </div>

                                    {metodoPago === "transferencia" && (
                                        <Form.Group className="mb-3">
                                            <Form.Label className="fw-medium">
                                                Comprobante de pago <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="file"
                                                accept="image/*,.pdf"
                                                onChange={(e) => setComprobanteArchivo(e.target.files[0])}
                                                required
                                            />
                                            <Form.Text className="text-muted">
                                                Sube una imagen o PDF del comprobante
                                            </Form.Text>
                                        </Form.Group>
                                    )}

                                    <Form.Check
                                        type="radio"
                                        id="pago-contraentrega"
                                        name="metodoPago"
                                        label={
                                            <span className="d-flex align-items-center">
                                                <FaTruck className="me-2 text-success" />
                                                <strong>Pago Contraentrega</strong>
                                            </span>
                                        }
                                        value="contraentrega"
                                        checked={metodoPago === "contraentrega"}
                                        onChange={(e) => setMetodoPago(e.target.value)}
                                    />

                                    {metodoPago === "contraentrega" && (
                                        <div className="mt-3 p-3 bg-light rounded">
                                            <h6 className="mb-3">Datos de entrega</h6>
                                            <Form.Group className="mb-3">
                                                <Form.Label className="fw-medium">
                                                    Nombre de quien recibe <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={nombreReceptor}
                                                    onChange={handleNombreChange}
                                                    required
                                                    placeholder="Ej: Juan Pérez"
                                                    maxLength={100}
                                                    pattern="[a-záéíóúñA-ZÁÉÍÓÚÑ\s'-]+"
                                                />
                                            </Form.Group>

                                            <Form.Group className="mb-3">
                                                <Form.Label className="fw-medium">
                                                    Teléfono de contacto <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="tel"
                                                    value={telefonoEntrega}
                                                    onChange={handleTelefonoChange}
                                                    required
                                                    placeholder="Ej: 3001234567"
                                                    maxLength={10}
                                                />
                                            </Form.Group>

                                            <Form.Group>
                                                <Form.Label className="fw-medium">
                                                    Dirección de entrega <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    as="textarea"
                                                    rows={2}
                                                    value={direccionEntrega}
                                                    onChange={(e) => setDireccionEntrega(e.target.value)}
                                                    required
                                                    placeholder="Ej: Calle 123 #45-67, Apto 301"
                                                    maxLength={250}
                                                />
                                            </Form.Group>
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>

                            {/* Botones */}
                            <div className="d-flex gap-3 justify-content-end">
                                <Button
                                    variant="secondary"
                                    onClick={() => navigate("/productosLanding")}
                                    disabled={cargando}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    variant="success"
                                    type="submit"
                                    disabled={cargando}
                                    className="d-flex align-items-center gap-2"
                                >
                                    {cargando ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm" />
                                            Procesando...
                                        </>
                                    ) : (
                                        <>
                                            <FaShoppingCart />
                                            Confirmar Pedido
                                        </>
                                    )}
                                </Button>
                            </div>
                        </Col>
                    </Row>
                </Form>
            </Container>

            <FooterComponent />
        </>
    );
};

export default FormularioCompra;