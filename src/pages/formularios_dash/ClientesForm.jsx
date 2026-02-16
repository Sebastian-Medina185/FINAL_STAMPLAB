// src/pages/formularios_dash/clientes.jsx
import { useState, useEffect } from "react";
import { FaTimes } from "react-icons/fa";
import Swal from "sweetalert2";
import { createUsuario, updateUsuario } from "../../Services/api-usuarios/usuarios";

const ClientesForm = ({ onClose, onSave, cliente = null }) => {
    const [formData, setFormData] = useState({
        DocumentoID: "",
        Nombre: "",
        Correo: "",
        Direccion: "",
        Telefono: "",
        Contraseña: "",
        RolID: "2", // 🔧 Cambiado a "2" si tu sistema usa IDs numéricos
    });

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (cliente) {
            setFormData({
                DocumentoID: cliente.DocumentoID ? cliente.DocumentoID.toString() : "",
                Nombre: cliente.Nombre || "",
                Correo: cliente.Correo || "",
                Direccion: cliente.Direccion || "",
                Telefono: cliente.Telefono || "",
                Contraseña: "",
                RolID: "2", // 🔧 Siempre Cliente
            });
        }
    }, [cliente]);

    // ==================== VALIDACIONES SIMPLIFICADAS ====================
    
    const validarDocumento = (documento) => {
        const doc = String(documento || "").trim();
        if (!doc) return "El documento es obligatorio";
        if (!/^\d+$/.test(doc)) return "Solo números";
        if (doc.length < 7 || doc.length > 10) return "Entre 7 y 10 dígitos";
        return "";
    };

    const validarNombre = (nombre) => {
        const nom = String(nombre || "").trim();
        if (!nom) return "El nombre es obligatorio";
        if (nom.length < 3 || nom.length > 50) return "Entre 3 y 50 caracteres";
        if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñüÜ\s]+$/.test(nom)) return "Solo letras y espacios";
        return "";
    };

    const validarCorreo = (correo) => {
        const cor = String(correo || "").trim();
        if (!cor) return "El correo es obligatorio";
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cor)) return "Correo inválido";
        return "";
    };

    const validarTelefono = (telefono) => {
        const tel = String(telefono || "").trim();
        if (!tel) return "El teléfono es obligatorio";
        if (!/^\d+$/.test(tel)) return "Solo números";
        if (tel.length < 7 || tel.length > 10) return "Entre 7 y 10 dígitos";
        return "";
    };

    const validarDireccion = (direccion) => {
        const dir = String(direccion || "").trim();
        if (!dir) return "La dirección es obligatoria";
        if (dir.length > 255) return "Máximo 255 caracteres";
        return "";
    };

    const validarContraseña = (contraseña, esEdicion) => {
        if (esEdicion && !contraseña) return ""; // Opcional en edición
        const pass = String(contraseña || "");
        if (!pass) return "La contraseña es obligatoria";
        if (pass.length < 4) return "Mínimo 4 caracteres";
        if (pass.length > 50) return "Máximo 50 caracteres";
        return "";
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value,
        });

        // Validar en tiempo real
        let error = "";
        switch (name) {
            case "DocumentoID":
                error = validarDocumento(value);
                break;
            case "Nombre":
                error = validarNombre(value);
                break;
            case "Correo":
                error = validarCorreo(value);
                break;
            case "Telefono":
                error = validarTelefono(value);
                break;
            case "Direccion":
                error = validarDireccion(value);
                break;
            case "Contraseña":
                error = validarContraseña(value, !!cliente);
                break;
            default:
                break;
        }

        setErrors({
            ...errors,
            [name]: error
        });
    };

    const validateForm = () => {
        const newErrors = {
            DocumentoID: validarDocumento(formData.DocumentoID),
            Nombre: validarNombre(formData.Nombre),
            Correo: validarCorreo(formData.Correo),
            Telefono: validarTelefono(formData.Telefono),
            Direccion: validarDireccion(formData.Direccion),
            Contraseña: validarContraseña(formData.Contraseña, !!cliente),
        };

        const filteredErrors = {};
        Object.keys(newErrors).forEach(key => {
            if (newErrors[key]) {
                filteredErrors[key] = newErrors[key];
            }
        });

        return filteredErrors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const formErrors = validateForm();
        if (Object.keys(formErrors).length > 0) {
            setErrors(formErrors);
            Swal.fire({
                icon: 'error',
                title: 'Errores en el formulario',
                text: 'Por favor corrija los errores antes de continuar',
            });
            return;
        }

        setLoading(true);
        setErrors({});

        try {
            const dataToSend = {
                DocumentoID: String(formData.DocumentoID).trim(),
                Nombre: String(formData.Nombre).trim(),
                Correo: String(formData.Correo).trim(),
                Telefono: String(formData.Telefono).trim(),
                Direccion: String(formData.Direccion).trim(),
                RolID: "2" // 🔧 Siempre Cliente (ajusta '2' según tu sistema)
            };

            if (cliente) {
                if (formData.Contraseña && formData.Contraseña.trim()) {
                    dataToSend.Contraseña = String(formData.Contraseña).trim();
                }
            } else {
                dataToSend.Contraseña = String(formData.Contraseña).trim();
            }

            let result;

            if (cliente) {
                console.log("Editando cliente:", cliente.DocumentoID);
                result = await updateUsuario(cliente.DocumentoID, dataToSend);
            } else {
                console.log("Creando cliente:", dataToSend);
                result = await createUsuario(dataToSend);
            }

            console.log("Respuesta del servidor:", result);

            if (result.estado) {
                const Toast = Swal.mixin({
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000,
                    timerProgressBar: true,
                });

                Toast.fire({
                    icon: 'success',
                    title: cliente ? 'Cliente actualizado correctamente' : 'Cliente creado correctamente'
                });

                onSave();
            } else {
                throw new Error(result.mensaje || 'Error al guardar cliente');
            }

        } catch (error) {
            console.error('Error al guardar cliente:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.response?.data?.mensaje || error.message || 'Error al guardar el cliente'
            });
        } finally {
            setLoading(false);
        }
    };

    const tieneErrores = Object.values(errors).some(error => error !== "");

    return (
        <div className="card shadow-sm border-0 p-4 mx-4">
            <div className="position-relative mb-4 text-center">
                <p className="fw-bold fs-3 mb-0">
                    {cliente ? 'Editar Cliente' : 'Crear Cliente'}
                </p>
                <button
                    type="button"
                    onClick={onClose}
                    className="btn btn-danger btn-sm shadow-sm position-absolute top-0 end-0"
                    disabled={loading}
                >
                    <FaTimes />
                </button>
            </div>

            <form className="row g-3" onSubmit={handleSubmit}>
                <div className="col-md-6">
                    <label className="form-label fw-bold">Documento</label>
                    <input
                        type="text"
                        className={`form-control ${errors.DocumentoID ? 'is-invalid' : ''}`}
                        name="DocumentoID"
                        value={formData.DocumentoID}
                        onChange={handleChange}
                        disabled={loading || !!cliente}
                        readOnly={!!cliente}
                        required
                    />
                    {errors.DocumentoID && (
                        <div className="invalid-feedback">{errors.DocumentoID}</div>
                    )}
                </div>

                <div className="col-md-6">
                    <label className="form-label fw-bold">Nombre Completo</label>
                    <input
                        type="text"
                        className={`form-control ${errors.Nombre ? 'is-invalid' : ''}`}
                        name="Nombre"
                        value={formData.Nombre}
                        onChange={handleChange}
                        disabled={loading}
                        required
                    />
                    {errors.Nombre && (
                        <div className="invalid-feedback">{errors.Nombre}</div>
                    )}
                </div>

                <div className="col-md-6">
                    <label className="form-label fw-bold">Correo Electrónico</label>
                    <input
                        type="email"
                        className={`form-control ${errors.Correo ? 'is-invalid' : ''}`}
                        name="Correo"
                        value={formData.Correo}
                        onChange={handleChange}
                        disabled={loading}
                        required
                    />
                    {errors.Correo && (
                        <div className="invalid-feedback">{errors.Correo}</div>
                    )}
                </div>

                <div className="col-md-6">
                    <label className="form-label fw-bold">Teléfono</label>
                    <input
                        type="text"
                        className={`form-control ${errors.Telefono ? 'is-invalid' : ''}`}
                        name="Telefono"
                        value={formData.Telefono}
                        onChange={handleChange}
                        disabled={loading}
                        required
                    />
                    {errors.Telefono && (
                        <div className="invalid-feedback">{errors.Telefono}</div>
                    )}
                </div>

                <div className="col-12">
                    <label className="form-label fw-bold">Dirección</label>
                    <input
                        type="text"
                        className={`form-control ${errors.Direccion ? 'is-invalid' : ''}`}
                        name="Direccion"
                        value={formData.Direccion}
                        onChange={handleChange}
                        disabled={loading}
                        required
                    />
                    {errors.Direccion && (
                        <div className="invalid-feedback">{errors.Direccion}</div>
                    )}
                </div>

                <div className="col-12">
                    <label className="form-label fw-bold">
                        Contraseña
                        {cliente && <small className="text-muted"> (opcional)</small>}
                    </label>
                    <input
                        type="password"
                        className={`form-control ${errors.Contraseña ? 'is-invalid' : ''}`}
                        name="Contraseña"
                        value={formData.Contraseña}
                        onChange={handleChange}
                        disabled={loading}
                        required={!cliente}
                    />
                    {errors.Contraseña && (
                        <div className="invalid-feedback">{errors.Contraseña}</div>
                    )}
                    <small className="text-muted">Mínimo 4 caracteres</small>
                </div>

                <div className="col-12 d-flex justify-content-center gap-2">
                    <button
                        type="submit"
                        className="btn btn-success shadow-sm"
                        disabled={loading || tieneErrores}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                {cliente ? 'Actualizando...' : 'Guardando...'}
                            </>
                        ) : (
                            cliente ? 'Actualizar' : 'Guardar'
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn btn-secondary shadow-sm"
                        disabled={loading}
                    >
                        Cancelar
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ClientesForm;