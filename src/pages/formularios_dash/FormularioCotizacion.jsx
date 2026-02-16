import React, { useState, useEffect } from "react";
import { FaPlus, FaTrash, FaExclamationTriangle, FaCheckCircle, FaShoppingCart, FaEdit } from "react-icons/fa";
import Swal from "sweetalert2";
import {
    createCotizacionCompleta,
    getColores,
    getTallas,
    getTelas,
    getTecnicas,
    getPartes
} from "../../Services/api-cotizacion-landing/cotizacion-landing";
import { getUsuarios } from "../../Services/api-usuarios/usuarios";
import { getProductos } from "../../Services/api-productos/productos";
import { getVariantesByProducto } from "../../Services/api-productos/variantes";

const FormularioCotizacion = ({ onClose, onActualizar }) => {
    // ==========================================
    // CATÁLOGOS GENERALES
    // ==========================================
    const [usuarios, setUsuarios] = useState([]);
    const [productos, setProductos] = useState([]);
    const [colores, setColores] = useState([]);
    const [tallas, setTallas] = useState([]);
    const [telas, setTelas] = useState([]);
    const [tecnicas, setTecnicas] = useState([]);
    const [partes, setPartes] = useState([]);

    // ==========================================
    // DATOS DEL CLIENTE (COMÚN A TODA LA COTIZACIÓN)
    // ==========================================
    const [documentoID, setDocumentoID] = useState("");

    // ==========================================
    // CARRITO DE PRODUCTOS (ARRAY DE PRODUCTOS)
    // ==========================================
    const [carritoProductos, setCarritoProductos] = useState([]);

    // ==========================================
    // FORMULARIO DEL PRODUCTO ACTUAL
    // ==========================================
    const [variantesDisponibles, setVariantesDisponibles] = useState([]);
    const [coloresDisponibles, setColoresDisponibles] = useState([]);
    const [tallasDisponibles, setTallasDisponibles] = useState([]);
    const [telasDisponibles, setTelasDisponibles] = useState([]);

    const [productoSeleccionado, setProductoSeleccionado] = useState(null);
    const [cantidad, setCantidad] = useState(1);
    const [colorID, setColorID] = useState("");
    const [tallaID, setTallaID] = useState("");
    const [telaID, setTelaID] = useState("");
    const [traePrenda, setTraePrenda] = useState(false);
    const [prendaDescripcion, setPrendaDescripcion] = useState("");

    const [disenos, setDisenos] = useState([]);
    const [tecnicaID, setTecnicaID] = useState("");
    const [parteID, setParteID] = useState("");
    const [subparteDescripcion, setSubparteDescripcion] = useState("");
    const [archivoDiseno, setArchivoDiseno] = useState(null);
    const [observacionDiseno, setObservacionDiseno] = useState("");

    const [cargando, setCargando] = useState(false);
    const [validacionStock, setValidacionStock] = useState({
        valido: false,
        mensaje: "",
        cargando: false
    });

    // ==========================================
    // ESTADO PARA EDICIÓN
    // ==========================================
    const [editandoIndex, setEditandoIndex] = useState(null);

    // ==========================================
    // CARGAR CATÁLOGOS AL INICIO
    // ==========================================
    useEffect(() => {
        cargarCatalogos();
    }, []);

    const cargarCatalogos = async () => {
        try {
            const [
                usuariosRes,
                productosRes,
                coloresRes,
                tallasRes,
                telasRes,
                tecnicasRes,
                partesRes
            ] = await Promise.all([
                getUsuarios(),
                getProductos(),
                getColores(),
                getTallas(),
                getTelas(),
                getTecnicas(),
                getPartes()
            ]);

            setUsuarios(usuariosRes?.datos || usuariosRes || []);
            setProductos(productosRes?.datos || productosRes || []);
            setColores(coloresRes?.datos || coloresRes || []);
            setTallas(tallasRes?.datos || tallasRes || []);
            setTelas(telasRes || []);
            setTecnicas(tecnicasRes || []);
            setPartes(partesRes || []);
        } catch (error) {
            console.error("Error al cargar catálogos:", error);
            Swal.fire("Error", "No se pudieron cargar los catálogos", "error");
        }
    };

    // ==========================================
    // SELECCIONAR PRODUCTO Y CARGAR VARIANTES
    // ==========================================
    const handleSeleccionarProducto = async (productoID) => {
        const producto = productos.find(p => p.ProductoID === parseInt(productoID));
        setProductoSeleccionado(producto);

        // Resetear formulario
        limpiarFormularioProducto();

        if (producto) {
            setCargando(true);
            try {
                const response = await getVariantesByProducto(producto.ProductoID);
                const variantes = response.datos || response || [];
                setVariantesDisponibles(variantes);

                // Inicializar cascada con todos los colores disponibles
                const coloresUnicos = [...new Set(variantes.map(v => v.ColorID))];
                setColoresDisponibles(
                    colores.filter(c => coloresUnicos.includes(c.ColorID))
                );
                setTallasDisponibles([]);
                setTelasDisponibles([]);

                if (variantes.length === 0) {
                    Swal.fire({
                        icon: 'warning',
                        title: 'Sin variantes',
                        text: 'Este producto no tiene variantes en inventario.',
                        confirmButtonText: 'Entendido'
                    });
                }
            } catch (error) {
                console.error("Error al cargar variantes:", error);
                Swal.fire("Error", "No se pudieron cargar las variantes", "error");
                setVariantesDisponibles([]);
            } finally {
                setCargando(false);
            }
        }
    };

    // ==========================================
    // CASCADA: SELECCIONAR COLOR
    // ==========================================
    const handleSeleccionarColor = (nuevoColorID) => {
        setColorID(nuevoColorID);
        setTallaID("");
        setTelaID("");

        if (!nuevoColorID) {
            setTallasDisponibles([]);
            setTelasDisponibles([]);
            return;
        }

        const variantesConEsteColor = variantesDisponibles.filter(
            v => v.ColorID === parseInt(nuevoColorID)
        );

        const tallasUniquePorColor = [...new Set(
            variantesConEsteColor.map(v => v.TallaID)
        )];

        setTallasDisponibles(
            tallas.filter(t => tallasUniquePorColor.includes(t.TallaID))
        );
        setTelasDisponibles([]);
    };

    // ==========================================
    // CASCADA: SELECCIONAR TALLA
    // ==========================================
    const handleSeleccionarTalla = (nuevoTallaID) => {
        setTallaID(nuevoTallaID);
        setTelaID("");

        if (!nuevoTallaID || !colorID) {
            setTelasDisponibles([]);
            return;
        }

        const variantesConColorYTalla = variantesDisponibles.filter(
            v => v.ColorID === parseInt(colorID) &&
                v.TallaID === parseInt(nuevoTallaID)
        );

        const telasUniquePorColorYTalla = [...new Set(
            variantesConColorYTalla.map(v => v.TelaID).filter(Boolean)
        )];

        setTelasDisponibles(
            telas.filter(t => telasUniquePorColorYTalla.includes(t.InsumoID))
        );
    };

    // ==========================================
    // VALIDACIÓN DE STOCK EN TIEMPO REAL
    // ==========================================
    useEffect(() => {
        validarStockTiempoReal();
    }, [colorID, tallaID, telaID, cantidad, traePrenda, variantesDisponibles]);

    const validarStockTiempoReal = () => {
        if (traePrenda) {
            setValidacionStock({
                valido: true,
                mensaje: "Cliente trae prenda propia",
                cargando: false
            });
            return;
        }

        if (!productoSeleccionado) {
            setValidacionStock({
                valido: false,
                mensaje: "",
                cargando: false
            });
            return;
        }

        if (!colorID || !tallaID || !telaID) {
            setValidacionStock({
                valido: false,
                mensaje: "Selecciona color, talla y tipo de tela",
                cargando: false
            });
            return;
        }

        const varianteEncontrada = variantesDisponibles.find(v =>
            v.ColorID === parseInt(colorID) &&
            v.TallaID === parseInt(tallaID) &&
            v.TelaID === parseInt(telaID) &&
            v.Estado
        );

        if (!varianteEncontrada) {
            setValidacionStock({
                valido: false,
                mensaje: "Esta combinación no existe en inventario",
                cargando: false
            });
            return;
        }

        const stockDisponible = varianteEncontrada.Stock || 0;
        const cantidadSolicitada = parseInt(cantidad) || 0;

        if (stockDisponible < cantidadSolicitada) {
            setValidacionStock({
                valido: false,
                mensaje: `Stock insuficiente (Disponible: ${stockDisponible})`,
                cargando: false
            });
        } else {
            setValidacionStock({
                valido: true,
                mensaje: `Stock disponible: ${stockDisponible} unidades`,
                cargando: false
            });
        }
    };

    // ==========================================
    // CALCULAR PRECIOS DEL PRODUCTO ACTUAL
    // ==========================================
    const calcularPrecios = () => {
        if (!productoSeleccionado) {
            return {
                precioBase: 0,
                precioTalla: 0,
                precioTela: 0,
                precioUnitario: 0,
                subtotal: 0,
                cantidad: 1
            };
        }

        const cantidadNum = parseInt(cantidad) || 1;

        if (traePrenda) {
            const precioBase = parseFloat(productoSeleccionado.PrecioBase) || 0;
            return {
                precioBase,
                precioTalla: 0,
                precioTela: 0,
                precioUnitario: precioBase,
                subtotal: precioBase * cantidadNum,
                cantidad: cantidadNum
            };
        }

        const precioBase = parseFloat(productoSeleccionado.PrecioBase) || 0;
        const talla = tallas.find(t => t.TallaID === parseInt(tallaID));
        const tela = telas.find(t => t.InsumoID === parseInt(telaID));

        const precioTalla = talla ? (parseFloat(talla.Precio) || 0) : 0;
        const precioTela = tela ? (parseFloat(tela.PrecioTela) || 0) : 0;

        const precioUnitario = precioBase + precioTalla + precioTela;
        const subtotal = precioUnitario * cantidadNum;

        return {
            precioBase,
            precioTalla,
            precioTela,
            precioUnitario,
            subtotal,
            cantidad: cantidadNum
        };
    };

    const precios = calcularPrecios();

    // ==========================================
    // AGREGAR DISEÑO AL PRODUCTO ACTUAL
    // ==========================================
    const handleAgregarDiseno = () => {
        if (!tecnicaID || !parteID) {
            Swal.fire("Atención", "Selecciona técnica y parte", "warning");
            return;
        }

        const tecnica = tecnicas.find(t => t.TecnicaID === parseInt(tecnicaID));
        const parte = partes.find(p => p.ParteID === parseInt(parteID));

        setDisenos([...disenos, {
            id: Date.now(),
            TecnicaID: parseInt(tecnicaID),
            TecnicaNombre: tecnica?.Nombre,
            ParteID: parseInt(parteID),
            ParteNombre: parte?.Nombre,
            SubparteDescripcion: subparteDescripcion,
            Archivo: archivoDiseno,
            ImagenNombre: archivoDiseno?.name || "Sin archivo",
            Observaciones: observacionDiseno
        }]);

        // Limpiar campos de diseño
        setTecnicaID("");
        setParteID("");
        setSubparteDescripcion("");
        setArchivoDiseno(null);
        setObservacionDiseno("");
    };

    const handleEliminarDiseno = (id) => {
        setDisenos(disenos.filter(d => d.id !== id));
    };

    // ==========================================
    // LIMPIAR FORMULARIO DE PRODUCTO
    // ==========================================
    const limpiarFormularioProducto = () => {
        setCantidad(1);
        setColorID("");
        setTallaID("");
        setTelaID("");
        setTraePrenda(false);
        setPrendaDescripcion("");
        setDisenos([]);
        setValidacionStock({ valido: false, mensaje: "", cargando: false });
        setTecnicaID("");
        setParteID("");
        setSubparteDescripcion("");
        setArchivoDiseno(null);
        setObservacionDiseno("");
        setEditandoIndex(null);
    };

    // ==========================================
    // AGREGAR PRODUCTO AL CARRITO
    // ==========================================
    const handleAgregarProductoAlCarrito = () => {
        if (!productoSeleccionado) {
            Swal.fire("Atención", "Selecciona un producto", "warning");
            return;
        }

        if (!traePrenda && !validacionStock.valido) {
            Swal.fire({
                icon: "error",
                title: "Validación de stock",
                text: validacionStock.mensaje || "No se puede agregar el producto",
                confirmButtonColor: "#d33"
            });
            return;
        }

        if (traePrenda && !prendaDescripcion.trim()) {
            Swal.fire("Atención", "Describe la prenda que traerá el cliente", "warning");
            return;
        }

        // Crear objeto del producto para el carrito
        const productoParaCarrito = {
            id: editandoIndex !== null ? carritoProductos[editandoIndex].id : Date.now(),
            ProductoID: productoSeleccionado.ProductoID,
            ProductoNombre: productoSeleccionado.Nombre,
            ProductoImagen: productoSeleccionado.ImagenProducto,
            Cantidad: parseInt(cantidad),
            TraePrenda: traePrenda,
            PrendaDescripcion: traePrenda ? prendaDescripcion : "",

            // Datos de variante
            ColorID: !traePrenda ? parseInt(colorID) : null,
            ColorNombre: !traePrenda ? colores.find(c => c.ColorID === parseInt(colorID))?.Nombre : null,
            TallaID: !traePrenda ? parseInt(tallaID) : null,
            TallaNombre: !traePrenda ? tallas.find(t => t.TallaID === parseInt(tallaID))?.Nombre : null,
            TelaID: !traePrenda ? parseInt(telaID) : null,
            TelaNombre: !traePrenda ? telas.find(t => t.InsumoID === parseInt(telaID))?.Nombre : null,

            // Precios
            ...precios,

            // Diseños (OPCIONAL - puede estar vacío)
            disenos: [...disenos]
        };

        if (editandoIndex !== null) {
            // MODO EDICIÓN: Reemplazar producto existente
            const nuevoCarrito = [...carritoProductos];
            nuevoCarrito[editandoIndex] = productoParaCarrito;
            setCarritoProductos(nuevoCarrito);

            Swal.fire({
                icon: "success",
                title: "Producto actualizado",
                toast: true,
                position: "top-end",
                showConfirmButton: false,
                timer: 2000
            });
        } else {
            // MODO AGREGAR: Añadir nuevo producto
            setCarritoProductos([...carritoProductos, productoParaCarrito]);

            Swal.fire({
                icon: "success",
                title: "Producto agregado al carrito",
                toast: true,
                position: "top-end",
                showConfirmButton: false,
                timer: 2000
            });
        }

        // Limpiar formulario y resetear producto
        setProductoSeleccionado(null);
        limpiarFormularioProducto();
        setVariantesDisponibles([]);
        setColoresDisponibles([]);
        setTallasDisponibles([]);
        setTelasDisponibles([]);
    };

    // ==========================================
    // EDITAR PRODUCTO DEL CARRITO
    // ==========================================
    const handleEditarProductoCarrito = async (index) => {
        const producto = carritoProductos[index];

        // Cargar el producto en el formulario
        const productoCompleto = productos.find(p => p.ProductoID === producto.ProductoID);
        setProductoSeleccionado(productoCompleto);

        // Cargar variantes
        setCargando(true);
        try {
            const response = await getVariantesByProducto(producto.ProductoID);
            const variantes = response.datos || response || [];
            setVariantesDisponibles(variantes);

            const coloresUnicos = [...new Set(variantes.map(v => v.ColorID))];
            setColoresDisponibles(colores.filter(c => coloresUnicos.includes(c.ColorID)));
        } catch (error) {
            console.error("Error al cargar variantes:", error);
        } finally {
            setCargando(false);
        }

        // Cargar datos del producto
        setCantidad(producto.Cantidad);
        setTraePrenda(producto.TraePrenda);
        setPrendaDescripcion(producto.PrendaDescripcion || "");
        setDisenos(producto.disenos || []);

        if (!producto.TraePrenda) {
            setColorID(producto.ColorID?.toString() || "");
            setTallaID(producto.TallaID?.toString() || "");
            setTelaID(producto.TelaID?.toString() || "");

            // Recargar cascadas
            handleSeleccionarColor(producto.ColorID?.toString() || "");
            setTimeout(() => {
                handleSeleccionarTalla(producto.TallaID?.toString() || "");
            }, 100);
        }

        setEditandoIndex(index);

        // Scroll al formulario
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // ==========================================
    // ELIMINAR PRODUCTO DEL CARRITO
    // ==========================================
    const handleEliminarProductoCarrito = (index) => {
        Swal.fire({
            title: "¿Eliminar producto?",
            text: "Se quitará del carrito",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar"
        }).then((result) => {
            if (result.isConfirmed) {
                setCarritoProductos(carritoProductos.filter((_, i) => i !== index));

                Swal.fire({
                    icon: "success",
                    title: "Producto eliminado",
                    toast: true,
                    position: "top-end",
                    showConfirmButton: false,
                    timer: 2000
                });
            }
        });
    };

    // ==========================================
    // CALCULAR TOTAL DEL CARRITO
    // ==========================================
    const calcularTotalCarrito = () => {
        return carritoProductos.reduce((total, prod) => total + prod.subtotal, 0);
    };

    // ==========================================
    // ENVIAR COTIZACIÓN COMPLETA
    // ==========================================
    const handleEnviarCotizacion = async () => {
        if (!documentoID) {
            Swal.fire("Atención", "Selecciona un cliente", "warning");
            return;
        }

        if (carritoProductos.length === 0) {
            Swal.fire("Atención", "Agrega al menos un producto al carrito", "warning");
            return;
        }

        // Confirmar envío
        const confirmacion = await Swal.fire({
            title: "¿Crear cotización?",
            html: `
            <p><strong>Cliente:</strong> ${usuarios.find(u => u.DocumentoID === parseInt(documentoID))?.Nombre}</p>
            <p><strong>Productos:</strong> ${carritoProductos.length}</p>
            <p><strong>Total:</strong> $${calcularTotalCarrito().toLocaleString()}</p>
        `,
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#28a745",
            cancelButtonColor: "#6c757d",
            confirmButtonText: "Sí, crear",
            cancelButtonText: "Revisar"
        });

        if (!confirmacion.isConfirmed) return;

        // CERRAR EL MODAL INMEDIATAMENTE
        if (onClose) onClose();

        // Esperar a que el modal se cierre visualmente
        await new Promise(resolve => setTimeout(resolve, 300));

        setCargando(true);
        try {
            const detalles = carritoProductos.map(prod => ({
                ProductoID: prod.ProductoID,
                Cantidad: prod.Cantidad,
                TraePrenda: prod.TraePrenda,
                PrendaDescripcion: prod.PrendaDescripcion || "",
                tallas: !prod.TraePrenda ? [{ TallaID: prod.TallaID, Cantidad: prod.Cantidad, PrecioTalla: prod.precioTalla }] : [],
                colores: !prod.TraePrenda ? [{ ColorID: prod.ColorID, Cantidad: prod.Cantidad }] : [],
                insumos: !prod.TraePrenda ? [{ InsumoID: prod.TelaID, CantidadRequerida: prod.Cantidad }] : [],
                tecnicas: prod.disenos?.length > 0 ? prod.disenos.map(dis => ({
                    TecnicaID: dis.TecnicaID,
                    ParteID: dis.ParteID,
                    ImagenDiseño: dis.ImagenNombre,
                    Observaciones: `${dis.SubparteDescripcion ? 'Subparte: ' + dis.SubparteDescripcion + ' - ' : ''}${dis.Observaciones}`,
                    CostoTecnica: 0
                })) : []
            }));

            await createCotizacionCompleta({
                DocumentoID: parseInt(documentoID),
                FechaCotizacion: new Date().toISOString(),
                ValorTotal: calcularTotalCarrito(),
                EstadoID: 1,
                detalles
            });

            await Swal.fire({
                icon: "success",
                title: "¡Cotización creada!",
                timer: 2000,
                showConfirmButton: false
            });

            if (onActualizar) await onActualizar();

        } catch (error) {
            console.error("❌ ERROR:", error);
            await Swal.fire({
                icon: "error",
                title: "Error al crear cotización",
                text: error.response?.data?.message || error.message,
                confirmButtonColor: "#d33"
            });
        } finally {
            setCargando(false);
        }
    };

    // ==========================================
    // VALIDAR SI SE PUEDE AGREGAR AL CARRITO
    // ==========================================
    const puedeAgregarProducto = () => {
        if (!productoSeleccionado) return false;

        // Si trae prenda propia
        if (traePrenda) {
            return prendaDescripcion.trim().length > 0;
        }

        // Si NO trae prenda: validar stock y campos básicos
        return validacionStock.valido &&
            colorID &&
            tallaID &&
            telaID &&
            cantidad > 0;
    };

    // ==========================================
    // RENDER
    // ==========================================
    return (
        <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            overflow: "auto",
            padding: "20px"
        }}>
            <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                maxWidth: '1400px',
                margin: '0 auto',
                boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
            }}>
                {/* HEADER */}
                <div style={{
                    background: 'linear-gradient(90deg, #1976d2 60%, #1976d2 100%)',
                    color: 'white',
                    padding: '20px 30px',
                    borderRadius: '12px 12px 0 0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Nueva Cotización Múltiple</h2>
                        <p style={{ margin: '5px 0 0', fontSize: '0.9rem', opacity: 0.9 }}>
                            Agrega múltiples productos a la cotización
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            backgroundColor: 'transparent',
                            border: '2px solid white',
                            color: 'white',
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            fontSize: '1.2rem',
                            fontWeight: 'bold'
                        }}
                    >
                        ×
                    </button>
                </div>

                <div style={{ padding: '30px' }}>
                    {/* SELECCIÓN DE CLIENTE */}
                    <div className="card shadow-sm mb-4">
                        <div className="card-header bg-dark text-white">
                            <h6 className="mb-0">
                                <FaShoppingCart className="me-2" />
                                Cliente de la Cotización
                            </h6>
                        </div>
                        <div className="card-body">
                            <select
                                className="form-select form-select-lg"
                                value={documentoID}
                                onChange={(e) => setDocumentoID(e.target.value)}
                                required
                            >
                                <option value="">Seleccionar cliente...</option>
                                {usuarios.map(u => (
                                    <option key={u.DocumentoID} value={u.DocumentoID}>
                                        {u.Nombre} - CC: {u.DocumentoID}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="row">
                        {/* COLUMNA IZQUIERDA: FORMULARIO DE PRODUCTO */}
                        <div className="col-lg-8">
                            <div className="card shadow-sm mb-3">
                                <div className="card-header bg-primary text-white">
                                    <h6 className="mb-0">
                                        {editandoIndex !== null ? (
                                            <>
                                                <FaEdit className="me-2" />
                                                Editando Producto
                                            </>
                                        ) : (
                                            <>
                                                <FaPlus className="me-2" />
                                                Agregar Producto
                                            </>
                                        )}
                                    </h6>
                                </div>
                                <div className="card-body">
                                    {/* Selector de producto */}
                                    <div className="mb-3">
                                        <label className="form-label fw-medium">Producto *</label>
                                        <select
                                            className="form-select"
                                            value={productoSeleccionado?.ProductoID || ""}
                                            onChange={(e) => handleSeleccionarProducto(e.target.value)}
                                            required
                                        >
                                            <option value="">Seleccionar producto...</option>
                                            {productos.map(p => (
                                                <option key={p.ProductoID} value={p.ProductoID}>
                                                    {p.Nombre}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Vista previa del producto */}
                                    {productoSeleccionado && (
                                        <div className="text-center mb-3 p-3 rounded" style={{ backgroundColor: '#f8f9fa' }}>
                                            <img
                                                src={productoSeleccionado.ImagenProducto || "https://via.placeholder.com/200"}
                                                alt={productoSeleccionado.Nombre}
                                                style={{
                                                    maxWidth: '200px',
                                                    maxHeight: '200px',
                                                    borderRadius: '8px',
                                                    objectFit: 'contain'
                                                }}
                                            />
                                            <h6 className="mt-2 mb-0">{productoSeleccionado.Nombre}</h6>
                                        </div>
                                    )}

                                    {productoSeleccionado && (
                                        <>
                                            {/* Tipo de prenda */}
                                            <div className="card bg-light mb-3">
                                                <div className="card-body">
                                                    <div className="form-check form-switch mb-2">
                                                        <input
                                                            type="checkbox"
                                                            className="form-check-input"
                                                            id="traePrenda"
                                                            checked={traePrenda}
                                                            onChange={(e) => {
                                                                setTraePrenda(e.target.checked);
                                                                if (e.target.checked) {
                                                                    setColorID("");
                                                                    setTallaID("");
                                                                    setTelaID("");
                                                                } else {
                                                                    setPrendaDescripcion("");
                                                                }
                                                            }}
                                                        />
                                                        <label className="form-check-label fw-medium" htmlFor="traePrenda">
                                                            El cliente trae su propia prenda
                                                        </label>
                                                    </div>
                                                    {traePrenda && (
                                                        <textarea
                                                            className="form-control"
                                                            rows="2"
                                                            value={prendaDescripcion}
                                                            onChange={(e) => setPrendaDescripcion(e.target.value)}
                                                            placeholder="Describe la prenda..."
                                                            required={traePrenda}
                                                        />
                                                    )}
                                                </div>
                                            </div>

                                            {/* Características en cascada */}
                                            {!traePrenda && (
                                                <div className="card mb-3">
                                                    <div className="card-header bg-light">
                                                        <h6 className="mb-0">Características del Producto</h6>
                                                    </div>
                                                    <div className="card-body">
                                                        <div className="row g-3">
                                                            <div className="col-md-4">
                                                                <label className="form-label">Color *</label>
                                                                <select
                                                                    className="form-select"
                                                                    value={colorID}
                                                                    onChange={(e) => handleSeleccionarColor(e.target.value)}
                                                                    required
                                                                >
                                                                    <option value="">Seleccionar...</option>
                                                                    {coloresDisponibles.map(c => (
                                                                        <option key={c.ColorID} value={c.ColorID}>
                                                                            {c.Nombre}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                            <div className="col-md-4">
                                                                <label className="form-label">Talla *</label>
                                                                <select
                                                                    className="form-select"
                                                                    value={tallaID}
                                                                    onChange={(e) => handleSeleccionarTalla(e.target.value)}
                                                                    required
                                                                    disabled={!colorID}
                                                                >
                                                                    <option value="">Seleccionar...</option>
                                                                    {tallasDisponibles.map(t => (
                                                                        <option key={t.TallaID} value={t.TallaID}>
                                                                            {t.Nombre} - ${t.Precio?.toLocaleString()}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                {!colorID && (
                                                                    <small className="text-muted">
                                                                        Selecciona un color primero
                                                                    </small>
                                                                )}
                                                            </div>
                                                            <div className="col-md-4">
                                                                <label className="form-label">Cantidad *</label>
                                                                <input
                                                                    type="number"
                                                                    className="form-control"
                                                                    min="1"
                                                                    value={cantidad}
                                                                    onChange={(e) => setCantidad(e.target.value)}
                                                                    required
                                                                />
                                                            </div>
                                                            <div className="col-md-12">
                                                                <label className="form-label">Tipo de Tela *</label>
                                                                <select
                                                                    className="form-select"
                                                                    value={telaID}
                                                                    onChange={(e) => setTelaID(e.target.value)}
                                                                    required
                                                                    disabled={!tallaID}
                                                                >
                                                                    <option value="">Seleccionar...</option>
                                                                    {telasDisponibles.map(t => (
                                                                        <option key={t.InsumoID} value={t.InsumoID}>
                                                                            {t.Nombre} - +${t.PrecioTela?.toLocaleString()}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                {!tallaID && (
                                                                    <small className="text-muted">
                                                                        Selecciona color y talla primero
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Validación de stock */}
                                                        {productoSeleccionado && !traePrenda && (
                                                            <div className={`alert mt-3 mb-0 ${validacionStock.valido ? 'alert-success' : 'alert-danger'}`}>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    {validacionStock.valido ? (
                                                                        <FaCheckCircle size={18} />
                                                                    ) : (
                                                                        <FaExclamationTriangle size={18} />
                                                                    )}
                                                                    <small>
                                                                        {validacionStock.mensaje || "Completa la selección"}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Resumen de precios */}
                                            <div className="card mb-3 border-primary">
                                                <div className="card-header bg-primary bg-opacity-10">
                                                    <h6 className="mb-0 text-primary">Precios</h6>
                                                </div>
                                                <div className="card-body">
                                                    <div className="d-flex justify-content-between mb-2">
                                                        <span>Precio base:</span>
                                                        <strong>${precios.precioBase.toLocaleString()}</strong>
                                                    </div>
                                                    {!traePrenda && (
                                                        <>
                                                            <div className="d-flex justify-content-between mb-2">
                                                                <span>+ Precio talla:</span>
                                                                <strong>${precios.precioTalla.toLocaleString()}</strong>
                                                            </div>
                                                            <div className="d-flex justify-content-between mb-2">
                                                                <span>+ Precio tela:</span>
                                                                <strong>${precios.precioTela.toLocaleString()}</strong>
                                                            </div>
                                                        </>
                                                    )}
                                                    <hr />
                                                    <div className="d-flex justify-content-between mb-2">
                                                        <span className="fw-medium">Precio unitario:</span>
                                                        <strong className="text-primary">
                                                            ${precios.precioUnitario.toLocaleString()}
                                                        </strong>
                                                    </div>
                                                    <div className="d-flex justify-content-between mb-2">
                                                        <span>Cantidad:</span>
                                                        <strong>x {precios.cantidad}</strong>
                                                    </div>
                                                    <hr />
                                                    <div className="d-flex justify-content-between">
                                                        <span className="fw-bold">Subtotal:</span>
                                                        <strong className="text-success" style={{ fontSize: '1.2rem' }}>
                                                            ${precios.subtotal.toLocaleString()}
                                                        </strong>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Diseños personalizados */}
                                            <div className="card mb-3">
                                                <div className="card-body">
                                                    <h6 className="fw-bold mb-3">
                                                        Diseños Personalizados (Opcional)
                                                        <small className="text-muted ms-2" style={{ fontSize: '0.75rem', fontWeight: 'normal' }}>
                                                            Puedes crear cotizaciones sin diseños
                                                        </small>
                                                    </h6>

                                                    <div className="p-3 rounded mb-3" style={{ backgroundColor: '#f8f9fa', border: '2px dashed #dee2e6' }}>
                                                        <h6 className="mb-3">Nuevo Diseño</h6>

                                                        <div className="row g-3 mb-3">
                                                            <div className="col-md-6">
                                                                <label className="form-label fw-medium">Técnica</label>
                                                                <select className="form-select" value={tecnicaID} onChange={(e) => setTecnicaID(e.target.value)}>
                                                                    <option value="">Seleccionar...</option>
                                                                    {tecnicas.map(t => (
                                                                        <option key={t.TecnicaID} value={t.TecnicaID}>
                                                                            {t.Nombre}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            <div className="col-md-6">
                                                                <label className="form-label fw-medium">Parte de la prenda</label>
                                                                <select className="form-select" value={parteID} onChange={(e) => setParteID(e.target.value)}>
                                                                    <option value="">Seleccionar...</option>
                                                                    {partes.map(p => (
                                                                        <option key={p.ParteID} value={p.ParteID}>
                                                                            {p.Nombre}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            <div className="col-md-6">
                                                                <label className="form-label fw-medium">Subparte (opcional)</label>
                                                                <input type="text" className="form-control" value={subparteDescripcion} onChange={(e) => setSubparteDescripcion(e.target.value)} placeholder="Ej: Superior izquierdo" />
                                                            </div>

                                                            <div className="col-md-6">
                                                                <label className="form-label fw-medium">Archivo del diseño</label>
                                                                <input type="file" className="form-control" accept="image/*" onChange={(e) => setArchivoDiseno(e.target.files[0])} />
                                                                {archivoDiseno && (
                                                                    <small className="text-success d-block mt-1">
                                                                        Archivo cargado: {archivoDiseno.name}
                                                                    </small>
                                                                )}
                                                            </div>

                                                            <div className="col-md-12">
                                                                <label className="form-label fw-medium">Observaciones</label>
                                                                <textarea className="form-control" rows="2" value={observacionDiseno} onChange={(e) => setObservacionDiseno(e.target.value)} placeholder="Ej: Logo azul, tamaño 10x10 cm" />
                                                            </div>
                                                        </div>

                                                        <button type="button" className="btn btn-success btn-sm" onClick={handleAgregarDiseno}>
                                                            <FaPlus className="me-1" />
                                                            Agregar diseño
                                                        </button>
                                                    </div>

                                                    {disenos.length > 0 ? (
                                                        <table className="table table-sm table-striped table-bordered">
                                                            <thead className="table-light">
                                                                <tr>
                                                                    <th>Técnica</th>
                                                                    <th>Parte</th>
                                                                    <th>Subparte</th>
                                                                    <th>Archivo</th>
                                                                    <th>Acción</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {disenos.map(d => (
                                                                    <tr key={d.id}>
                                                                        <td>{d.TecnicaNombre}</td>
                                                                        <td>{d.ParteNombre}</td>
                                                                        <td>{d.SubparteDescripcion || "—"}</td>
                                                                        <td>{d.Archivo ? d.Archivo.name : "Sin archivo"}</td>
                                                                        <td className="text-center">
                                                                            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleEliminarDiseno(d.id)}>
                                                                                <FaTrash />
                                                                            </button>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    ) : (
                                                        <div className="alert alert-info mb-0">
                                                            <small>
                                                                No hay diseños agregados.
                                                                <strong className="ms-1">Puedes agregar el producto sin diseños.</strong>
                                                            </small>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Botón agregar al carrito */}
                                            <div className="d-grid">
                                                <button
                                                    type="button"
                                                    className={`btn ${editandoIndex !== null ? 'btn-warning' : 'btn-primary'} btn-lg`}
                                                    onClick={handleAgregarProductoAlCarrito}
                                                    disabled={!puedeAgregarProducto()}
                                                >
                                                    {editandoIndex !== null ? (
                                                        <>
                                                            <FaEdit className="me-2" />
                                                            Actualizar Producto
                                                        </>
                                                    ) : (
                                                        <>
                                                            <FaShoppingCart className="me-2" />
                                                            Agregar al Carrito
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* COLUMNA DERECHA: CARRITO */}
                        <div className="col-lg-4">
                            <div className="sticky-top" style={{ top: '20px' }}>
                                <div className="card shadow-sm">
                                    <div className="card-header bg-success text-white">
                                        <h6 className="mb-0">
                                            <FaShoppingCart className="me-2" />
                                            Carrito ({carritoProductos.length})
                                        </h6>
                                    </div>
                                    <div className="card-body" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                                        {carritoProductos.length === 0 ? (
                                            <div className="alert alert-info mb-0 text-center">
                                                <FaShoppingCart size={40} className="mb-2 opacity-50" />
                                                <p className="mb-0">
                                                    <small>No hay productos en el carrito</small>
                                                </p>
                                            </div>
                                        ) : (
                                            <>
                                                {carritoProductos.map((prod, index) => (
                                                    <div
                                                        key={prod.id}
                                                        className="card mb-2"
                                                        style={{
                                                            border: editandoIndex === index ? '2px solid #ffc107' : '1px solid #dee2e6'
                                                        }}
                                                    >
                                                        <div className="card-body p-2">
                                                            <div className="d-flex align-items-start gap-2">
                                                                <img
                                                                    src={prod.ProductoImagen || "https://via.placeholder.com/60"}
                                                                    alt={prod.ProductoNombre}
                                                                    style={{
                                                                        width: '60px',
                                                                        height: '60px',
                                                                        objectFit: 'contain',
                                                                        borderRadius: '4px'
                                                                    }}
                                                                />
                                                                <div className="flex-grow-1">
                                                                    <h6 className="mb-1" style={{ fontSize: '0.9rem' }}>
                                                                        {prod.ProductoNombre}
                                                                    </h6>
                                                                    {prod.TraePrenda ? (
                                                                        <small className="text-muted d-block mb-1">
                                                                            Prenda propia
                                                                        </small>
                                                                    ) : (
                                                                        <small className="text-muted d-block mb-1">
                                                                            {prod.ColorNombre} | {prod.TallaNombre} | {prod.TelaNombre}
                                                                        </small>
                                                                    )}
                                                                    <small className="text-muted d-block mb-1">
                                                                        Cantidad: <strong>{prod.Cantidad}</strong>
                                                                    </small>
                                                                    {prod.disenos && prod.disenos.length > 0 ? (
                                                                        <small className="badge bg-warning text-dark">
                                                                            {prod.disenos.length} diseño(s)
                                                                        </small>
                                                                    ) : (
                                                                        <small className="badge bg-secondary">
                                                                            Sin diseños
                                                                        </small>
                                                                    )}
                                                                    <div className="mt-2">
                                                                        <strong className="text-success">
                                                                            ${prod.subtotal.toLocaleString()}
                                                                        </strong>
                                                                    </div>
                                                                </div>
                                                                <div className="d-flex flex-column gap-1">
                                                                    <button
                                                                        className="btn btn-outline-warning btn-sm"
                                                                        onClick={() => handleEditarProductoCarrito(index)}
                                                                        title="Editar"
                                                                    >
                                                                        <FaEdit />
                                                                    </button>
                                                                    <button
                                                                        className="btn btn-outline-danger btn-sm"
                                                                        onClick={() => handleEliminarProductoCarrito(index)}
                                                                        title="Eliminar"
                                                                    >
                                                                        <FaTrash />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}

                                                <hr />

                                                <div className="d-flex justify-content-between align-items-center mb-3">
                                                    <span className="fw-bold">TOTAL:</span>
                                                    <strong className="text-success" style={{ fontSize: '1.5rem' }}>
                                                        ${calcularTotalCarrito().toLocaleString()}
                                                    </strong>
                                                </div>

                                                <div className="d-grid gap-2">
                                                    <button
                                                        type="button"
                                                        className="btn btn-success btn-lg"
                                                        onClick={handleEnviarCotizacion}
                                                        disabled={cargando || !documentoID}
                                                    >
                                                        {cargando ? "Enviando..." : "Crear Cotización Completa"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary"
                                                        onClick={onClose}
                                                        disabled={cargando}
                                                    >
                                                        Cancelar
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FormularioCotizacion;