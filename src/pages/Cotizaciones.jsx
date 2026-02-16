import React, { useState, useEffect } from "react";
import { FaEye, FaCheck, FaTimes, FaSearch, FaPlus, FaDollarSign, FaImage, FaExchangeAlt, FaBan } from "react-icons/fa";
import Swal from "sweetalert2";
import { getCotizaciones, updateCotizacion, getCotizacionById, cancelarCotizacion } from "../Services/api-cotizaciones/cotizaciones";
import axios from "axios";
import FormularioCotizacion from './formularios_dash/FormularioCotizacion';

const Cotizaciones = () => {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [cargando, setCargando] = useState(true);
  const [mostrarDetalle, setMostrarDetalle] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cotizacionSeleccionada, setCotizacionSeleccionada] = useState(null);
  const [imagenModal, setImagenModal] = useState(null);
  const [mostrarImagenModal, setMostrarImagenModal] = useState(false);

  const [modalKey, setModalKey] = useState(0);

  useEffect(() => {
    cargarCotizaciones();
  }, []);

  const cargarCotizaciones = async () => {
    setCargando(true);
    try {
      const response = await getCotizaciones();
      const data = Array.isArray(response) ? response : (response?.datos || []);

      // EXCLUIR COTIZACIONES PROCESADAS (EstadoID = 14)
      const noProcesadas = data.filter(c => {
        const estadoID = c.EstadoID || c.estado?.EstadoID;
        const estadoNombre = c.estado?.Nombre || mapeoEstados[estadoID];

        // Doble validación: por ID y por nombre
        return estadoID !== 14 && estadoNombre !== "Procesada";
      });

      console.log(`Total cotizaciones: ${data.length}`);
      console.log(`Cotizaciones activas: ${noProcesadas.length}`);
      console.log(`Procesadas (ocultas): ${data.length - noProcesadas.length}`);

      setCotizaciones(noProcesadas);
    } catch (error) {
      console.error("Error al cargar cotizaciones:", error);
      Swal.fire("Error", "No se pudieron cargar las cotizaciones", "error");
    } finally {
      setCargando(false);
    }
  };

  // SOLUCIÓN: Función única que cierra Y actualiza
  const handleCerrarFormulario = async () => {
    setMostrarFormulario(false);
    setModalKey(prev => prev + 1);
    await cargarCotizaciones();
  };

  const handleCerrarDetalle = async () => {
    setMostrarDetalle(false);
    setCotizacionSeleccionada(null);
    await cargarCotizaciones();
  };

  const mapeoEstados = {
    1: "Pendiente",
    2: "Aprobada",
    3: "Cancelada",
    14: "Procesada"
  };

  const cotizacionesFiltradas = cotizaciones.filter(c => {
    const estadoNombre =
      c.estado?.Nombre ||
      mapeoEstados[c.EstadoID] ||
      mapeoEstados[c.estado?.EstadoID] ||
      "Pendiente";

    // NUNCA mostrar procesadas, incluso si el usuario selecciona "Todos"
    if (estadoNombre === "Procesada") {
      return false;
    }

    const matchBusqueda =
      c.CotizacionID?.toString().includes(busqueda) ||
      c.usuario?.Nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.usuario?.DocumentoID?.toString().includes(busqueda);

    const matchEstado = filtroEstado === "Todos" || estadoNombre === filtroEstado;

    return matchBusqueda && matchEstado;
  });

  const handleVerDetalle = async (cotizacionID) => {
    try {
      const response = await getCotizacionById(cotizacionID);
      setCotizacionSeleccionada(response);
      setMostrarDetalle(true);
    } catch (error) {
      Swal.fire("Error", "No se pudo cargar el detalle", "error");
    }
  };

  const handleCancelarCotizacion = async (cotizacion) => {
    const estadoNombre = cotizacion.estado?.Nombre || mapeoEstados[cotizacion.EstadoID] || "Pendiente";

    const result = await Swal.fire({
      title: '¿Cancelar esta cotización?',
      html: `
        <p><strong>Cotización #${cotizacion.CotizacionID}</strong></p>
        <p>Cliente: ${cotizacion.usuario?.Nombre || 'N/A'}</p>
        <p>Estado actual: <strong>${estadoNombre}</strong></p>
        <hr style="margin: 15px 0;">
        ${estadoNombre === "Aprobada" ?
          '<p class="text-warning" style="background-color: #fff3cd; padding: 10px; border-radius: 6px;">⚠️ Esta cotización está aprobada. Si tenía stock reservado, será devuelto.</p>' :
          '<p class="text-muted" style="font-size: 0.9rem;">Esta acción marcará la cotización como cancelada.</p>'
        }
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, cancelar',
      cancelButtonText: 'No, mantener'
    });

    if (result.isConfirmed) {
      try {
        setCargando(true);
        const response = await cancelarCotizacion(cotizacion.CotizacionID);

        await Swal.fire({
          icon: 'success',
          title: '¡Cotización cancelada!',
          html: `
            <div style="text-align: left; padding: 10px;">
              <p>La cotización <strong>#${cotizacion.CotizacionID}</strong> ha sido cancelada exitosamente</p>
              <hr style="margin: 10px 0;">
              ${response.stockDevuelto ?
              '<p class="text-success" style="background-color: #d4edda; padding: 10px; border-radius: 6px;">✓ Stock devuelto al inventario</p>' :
              '<p class="text-muted" style="font-size: 0.9rem;">No había stock reservado que devolver</p>'
            }
              ${response.detallesCancelados && response.detallesCancelados.length > 0 ? `
                <div style="margin-top: 15px;">
                  <strong>Productos cancelados:</strong>
                  <ul style="margin-top: 10px;">
                    ${response.detallesCancelados.map(d => `
                      <li style="margin-bottom: 5px;">
                        ${d.producto} - ${d.cantidad} unidad(es)
                        ${d.traePrenda ? '<span style="background-color: #17a2b8; color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; margin-left: 5px;">Prenda propia</span>' : ''}
                      </li>
                    `).join('')}
                  </ul>
                </div>
              ` : ''}
            </div>
          `,
          confirmButtonText: 'Entendido',
          confirmButtonColor: '#28a745'
        });

        cargarCotizaciones();
      } catch (error) {
        console.error('Error al cancelar:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error al cancelar',
          text: error.response?.data?.message || error.message || 'Error desconocido',
          confirmButtonColor: '#d33'
        });
      } finally {
        setCargando(false);
      }
    }
  };

  const handleCambiarEstado = async (cotizacionID, nuevoEstado) => {
    // SI VA A APROBAR, VALIDAR COSTOS PRIMERO
    if (nuevoEstado === "Aprobada") {
      const validacion = await validarCostosTecnicas(cotizacionID);

      if (!validacion.valido) {
        let mensajeDetallado = validacion.mensaje;

        if (validacion.tecnicasSinCosto && validacion.tecnicasSinCosto.length > 0) {
          mensajeDetallado += "\n\nTécnicas sin costo:";
          validacion.tecnicasSinCosto.forEach((t, idx) => {
            mensajeDetallado += `\n${idx + 1}. ${t.nombre} (${t.parte})`;
          });
        }

        await Swal.fire({
          icon: "warning",
          title: "No se puede aprobar",
          html: `
          <p>${validacion.mensaje}</p>
          ${validacion.tecnicasSinCosto && validacion.tecnicasSinCosto.length > 0 ? `
            <div style="text-align: left; margin-top: 15px; padding: 10px; background-color: #fff3cd; border-radius: 6px;">
              <strong>Técnicas sin costo:</strong>
              <ul style="margin-top: 10px;">
                ${validacion.tecnicasSinCosto.map(t =>
            `<li>${t.nombre} en ${t.parte}</li>`
          ).join('')}
              </ul>
            </div>
          ` : ''}
          <p style="margin-top: 15px; color: #666; font-size: 0.9rem;">
            Por favor, asigna el costo de todas las técnicas antes de aprobar la cotización.
          </p>
        `,
          confirmButtonText: "Entendido",
          confirmButtonColor: "#ffc107"
        });
        return;
      }
    }

    // Si pasó la validación (o no es aprobación), continuar normal
    const estadoID = nuevoEstado === "Aprobada" ? 2 : nuevoEstado === "Cancelada" ? 3 : 1;

    try {
      await updateCotizacion(cotizacionID, { EstadoID: estadoID });

      await Swal.fire({
        icon: "success",
        title: nuevoEstado === "Aprobada" ? "¡Cotización aprobada!" : "Estado actualizado",
        text: nuevoEstado === "Aprobada"
          ? "Ahora puedes convertirla a venta"
          : `Estado cambiado a ${nuevoEstado}`,
        timer: 1500,
        showConfirmButton: false
      });

      cargarCotizaciones();
    } catch (error) {
      Swal.fire("Error", "No se pudo actualizar el estado", "error");
    }
  };

  const validarCostosTecnicas = async (cotizacionID) => {
    try {
      const response = await getCotizacionById(cotizacionID);

      // Verificar si hay técnicas
      const todasLasTecnicas = response.detalles?.flatMap(d => d.tecnicas || []) || [];

      if (todasLasTecnicas.length === 0) {
        // Si no hay técnicas, puede aprobar sin problema
        return { valido: true };
      }

      // Verificar si TODAS las técnicas tienen costo asignado
      const tecnicasSinCosto = todasLasTecnicas.filter(t =>
        !t.CostoTecnica || parseFloat(t.CostoTecnica) === 0
      );

      if (tecnicasSinCosto.length > 0) {
        return {
          valido: false,
          mensaje: `Hay ${tecnicasSinCosto.length} técnica(s) sin costo asignado`,
          tecnicasSinCosto: tecnicasSinCosto.map(t => ({
            nombre: t.tecnica?.Nombre || "Técnica",
            parte: t.parte?.Nombre || "N/A"
          }))
        };
      }

      return { valido: true };

    } catch (error) {
      console.error("Error validando costos:", error);
      return {
        valido: false,
        mensaje: "Error al validar los costos de las técnicas"
      };
    }
  };

  // CONVERTIR COTIZACIÓN A VENTA
  const handleConvertirAVenta = async (cotizacionID) => {
    const result = await Swal.fire({
      title: '¿Convertir cotización a venta?',
      html: `
      <p>Esta acción:</p>
      <ul style="text-align: left;">
        <li>Creará una venta pendiente</li>
        <li>Descontará el stock de los productos</li>
        <li>Marcará la cotización como <strong>Procesada</strong></li>
        <li style="color: #17a2b8;">La cotización desaparecerá de esta lista</li>
      </ul>
      <p><strong>¿Deseas continuar?</strong></p>
    `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, convertir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#28a745',
      cancelButtonColor: '#6c757d'
    });

    if (result.isConfirmed) {
      try {
        const response = await axios.post(
          `http://localhost:3000/api/cotizaciones/${cotizacionID}/convertir-a-venta`
        );

        await Swal.fire({
          icon: 'success',
          title: '¡Conversión exitosa!',
          html: `
          <div style="text-align: left; padding: 10px;">
            <p>La cotización se ha convertido en venta</p>
            <hr style="margin: 10px 0;">
            <p><strong>Venta ID:</strong> #${response.data.venta.VentaID}</p>
            <p><strong>Total:</strong> $${(response.data.venta.Total || 0).toLocaleString()}</p>
            <hr style="margin: 10px 0;">
            <p class="text-muted" style="font-size: 0.9rem;">
              Esta cotización ya no aparecerá en la lista de cotizaciones activas
            </p>
            <p class="text-muted" style="font-size: 0.9rem;">
              ✓ El stock ha sido descontado automáticamente
            </p>
          </div>
        `,
          confirmButtonText: 'OK',
          confirmButtonColor: '#28a745'
        });

        // Recargar lista (automáticamente excluirá las procesadas)
        cargarCotizaciones();
      } catch (error) {
        console.error('Error al convertir:', error);
        await Swal.fire({
          icon: 'error',
          title: 'Error al convertir',
          text: error.response?.data?.message || error.message || 'Error desconocido',
          confirmButtonColor: '#d33'
        });
      }
    }
  };

  const handleVerImagen = (url) => {
    setImagenModal(url);
    setMostrarImagenModal(true);
  };

  const handleCerrarImagenModal = () => {
    setMostrarImagenModal(false);
    setImagenModal(null);
  };

  const obtenerBadgeEstado = (estado) => {
    const mapeoEstados = {
      1: "Pendiente",
      2: "Aprobada",
      3: "Cancelada",
      14: "Procesada"
    };

    const estadoNombre =
      estado?.Nombre ||
      mapeoEstados[estado?.EstadoID] ||
      mapeoEstados[estado] ||
      "Pendiente";

    const estilos = {
      Pendiente: { bg: "#ffc107", color: "#000" },
      Aprobada: { bg: "#28a745", color: "#fff" },
      Cancelada: { bg: "#dc3545", color: "#fff" },
      Procesada: { bg: "#17a2b8", color: "#fff" }
    };

    const estilo = estilos[estadoNombre] || { bg: "#6c757d", color: "#fff" };

    return (
      <span style={{
        backgroundColor: estilo.bg,
        color: estilo.color,
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "0.85rem",
        fontWeight: "600"
      }}>
        {estadoNombre}
      </span>
    );
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const obtenerPrimerProducto = (detalles) => {
    if (!Array.isArray(detalles) || detalles.length === 0) {
      return {
        Nombre: "Sin producto",
        ImagenProducto: "https://via.placeholder.com/45",
        Cantidad: 0
      };
    }

    const primerDetalle = detalles[0];

    if (primerDetalle.TraePrenda) {
      return {
        Nombre: "Prenda llevada por el cliente",
        ImagenProducto: "https://via.placeholder.com/45?text=Prenda+Propia",
        Cantidad: primerDetalle.Cantidad || 0,
        esPrendaPropia: true
      };
    }

    const producto = primerDetalle.producto || {};
    return {
      Nombre: producto.Nombre || "Producto",
      ImagenProducto: producto.ImagenProducto || "https://via.placeholder.com/45",
      Cantidad: primerDetalle.Cantidad || 0,
      esPrendaPropia: false
    };
  };

  return (
    <>
      {mostrarImagenModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: "rgba(0,0,0,0.7)", display: "flex",
          justifyContent: "center", alignItems: "center", zIndex: 9999
        }}>
          <div style={{
            backgroundColor: "white", padding: "20px", borderRadius: "12px",
            width: "75%", maxWidth: "400px", maxHeight: "90vh",
            display: "flex", flexDirection: "column", alignItems: "center",
            boxShadow: "0 4px 25px rgba(0,0,0,0.3)"
          }}>
            <img src={imagenModal} alt="Imagen del producto"
              style={{ maxWidth: "100%", maxHeight: "80vh", borderRadius: "8px" }} />
            <button className="w-75 btn btn-danger"
              onClick={handleCerrarImagenModal}
              style={{
                marginTop: "15px", padding: "8px 20px",
                color: "white", border: "none", borderRadius: "6px",
                cursor: "pointer", fontWeight: "600"
              }}>
              Cerrar
            </button>
          </div>
        </div>
      )}

      <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #ffffff 0%, #fafcff 100%)", padding: "20px 30px" }}>
        {mostrarDetalle && cotizacionSeleccionada && (
          <ModalDetalleCotizacion
            cotizacion={cotizacionSeleccionada}
            onClose={handleCerrarDetalle}
            onActualizar={cargarCotizaciones}
            onConvertirAVenta={handleConvertirAVenta}
          />
        )}

        {/* SOLUCIÓN: Pasar la función combinada que cierra Y actualiza */}
        {mostrarFormulario && (
          <FormularioCotizacion
            key={modalKey}
            onClose={handleCerrarFormulario}
          />
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1976d2', margin: 0 }}>
            Gestión de Cotizaciones
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button onClick={() => setMostrarFormulario(true)} style={{
              backgroundColor: '#1976d2', color: 'white', border: 'none',
              padding: '10px 20px', borderRadius: '6px', fontSize: '0.9rem',
              fontWeight: '600', cursor: 'pointer', display: 'flex',
              alignItems: 'center', gap: '8px'
            }}>
              <FaPlus /> Agregar Cotización
            </button>
            <span style={{
              backgroundColor: '#ffc107', color: '#000', padding: '8px 15px',
              borderRadius: '20px', fontSize: '0.9rem', fontWeight: '600'
            }}>
              {cotizaciones.filter(c => (c.estado?.Nombre || "Pendiente") === "Pendiente").length} Pendientes
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '15px', flexWrap: 'wrap' }}>
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} style={{
            padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '0.9rem'
          }}>
            <option value="Todos">Todos los estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Aprobada">Aprobada</option>
            <option value="Cancelada">Cancelada</option>
          </select>

          <div style={{ position: 'relative', maxWidth: '350px', flex: 1 }}>
            <FaSearch style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
            <input type="text" placeholder="Buscar..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} style={{
              width: '100%', padding: '8px 12px 8px 35px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '0.9rem'
            }} />
          </div>
        </div>

        <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
          {cargando ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <div className="spinner-border text-primary" />
              <p style={{ marginTop: '15px', color: '#6c757d' }}>Cargando...</p>
            </div>
          ) : cotizacionesFiltradas.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center', color: '#6c757d' }}>
              <p>No hay cotizaciones</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table mb-0" style={{ minWidth: '1200px' }}>
                <thead style={{ background: 'linear-gradient(90deg, #1976d2 60%, #64b5f6 100%)', color: '#fff' }}>
                  <tr>
                    <th style={{ padding: '15px' }}>ID</th>
                    <th style={{ padding: '15px' }}>Cliente</th>
                    <th style={{ padding: '15px' }}>Producto</th>
                    <th style={{ padding: '15px' }}>Cantidad</th>
                    <th style={{ padding: '15px' }}>Fecha</th>
                    <th style={{ padding: '15px', textAlign: 'center' }}>Estado</th>
                    <th style={{ padding: '15px', textAlign: 'right' }}>Valor Total</th>
                    <th style={{ padding: '15px', textAlign: 'center' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cotizacionesFiltradas.map((cot) => {
                    const producto = obtenerPrimerProducto(cot.detalles);
                    const estadoNombre =
                      cot.estado?.Nombre ||
                      mapeoEstados[cot.EstadoID] ||
                      mapeoEstados[cot.estado?.EstadoID] ||
                      "Pendiente";

                    return (
                      <tr key={cot.CotizacionID} style={{ borderBottom: '1px solid #f0f0f0' }}>
                        <td style={{ padding: '15px', fontWeight: '600' }}>{cot.CotizacionID}</td>
                        <td style={{ padding: '15px' }}>
                          <div style={{ fontWeight: '600', marginBottom: '3px' }}>{cot.usuario?.Nombre || "Sin nombre"}</div>
                          <div style={{ fontSize: '0.85rem', color: '#6c757d' }}>CC: {cot.usuario?.DocumentoID || "N/A"}</div>
                        </td>
                        <td style={{ padding: '15px' }}>
                          <div className="text-center" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <span style={{ fontSize: '0.95rem', fontWeight: '600' }}>{producto.Nombre}</span>
                            <button onClick={() => handleVerImagen(producto.ImagenProducto)} style={{
                              padding: '6px', backgroundColor: '#1976d2', color: 'white',
                              border: 'none', borderRadius: '4px', cursor: 'pointer',
                              fontSize: '0.75rem', fontWeight: '600', width: '120px'
                            }}>
                              Ver imagen
                            </button>
                          </div>
                        </td>
                        <td style={{ padding: '15px' }}>
                          <span style={{ backgroundColor: '#f0f0f0', padding: '4px 10px', borderRadius: '4px', fontSize: '0.85rem' }}>
                            {producto.Cantidad} uds
                          </span>
                        </td>
                        <td style={{ padding: '15px', fontSize: '0.9rem', color: '#555' }}>{formatearFecha(cot.FechaCotizacion)}</td>
                        <td style={{ padding: '15px', textAlign: 'center' }}>{obtenerBadgeEstado(cot.estado)}</td>
                        <td style={{ padding: '15px', textAlign: 'right', fontWeight: 'bold' }}>
                          <span style={{ color: '#28a745', fontSize: '1rem' }}>
                            ${(cot.ValorTotal || 0).toLocaleString()}
                          </span>
                        </td>
                        <td style={{ padding: '15px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            <button onClick={() => handleVerDetalle(cot.CotizacionID)} style={{
                              padding: '6px 12px', backgroundColor: '#1976d2', color: 'white',
                              border: 'none', borderRadius: '4px', cursor: 'pointer',
                              fontSize: '0.8rem', fontWeight: '600',
                              display: 'inline-flex', alignItems: 'center', gap: '4px'
                            }}>
                              <FaEye />
                            </button>

                            {estadoNombre === "Pendiente" && (
                              <>
                                <button onClick={() => handleCambiarEstado(cot.CotizacionID, "Aprobada")} style={{
                                  padding: '6px 12px', backgroundColor: '#28a745', color: 'white',
                                  border: 'none', borderRadius: '4px', cursor: 'pointer',
                                  fontSize: '0.8rem', fontWeight: '600',
                                  display: 'inline-flex', alignItems: 'center', gap: '4px'
                                }}>
                                  <FaCheck />
                                </button>

                                <button onClick={() => handleCancelarCotizacion(cot)} style={{
                                  padding: '6px 12px', backgroundColor: '#dc3545', color: 'white',
                                  border: 'none', borderRadius: '4px', cursor: 'pointer',
                                  fontSize: '0.8rem', fontWeight: '600',
                                  display: 'inline-flex', alignItems: 'center', gap: '4px'
                                }}>
                                  <FaBan />
                                </button>
                              </>
                            )}

                            {estadoNombre === "Aprobada" && (
                              <>
                                <button onClick={() => handleConvertirAVenta(cot.CotizacionID)} style={{
                                  padding: '6px 12px', backgroundColor: '#17a2b8', color: 'white',
                                  border: 'none', borderRadius: '4px', cursor: 'pointer',
                                  fontSize: '0.8rem', fontWeight: '600',
                                  display: 'inline-flex', alignItems: 'center', gap: '4px'
                                }}>
                                  <FaExchangeAlt /> Convertir
                                </button>

                                <button onClick={() => handleCancelarCotizacion(cot)} style={{
                                  padding: '6px 12px', backgroundColor: '#ffc107', color: '#000',
                                  border: 'none', borderRadius: '4px', cursor: 'pointer',
                                  fontSize: '0.8rem', fontWeight: '600',
                                  display: 'inline-flex', alignItems: 'center', gap: '4px'
                                }}>
                                  <FaBan /> Cancelar
                                </button>
                              </>
                            )}

                            {estadoNombre === "Cancelada" && (
                              <span style={{
                                padding: '6px 12px',
                                backgroundColor: '#f8d7da',
                                color: '#721c24',
                                borderRadius: '4px',
                                fontSize: '0.8rem',
                                fontWeight: '600'
                              }}>
                                Cancelada
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

// MODAL DETALLE
const ModalDetalleCotizacion = ({ cotizacion, onClose, onActualizar, onConvertirAVenta }) => {
  const handleAsignarCostoTecnica = async (tecnicaID) => {
    const estadoNombre = cotizacion.estado?.Nombre || "Pendiente";

    if (estadoNombre === "Aprobada" || estadoNombre === "Cancelada" || estadoNombre === "Procesada") {
      Swal.fire({
        icon: "warning",
        title: "Acción no permitida",
        text: `No se puede modificar el costo de técnicas en cotizaciones con estado: ${estadoNombre}`
      });
      return;
    }

    const tecnicaActual = cotizacion.detalles.flatMap(d => d.tecnicas || []).find(t => t.CotizacionTecnicaID === tecnicaID);
    const { value: costo } = await Swal.fire({
      title: "Asignar Costo de Técnica",
      input: "number",
      inputLabel: "Costo en pesos (COP)",
      inputPlaceholder: "Ej: 25000",
      inputValue: tecnicaActual?.CostoTecnica || 0,
      showCancelButton: true,
      confirmButtonText: "Guardar"
    });

    if (costo !== undefined) {
      try {
        await axios.put(`http://localhost:3000/api/cotizaciontecnicas/${tecnicaID}`, { CostoTecnica: parseFloat(costo) });
        Swal.fire({ icon: "success", title: "Costo asignado", text: "Total recalculado", timer: 2000, showConfirmButton: false });
        onActualizar();
        onClose();
      } catch (error) {
        Swal.fire("Error", "No se pudo asignar el costo", "error");
      }
    }
  };

  const estadoNombre = cotizacion.estado?.Nombre || "Pendiente";
  const puedeEditarCostos = estadoNombre === "Pendiente";
  const esAprobada = estadoNombre === "Aprobada";
  const esProcesada = estadoNombre === "Procesada";
  const esCancelada = estadoNombre === "Cancelada";

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: "rgba(0,0,0,0.5)", zIndex: 9999,
      overflow: "auto", padding: "20px"
    }}>
      <div style={{
        backgroundColor: 'white', borderRadius: '12px',
        maxWidth: '1200px', margin: '0 auto',
        boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
      }}>
        <div style={{
          background: 'linear-gradient(90deg, #1976d2 60%, #64b5f6 100%)',
          color: 'white', padding: '20px 30px',
          borderRadius: '12px 12px 0 0', display: 'flex',
          justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.5rem' }}>
              Cotización #{cotizacion.CotizacionID}
            </h2>
            <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', opacity: 0.9 }}>
              {new Date(cotizacion.FechaCotizacion).toLocaleDateString('es-CO', {
                year: 'numeric', month: 'long', day: 'numeric',
                hour: '2-digit', minute: '2-digit'
              })}
            </p>
          </div>
          <button onClick={onClose} style={{
            backgroundColor: 'transparent', border: '2px solid white',
            color: 'white', width: '40px', height: '40px',
            borderRadius: '50%', cursor: 'pointer',
            fontSize: '1.2rem', fontWeight: 'bold'
          }}>×</button>
        </div>

        <div style={{ padding: '30px' }}>
          {/* Cliente */}
          <div style={{ backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '8px', marginBottom: '25px' }}>
            <h5 style={{ color: '#333', marginBottom: '15px', fontWeight: 'bold' }}>
              Información del Cliente
            </h5>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
              <div>
                <p style={{ margin: 0, color: '#666', fontSize: '0.85rem' }}>Nombre</p>
                <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1rem' }}>
                  {cotizacion.usuario?.Nombre || "N/A"}
                </p>
              </div>
              <div>
                <p style={{ margin: 0, color: '#666', fontSize: '0.85rem' }}>Documento</p>
                <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1rem' }}>
                  {cotizacion.usuario?.DocumentoID || "N/A"}
                </p>
              </div>
              <div>
                <p style={{ margin: 0, color: '#666', fontSize: '0.85rem' }}>Correo</p>
                <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1rem' }}>
                  {cotizacion.usuario?.Correo || "N/A"}
                </p>
              </div>
              <div>
                <p style={{ margin: 0, color: '#666', fontSize: '0.85rem' }}>Teléfono</p>
                <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1rem' }}>
                  {cotizacion.usuario?.Telefono || "N/A"}
                </p>
              </div>
            </div>
          </div>

          {/* Resumen con estado actualizado */}
          <div style={{
            backgroundColor:
              esAprobada ? '#d4edda' :
                esCancelada ? '#f8d7da' :
                  esProcesada ? '#d1ecf1' :
                    '#fff3cd',
            border: `2px solid ${esAprobada ? '#28a745' :
              esCancelada ? '#dc3545' :
                esProcesada ? '#17a2b8' :
                  '#ffc107'}`,
            padding: '20px', borderRadius: '8px', marginBottom: '25px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div>
              <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: '500' }}>Estado</p>
              <p style={{
                margin: '5px 0 0 0', fontSize: '1.3rem', fontWeight: 'bold',
                color:
                  esAprobada ? '#155724' :
                    esCancelada ? '#721c24' :
                      esProcesada ? '#0c5460' :
                        '#856404'
              }}>{estadoNombre}</p>

              {esAprobada && (
                <button onClick={() => onConvertirAVenta(cotizacion.CotizacionID)} style={{
                  marginTop: '10px', padding: '8px 16px',
                  backgroundColor: '#17a2b8', color: 'white',
                  border: 'none', borderRadius: '6px',
                  cursor: 'pointer', fontSize: '0.9rem',
                  fontWeight: '600', display: 'flex',
                  alignItems: 'center', gap: '6px'
                }}>
                  <FaExchangeAlt /> Convertir a Venta
                </button>
              )}

              {esProcesada && (
                <p style={{
                  marginTop: '10px',
                  padding: '8px 12px',
                  backgroundColor: '#e7f3f5',
                  color: '#0c5460',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontWeight: '500',
                  margin: '10px 0 0 0'
                }}>
                  ✓ Esta cotización ya fue convertida a venta
                </p>
              )}

              {esCancelada && (
                <p style={{
                  marginTop: '10px',
                  padding: '8px 12px',
                  backgroundColor: '#f8d7da',
                  color: '#721c24',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontWeight: '500',
                  margin: '10px 0 0 0'
                }}>
                  Esta cotización fue cancelada
                </p>
              )}
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: '500' }}>
                Valor Total
              </p>
              <p style={{ margin: '5px 0 0 0', fontSize: '1.8rem', fontWeight: 'bold', color: '#28a745' }}>
                ${(cotizacion.ValorTotal || 0).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Resto del modal (productos, diseños, etc.) */}
          <h5 style={{ color: '#333', marginBottom: '20px', fontWeight: 'bold' }}>
            Detalles de Productos
          </h5>

          {cotizacion.detalles && cotizacion.detalles.length > 0 ? (
            cotizacion.detalles.map((detalle, index) => (
              <div key={detalle.DetalleCotizacionID} style={{
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '20px',
                backgroundColor: '#fafafa'
              }}>
                <div style={{
                  display: 'flex',
                  gap: '20px',
                  marginBottom: '20px',
                  alignItems: 'flex-start'
                }}>
                  <img
                    src={
                      detalle.TraePrenda
                        ? "https://via.placeholder.com/100?text=Prenda+Propia"
                        : (detalle.producto?.ImagenProducto || "https://via.placeholder.com/100")
                    }
                    alt={detalle.TraePrenda ? "Prenda propia" : detalle.producto?.Nombre}
                    style={{
                      width: '100px',
                      height: '100px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '1px solid #ddd'
                    }}
                  />

                  <div style={{ flex: 1 }}>
                    <h6 style={{
                      color: '#1976d2',
                      fontWeight: 'bold',
                      marginBottom: '10px'
                    }}>
                      Producto {index + 1}:{" "}
                      {detalle.TraePrenda
                        ? "Prenda llevada por el cliente"
                        : (detalle.producto?.Nombre || "Sin nombre")}
                    </h6>

                    {detalle.TraePrenda && (
                      <div style={{
                        backgroundColor: '#fff3cd',
                        padding: '10px',
                        borderRadius: '6px',
                        marginTop: '10px',
                        border: '1px solid #ffc107'
                      }}>
                        <p style={{ margin: 0, color: '#856404', fontSize: '0.9rem' }}>
                          <strong>Descripción de la prenda:</strong><br />
                          {detalle.PrendaDescripcion || "Sin descripción"}
                        </p>
                      </div>
                    )}

                    <p style={{ margin: '5px 0', color: '#555' }}>
                      <strong>Cantidad:</strong> {detalle.Cantidad} unidades
                    </p>
                  </div>
                </div>

                {detalle.tecnicas && detalle.tecnicas.length > 0 && (
                  <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
                    <h6 style={{ fontWeight: 'bold', marginBottom: '15px', color: '#6f42c1' }}>
                      Diseños Aplicados ({detalle.tecnicas.length})
                    </h6>
                    {detalle.tecnicas.map((tec) => (
                      <div key={tec.CotizacionTecnicaID} style={{
                        backgroundColor: 'white', border: '1px solid #e0e0e0',
                        borderRadius: '6px', padding: '15px', marginBottom: '10px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '15px' }}>
                          <div style={{ flex: 1 }}>
                            <p style={{ margin: '5px 0', fontSize: '0.95rem' }}>
                              <strong style={{ color: '#6f42c1' }}>Técnica:</strong> {tec.tecnica?.Nombre || "N/A"}
                            </p>
                            <p style={{ margin: '5px 0', fontSize: '0.95rem' }}>
                              <strong style={{ color: '#6f42c1' }}>Parte:</strong> {tec.parte?.Nombre || "N/A"}
                            </p>
                            {tec.Observaciones && (
                              <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#666' }}>
                                <strong>Observaciones:</strong> {tec.Observaciones}
                              </p>
                            )}
                            {tec.ImagenDiseño && (
                              <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#666' }}>
                                <FaImage style={{ marginRight: '5px' }} />
                                <strong>Diseño:</strong> {tec.ImagenDiseño}
                              </p>
                            )}
                          </div>
                          <div style={{ textAlign: 'right', minWidth: '150px' }}>
                            <p style={{ margin: '0 0 10px 0', fontSize: '1.2rem', fontWeight: 'bold', color: '#28a745' }}>
                              ${(tec.CostoTecnica || 0).toLocaleString()}
                            </p>
                            <button
                              onClick={() => handleAsignarCostoTecnica(tec.CotizacionTecnicaID)}
                              disabled={!puedeEditarCostos}
                              style={{
                                padding: '6px 12px',
                                backgroundColor: puedeEditarCostos ? '#ffc107' : '#6c757d',
                                color: puedeEditarCostos ? '#000' : '#fff',
                                border: 'none', borderRadius: '4px',
                                cursor: puedeEditarCostos ? 'pointer' : 'not-allowed',
                                fontSize: '0.8rem', fontWeight: '600',
                                display: 'flex', alignItems: 'center', gap: '5px'
                              }}
                            >
                              <FaDollarSign /> {puedeEditarCostos ? 'Asignar' : 'Bloqueado'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!detalle.TraePrenda && (
                  <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                      {detalle.tallas && detalle.tallas.length > 0 && (
                        <div style={{ fontSize: '0.9rem' }}>
                          <strong>Tallas:</strong> {detalle.tallas.map(t =>
                            `${t.talla?.Nombre} (${t.Cantidad} - $${(t.talla?.Precio || 0).toLocaleString()})`
                          ).join(', ')}
                        </div>
                      )}

                      {detalle.colores && detalle.colores.length > 0 && (
                        <div style={{ fontSize: '0.9rem' }}>
                          <strong>Colores:</strong> {detalle.colores.map(c =>
                            `${c.color?.Nombre} (${c.Cantidad})`
                          ).join(', ')}
                        </div>
                      )}

                      {detalle.insumos && detalle.insumos.length > 0 && (
                        <div style={{ fontSize: '0.9rem' }}>
                          <strong>Telas:</strong> {detalle.insumos.map(i => {
                            const nombreTela = i.insumo?.Nombre || "Tela";
                            const precioTela = i.insumo?.PrecioTela || 0;
                            const cantidad = i.CantidadRequerida || detalle.Cantidad;

                            return `${nombreTela} (+$${precioTela.toLocaleString()}) × ${cantidad}`;
                          }).join(', ')}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
              No hay detalles
            </p>
          )}
        </div>

        <div style={{
          borderTop: '1px solid #ddd', padding: '20px 30px',
          display: 'flex', justifyContent: 'flex-end'
        }}>
          <button onClick={onClose} style={{
            padding: '10px 20px', backgroundColor: '#6c757d',
            color: 'white', border: 'none', borderRadius: '6px',
            cursor: 'pointer', fontWeight: '600'
          }}>Cerrar</button>
        </div>
      </div>
    </div>
  );
};

export default Cotizaciones;