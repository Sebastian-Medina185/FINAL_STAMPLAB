// src/pages/Usuarios.jsx
import { useState, useEffect } from "react";
import { FaPlusCircle, FaEye, FaEdit, FaTrash } from "react-icons/fa";
import UsuariosForm from "./formularios_dash/usuarios";
import { getUsuarios, deleteUsuario } from "../Services/api-usuarios/usuarios";
import { Modal } from "react-bootstrap";
import Swal from 'sweetalert2';

const Usuarios = () => {
    const [showForm, setShowForm] = useState(false);
    const [usuarios, setUsuarios] = useState([]);
    const [selectedUsuario, setSelectedUsuario] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    // Toast configuración
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        }
    });

    // Cargar usuarios al montar el componente
    useEffect(() => {
        loadUsuarios();
    }, []);

    // Función para cargar todos los usuarios
    const loadUsuarios = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await getUsuarios();
            if (response) {
                setUsuarios(response);
            } else {
                setError(response.mensaje || "Error al cargar usuarios");
            }
        } catch (error) {
            console.error("Error al cargar usuarios:", error);
            setError("Error de conexión al servidor");
        } finally {
            setLoading(false);
        }
    };

    // Función para abrir formulario de agregar
    const handleAgregar = () => {
        setSelectedUsuario(null);
        setShowForm(true);
    };

    // Función para abrir formulario de editar
    const handleEditar = (usuario) => {
        setSelectedUsuario(usuario);
        setShowForm(true);
    };

    // Función para cerrar formulario
    const handleCloseForm = () => {
        setShowForm(false);
        setSelectedUsuario(null);
    };

    // Función para manejar guardado exitoso
    const handleSaveSuccess = async () => {
        await loadUsuarios();
        handleCloseForm();
    };

    // Función para eliminar usuario
    const handleEliminar = async (documentoID) => {
        try {
            setLoading(true);

            const cotizacionesResponse = await fetch(
                `http://localhost:3000/api/cotizaciones/usuario/${documentoID}`
            );
            const cotizaciones = await cotizacionesResponse.json();

            // Validar que no tenga cotizaciones (o que estén todas procesadas/canceladas)
            const cotizacionesActivas = cotizaciones.filter(c => {
                const estadoID = c.EstadoID || c.estado?.EstadoID;
                // Estados que indican actividad: 1=Pendiente, 2=Aprobada
                return estadoID === 1 || estadoID === 2;
            });

            if (cotizacionesActivas.length > 0) {
                await Swal.fire({
                    icon: 'warning',
                    title: 'No se puede eliminar',
                    html: `
                    <div style="text-align: left; padding: 10px;">
                        <p>Este usuario tiene <strong>${cotizacionesActivas.length} cotización(es) activa(s)</strong></p>
                        <hr style="margin: 15px 0;">
                        <p><strong>Cotizaciones activas:</strong></p>
                        <ul style="margin: 10px 0;">
                            ${cotizacionesActivas.map(c => `
                                <li>Cotización #${c.CotizacionID} - ${c.estado?.Nombre || 'Pendiente'}</li>
                            `).join('')}
                        </ul>
                        <hr style="margin: 15px 0;">
                        <p class="text-muted" style="font-size: 0.9rem;">
                            Solo puedes eliminar usuarios que no tengan cotizaciones pendientes o aprobadas.
                        </p>
                    </div>
                `,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#ffc107'
                });
                setLoading(false);
                return;
            }

            
            const ventasResponse = await fetch(`http://localhost:3000/api/ventas`);
            const todasLasVentas = await ventasResponse.json();

            // Filtrar ventas de este usuario
            const ventasUsuario = todasLasVentas.filter(v =>
                v.DocumentoID === documentoID
            );

            // Validar que no tenga ventas activas (estados diferentes de Cancelada)
            const ventasActivas = ventasUsuario.filter(v => {
                const estadoID = v.EstadoID;
                // Estado 11 = Cancelada (puedes ajustar según tu sistema)
                return estadoID !== 11; // Cualquier estado que NO sea cancelada
            });

            if (ventasActivas.length > 0) {
                await Swal.fire({
                    icon: 'warning',
                    title: 'No se puede eliminar',
                    html: `
                    <div style="text-align: left; padding: 10px;">
                        <p>Este usuario tiene <strong>${ventasActivas.length} venta(s) registrada(s)</strong></p>
                        <hr style="margin: 15px 0;">
                        <p><strong>Ventas registradas:</strong></p>
                        <ul style="margin: 10px 0;">
                            ${ventasActivas.slice(0, 5).map(v => `
                                <li>Venta #${v.VentaID} - $${(v.Total || 0).toLocaleString()}</li>
                            `).join('')}
                            ${ventasActivas.length > 5 ? `<li>... y ${ventasActivas.length - 5} más</li>` : ''}
                        </ul>
                        <hr style="margin: 15px 0;">
                        <p class="text-muted" style="font-size: 0.9rem;">
                            Solo puedes eliminar usuarios que no hayan realizado ninguna venta.
                        </p>
                    </div>
                `,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#ffc107'
                });
                setLoading(false);
                return;
            }


            const result = await Swal.fire({
                title: '¿Está seguro?',
                html: `
                <div style="text-align: left; padding: 10px;">
                    <p>Está a punto de eliminar el usuario:</p>
                    <div style="background-color: #f8f9fa; padding: 10px; border-radius: 6px; margin: 10px 0;">
                        <p style="margin: 5px 0;"><strong>Documento:</strong> ${documentoID}</p>
                    </div>
                    <hr style="margin: 15px 0;">
                    <p class="text-success" style="background-color: #d4edda; padding: 10px; border-radius: 6px;">
                        ✓ Este usuario no tiene cotizaciones activas<br>
                        ✓ Este usuario no tiene ventas registradas
                    </p>
                    <p style="margin-top: 10px; color: #dc3545; font-weight: 600;">
                        Esta acción no se puede deshacer
                    </p>
                </div>
            `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: 'Sí, eliminar',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                const response = await deleteUsuario(documentoID);

                if (response.estado) {
                    await loadUsuarios();

                    Toast.fire({
                        icon: 'success',
                        title: '✅ Usuario eliminado correctamente'
                    });
                } else {
                    throw new Error(response.mensaje || 'Error al eliminar el usuario');
                }
            }
        } catch (error) {
            console.error("Error al eliminar usuario:", error);

            // Manejo de errores específicos
            if (error.response?.status === 400) {
                await Swal.fire({
                    icon: 'error',
                    title: 'No se puede eliminar',
                    text: error.response?.data?.mensaje || 'El usuario tiene registros asociados',
                    confirmButtonColor: '#dc3545'
                });
            } else {
                await Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: error.response?.data?.mensaje || error.message || 'Error al eliminar el usuario',
                    confirmButtonColor: '#dc3545'
                });
            }
        } finally {
            setLoading(false);
        }
    };

    // Función para ver detalles del usuario
    const handleVer = (usuario) => {
        setSelectedUsuario(usuario);
        setShowDetailModal(true);
    };

    // Función para obtener el nombre del rol
    const getRoleName = (usuario) => {
        if (usuario.RolNombre) {
            return usuario.RolNombre;
        }

        // Mapeo de roles por ID si no viene el nombre
        const rolesMap = {
            'AD': 'Administrador',
            'CL': 'Cliente',
            'EM': 'Empleado',
            '1': 'Administrador',
            '2': 'Cliente',
            '3': 'Empleado'
        };

        return rolesMap[usuario.RolID] || usuario.RolID;
    };

    // Si el formulario está abierto, mostrar solo el formulario
    if (showForm) {
        return (
            <UsuariosForm
                onClose={handleCloseForm}
                onSave={handleSaveSuccess}
                usuario={selectedUsuario}
            />
        );
    }

    return (
        <div
            className="d-flex flex-column"
            style={{
                minHeight: "100dvh",
                background: "linear-gradient(135deg, #ffffffff 0%, #fafcff 100%)",
                padding: "20px 30px",
                fontSize: "0.9rem",
            }}
        >
            {/* Encabezado y botón agregar */}
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h1
                    className="fs-5 fw-bold mb-0 text-primary"
                    style={{ letterSpacing: 1 }}
                >
                    Gestión de Usuarios
                </h1>
                <button
                    className="btn btn-sm btn-primary d-flex align-items-center gap-2 shadow-sm"
                    onClick={handleAgregar}
                    disabled={loading}
                >
                    <FaPlusCircle size={18} />
                    Agregar Usuario
                </button>
            </div>

            {/* Mensaje de error */}
            {error && (
                <div className="alert alert-danger d-flex align-items-center" role="alert">
                    <div>
                        {error}
                        <button
                            className="btn btn-sm btn-outline-danger ms-2"
                            onClick={loadUsuarios}
                        >
                            Reintentar
                        </button>
                    </div>
                </div>
            )}

            {/* Tabla con scroll interno */}
            <div className="flex-grow-1" style={{ overflow: "auto", minHeight: 0 }}>
                <div
                    className="table-responsive rounded-4 shadow-sm"
                    style={{ background: "#fff" }}
                >
                    <table className="table table-sm table-hover align-middle mb-0">
                        <thead
                            style={{
                                background: "linear-gradient(90deg, #1976d2 60%, #64b5f6 100%)",
                                color: "#fff",
                                fontSize: "0.85rem",
                            }}
                        >
                            <tr>
                                <th style={{ borderTopLeftRadius: 12, minWidth: 120 }}>Documento</th>
                                <th style={{ minWidth: 150 }}>Nombre</th>
                                <th style={{ minWidth: 180 }}>Correo</th>
                                <th style={{ minWidth: 200 }}>Dirección</th>
                                <th style={{ minWidth: 120 }}>Teléfono</th>
                                <th style={{ minWidth: 100 }}>Rol</th>
                                <th style={{ width: 160, borderTopRightRadius: 12 }}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-5">
                                        <div className="d-flex flex-column align-items-center">
                                            <div className="spinner-border spinner-border-sm text-primary mb-2" role="status">
                                                <span className="visually-hidden">Cargando...</span>
                                            </div>
                                            <span className="text-muted">Cargando usuarios...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-5 text-danger">
                                        <div className="d-flex flex-column align-items-center">
                                            <span className="mb-2">❌ Error al cargar datos</span>
                                            <button
                                                className="btn btn-sm btn-outline-primary"
                                                onClick={loadUsuarios}
                                            >
                                                Reintentar
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : usuarios.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-5">
                                        <div className="d-flex flex-column align-items-center text-muted">
                                            <span className="mb-2">📝 No hay usuarios registrados</span>
                                            <button
                                                className="btn btn-sm btn-primary"
                                                onClick={handleAgregar}
                                            >
                                                Crear primer usuario
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                usuarios.map((usuario) => (
                                    <tr key={usuario.DocumentoID} style={{ borderBottom: "1px solid #e3e8ee" }}>
                                        <td>
                                            <span className="badge bg-light text-dark px-2 py-1 shadow-sm">
                                                {usuario.DocumentoID}
                                            </span>
                                        </td>
                                        <td className="fw-medium">{usuario.Nombre}</td>
                                        <td>
                                            <small className="text-muted">{usuario.Correo}</small>
                                        </td>
                                        <td>
                                            <small className="text-muted">
                                                {(usuario.Direccion || "").length > 40
                                                    ? (usuario.Direccion || "").substring(0, 40) + '...'
                                                    : (usuario.Direccion || "")
                                                }
                                            </small>

                                        </td>
                                        <td>{usuario.Telefono || ""}</td>
                                        <td>
                                            <span className="badge bg-secondary px-2 py-1 shadow-sm">
                                                {getRoleName(usuario)}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="d-flex justify-content-center gap-1">
                                                <button
                                                    className="btn btn-outline-primary btn-sm rounded-circle"
                                                    title="Ver detalles"
                                                    onClick={() => handleVer(usuario)}
                                                >
                                                    <FaEye size={14} />
                                                </button>
                                                <button
                                                    className="btn btn-outline-warning btn-sm rounded-circle"
                                                    title="Editar usuario"
                                                    onClick={() => handleEditar(usuario)}
                                                >
                                                    <FaEdit size={14} />
                                                </button>
                                                <button
                                                    className="btn btn-outline-danger btn-sm rounded-circle"
                                                    title="Eliminar usuario"
                                                    onClick={() => handleEliminar(usuario.DocumentoID)}
                                                >
                                                    <FaTrash size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal de Detalles del Usuario */}
            <Modal
                show={showDetailModal}
                onHide={() => setShowDetailModal(false)}
                centered
                className="fade"
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            >
                <div className="modal-content border-0 shadow" style={{ overflow: 'hidden' }}>
                    {selectedUsuario && (
                        <>
                            {/* Encabezado del Modal */}
                            <div className="modal-header border-0 text-white"
                                style={{
                                    background: 'linear-gradient(135deg, #1976d2 0%, #64b5f6 100%)',
                                    padding: '20px'
                                }}>
                                <div className="d-flex align-items-center">
                                    <div>
                                        <h5 className="modal-title fw-bold mb-1">Detalles del Usuario</h5>
                                        <p className="mb-0 opacity-75" style={{ fontSize: '0.9rem' }}>
                                            Documento: {selectedUsuario.DocumentoID}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    onClick={() => setShowDetailModal(false)}
                                    aria-label="Close"
                                />
                            </div>

                            {/* Cuerpo del Modal */}
                            <div className="modal-body p-4">
                                <div className="row g-1">
                                    {/* Nombre */}
                                    <div className="col-12">
                                        <div className="p-3 rounded-3" style={{ backgroundColor: '#f8f9fa' }}>
                                            <label className="text-muted mb-1 fs-6">Nombre</label>
                                            <h4 className="mb-0 fs-6 fw-normal">{selectedUsuario.Nombre}</h4>
                                        </div>
                                    </div>

                                    {/* Correo */}
                                    <div className="col-12">
                                        <div className="p-3 rounded-3" style={{ backgroundColor: '#f8f9fa' }}>
                                            <label className="text-muted mb-1 fs-6">Correo Electrónico</label>
                                            <h4 className="mb-0 fs-6 fw-normal">{selectedUsuario.Correo}</h4>
                                        </div>
                                    </div>

                                    {/* Dirección */}
                                    <div className="col-12">
                                        <div className="p-3 rounded-3" style={{ backgroundColor: '#f8f9fa' }}>
                                            <label className="text-muted mb-1 fs-6">Dirección</label>
                                            <p className="mb-0 fs-6">{selectedUsuario.Direccion}</p>
                                        </div>
                                    </div>

                                    {/* Teléfono y Rol en la misma fila */}
                                    <div className="col-md-6">
                                        <div className="p-3 rounded-3" style={{ backgroundColor: '#f8f9fa' }}>
                                            <label className="text-muted mb-1 fs-6">Teléfono</label>
                                            <h4 className="mb-0 fs-6 fw-normal">{selectedUsuario.Telefono}</h4>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="p-3 rounded-3" style={{ backgroundColor: '#f8f9fa' }}>
                                            <label className="text-muted mb-1 fs-6">Rol</label>
                                            <div className="d-flex align-items-center">
                                                <span className="badge bg-secondary px-3 py-2">
                                                    {getRoleName(selectedUsuario)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Pie del Modal */}
                            <div className="modal-footer d-flex justify-content-center border-0 pt-0">
                                <button
                                    type="button"
                                    className="btn btn-danger px-4"
                                    onClick={() => setShowDetailModal(false)}
                                >
                                    Cerrar
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </Modal>
        </div>
    );
};

export default Usuarios;