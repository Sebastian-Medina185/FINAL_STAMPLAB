import { useState, useEffect } from "react";
import { FaPlusCircle, FaEdit, FaTrash, FaExclamationTriangle } from "react-icons/fa";
import Swal from "sweetalert2";

import ColoresForm from "./formularios_dash/colores.jsx";
import { getColores, deleteColor } from "../Services/api-colores/colores.js";

const Colores = () => {
    const [search, setSearch] = useState("");
    const [colores, setColores] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [colorEdit, setColorEdit] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchColores = async () => {
        setLoading(true);
        try {
            const result = await getColores();
            if (result.estado) {
                setColores(result.datos);
            } else {
                setColores([]);
            }
        } catch (error) {
            console.error("Error cargando colores:", error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'No se pudieron cargar los colores',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchColores();
    }, []);

    const handleSave = async () => {
        await fetchColores();
        setShowForm(false);
        setColorEdit(null);
    };

    const handleEdit = (c) => {
        setColorEdit(c);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        const colorAEliminar = colores.find(c => c.ColorID === id);
        
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            html: `
                <p>Vas a eliminar el color <strong>${colorAEliminar?.Nombre}</strong></p>
                <p class="text-muted small">Esta acción no se puede revertir</p>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            reverseButtons: true
        });

        if (result.isConfirmed) {
            try {
                const response = await deleteColor(id);
                
                if (response.estado) {
                    await fetchColores();
                    Swal.fire({
                        icon: 'success',
                        title: '¡Eliminado!',
                        text: 'Color eliminado correctamente',
                        toast: true,
                        position: 'top-end',
                        showConfirmButton: false,
                        timer: 2000
                    });
                } else {
                    throw new Error(response.mensaje);
                }
            } catch (error) {
                console.error("Error al eliminar:", error);
                
                // Obtener mensaje de error del servidor
                const errorMsg = error.response?.data?.mensaje || error.message || 'No se pudo eliminar el color';
                const detalles = error.response?.data?.detalles;

                // Mostrar error detallado
                Swal.fire({
                    icon: 'error',
                    title: 'No se puede eliminar',
                    html: `
                        <div class="text-start">
                            <p class="mb-2">${errorMsg}</p>
                            ${detalles ? `
                                <div class="alert alert-warning mt-3">
                                    <small>
                                        <strong>Detalles:</strong><br>
                                        ${detalles.variantesAsociadas ? `• Variantes en inventario: ${detalles.variantesAsociadas}<br>` : ''}
                                        ${detalles.cotizacionesAsociadas ? `• Cotizaciones: ${detalles.cotizacionesAsociadas}<br>` : ''}
                                        ${detalles.ventasAsociadas ? `• Ventas: ${detalles.ventasAsociadas}` : ''}
                                    </small>
                                </div>
                                <p class="text-muted small mt-2">
                                    <i class="fas fa-info-circle"></i> 
                                    Para eliminar este color, primero debes eliminar o modificar los productos que lo usan.
                                </p>
                            ` : ''}
                        </div>
                    `,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#3085d6',
                    width: '500px'
                });
            }
        }
    };

    const handleCloseForm = () => {
        setShowForm(false);
        setColorEdit(null);
    };

    const filtered = colores.filter((c) =>
        c.Nombre.toLowerCase().includes(search.toLowerCase())
    );

    if (showForm) {
        return (
            <ColoresForm
                onClose={handleCloseForm}
                onSave={handleSave}
                colorEdit={colorEdit}
            />
        );
    }

    return (
        <div className="d-flex flex-column" style={{ minHeight: "100vh", padding: "20px 30px", fontSize: "0.9rem" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h1 className="fs-5 fw-bold mb-0 text-primary">Gestión de Colores</h1>
                <button 
                    className="btn btn-sm btn-primary d-flex align-items-center gap-2 shadow-sm" 
                    onClick={() => { setColorEdit(null); setShowForm(true); }}
                    disabled={loading}
                >
                    <FaPlusCircle size={18} /> Agregar Color
                </button>
            </div>

            <div className="d-flex justify-content-end mb-3">
                <div className="input-group input-group-sm" style={{ maxWidth: 260 }}>
                    <span className="input-group-text bg-white border-end-0">🔍</span>
                    <input 
                        type="text" 
                        className="form-control border-start-0" 
                        placeholder="Buscar color..." 
                        value={search} 
                        onChange={(e) => setSearch(e.target.value)} 
                    />
                </div>
            </div>

            <div className="flex-grow-1" style={{ overflow: "auto" }}>
                <div className="table-responsive rounded-4 shadow-sm" style={{ background: "#fff" }}>
                    <table className="table table-sm align-middle mb-0">
                        <thead style={{ background: "linear-gradient(90deg, #1976d2 60%, #64b5f6 100%)", color: "#fff" }}>
                            <tr>
                                <th>ID</th>
                                <th>Nombre</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={3} className="text-center py-4">
                                        <div className="spinner-border text-primary" role="status"></div>
                                        <p className="mt-2 text-muted small">Cargando colores...</p>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="text-center py-4 text-muted">
                                        {search ? 'No se encontraron colores con ese criterio' : 'No hay colores para mostrar.'}
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((c) => (
                                    <tr key={c.ColorID}>
                                        <td>{c.ColorID}</td>
                                        <td>{c.Nombre}</td>
                                        <td>
                                            <button 
                                                className="btn btn-outline-warning btn-sm me-1" 
                                                onClick={() => handleEdit(c)}
                                                title="Editar color"
                                            >
                                                <FaEdit size={14} />
                                            </button>
                                            <button 
                                                className="btn btn-outline-danger btn-sm" 
                                                onClick={() => handleDelete(c.ColorID)}
                                                title="Eliminar color"
                                            >
                                                <FaTrash size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Colores;