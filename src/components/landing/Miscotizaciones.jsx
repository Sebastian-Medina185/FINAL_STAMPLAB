import React, { useState, useEffect } from 'react';
import FooterComponent from './footer';
import NavbarComponent from './NavBarLanding';

const MisCotizaciones = () => {
    const [cotizaciones, setCotizaciones] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [cotizacionSeleccionada, setCotizacionSeleccionada] = useState(null);
    const [mostrarDetalle, setMostrarDetalle] = useState(false);
    const [documentoID, setDocumentoID] = useState(null);

    useEffect(() => {
        const usuarioStorage = localStorage.getItem("usuario");
        if (usuarioStorage) {
            const usuarioData = JSON.parse(usuarioStorage);
            setDocumentoID(usuarioData.DocumentoID);
        }
    }, []);

    useEffect(() => {
        if (documentoID) {
            cargarCotizaciones();
        }
    }, [documentoID]);

    const cargarCotizaciones = async () => {
        try {
            const response = await fetch(`http://localhost:3000/api/cotizaciones/usuario/${documentoID}`);
            const data = await response.json();
            setCotizaciones(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error al cargar cotizaciones:', error);
            setCotizaciones([]);
        } finally {
            setCargando(false);
        }
    };

    const verDetalle = async (cotizacionID) => {
        try {
            const response = await fetch(`http://localhost:3000/api/cotizaciones/${cotizacionID}`);
            const data = await response.json();
            setCotizacionSeleccionada(data);
            setMostrarDetalle(true);
        } catch (error) {
            console.error('Error al cargar detalle:', error);
        }
    };

    const formatearFecha = (fecha) => {
        return new Date(fecha).toLocaleDateString('es-CO', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const obtenerEstadoInfo = (estadoNombre) => {
        const estados = {
            'Pendiente': { bg: '#ffc107', color: '#000' },
            'Aprobada': { bg: '#28a745', color: '#fff' },
            'Rechazada': { bg: '#dc3545', color: '#fff' },
            'Procesada': { bg: '#17a2b8', color: '#fff' }
        };
        return estados[estadoNombre] || { bg: '#6c757d', color: '#fff' };
    };

    if (cargando) {
        return (
            <div style={{ padding: '60px', textAlign: 'center' }}>
                <div style={{
                    width: '50px',
                    height: '50px',
                    border: '4px solid #f3f3f3',
                    borderTop: '4px solid #1976d2',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    margin: '0 auto 20px'
                }} />
                <p style={{ color: '#666' }}>Cargando tus cotizaciones...</p>
                <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
            </div>
        );
    }

    return (

        <>

            <NavbarComponent></NavbarComponent>

            <div style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
                <h1 style={{
                    fontSize: '2rem',
                    fontWeight: 'bold',
                    color: '#000000',
                    marginBottom: '30px',
                    textAlign: 'center'
                }}>
                    Mis Cotizaciones
                </h1>

                {cotizaciones.length === 0 ? (
                    <div style={{
                        backgroundColor: '#f8f9fa',
                        padding: '60px',
                        borderRadius: '12px',
                        textAlign: 'center'
                    }}>
                        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" style={{ margin: '0 auto 20px' }}>
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                            <polyline points="10 9 9 9 8 9" />
                        </svg>
                        <h3 style={{ color: '#666', marginBottom: '10px' }}>No tienes cotizaciones aún</h3>
                        <p style={{ color: '#999' }}>Cuando realices una cotización, aparecerá aquí</p>
                    </div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                        gap: '20px'
                    }}>
                        {cotizaciones.map((cot) => {
                            const estadoInfo = obtenerEstadoInfo(cot.estado?.Nombre || 'Pendiente');
                            const primerDetalle = cot.detalles?.[0] || {};
                            const esPrendaPropia = primerDetalle.TraePrenda;

                            return (
                                <div
                                    key={cot.CotizacionID}
                                    style={{
                                        backgroundColor: 'white',
                                        border: '1px solid #e0e0e0',
                                        borderRadius: '12px',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                        transition: 'transform 0.2s, box-shadow 0.2s',
                                        cursor: 'pointer'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-4px)';
                                        e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.15)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                                    }}
                                >
                                    <div style={{
                                        background: 'linear-gradient(135deg, #1976d2 0%, #64b5f6 100%)',
                                        padding: '15px 20px',
                                        color: 'white'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>
                                                Cotización #{cot.CotizacionID}
                                            </span>
                                            <span style={{
                                                backgroundColor: estadoInfo.bg,
                                                color: estadoInfo.color,
                                                padding: '4px 12px',
                                                borderRadius: '12px',
                                                fontSize: '0.85rem',
                                                fontWeight: '600'
                                            }}>
                                                {cot.estado?.Nombre || 'Pendiente'}
                                            </span>
                                        </div>
                                        <p style={{ margin: '5px 0 0 0', fontSize: '0.85rem', opacity: 0.9 }}>
                                            {formatearFecha(cot.FechaCotizacion)}
                                        </p>
                                    </div>

                                    <div style={{ padding: '20px' }}>
                                        <div style={{
                                            display: 'flex',
                                            gap: '15px',
                                            marginBottom: '15px',
                                            alignItems: 'center'
                                        }}>
                                            <div style={{
                                                width: '80px',
                                                height: '80px',
                                                backgroundColor: '#f0f0f0',
                                                borderRadius: '8px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                overflow: 'hidden',
                                                border: '2px solid #e0e0e0'
                                            }}>
                                                {esPrendaPropia ? (
                                                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2">
                                                        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                                                        <line x1="3" y1="6" x2="21" y2="6" />
                                                        <path d="M16 10a4 4 0 0 1-8 0" />
                                                    </svg>
                                                ) : (
                                                    primerDetalle.producto?.ImagenProducto ? (
                                                        <img
                                                            src={primerDetalle.producto.ImagenProducto}
                                                            alt="Producto"
                                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                        />
                                                    ) : (
                                                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2">
                                                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                                            <circle cx="8.5" cy="8.5" r="1.5" />
                                                            <polyline points="21 15 16 10 5 21" />
                                                        </svg>
                                                    )
                                                )}
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <p style={{
                                                    margin: 0,
                                                    fontWeight: 'bold',
                                                    fontSize: '1rem',
                                                    color: '#333',
                                                    marginBottom: '5px'
                                                }}>
                                                    {esPrendaPropia
                                                        ? "Tu prenda personalizada"
                                                        : (primerDetalle.producto?.Nombre || "Producto")}
                                                </p>
                                                <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
                                                    {cot.detalles?.length || 0} {cot.detalles?.length === 1 ? 'producto' : 'productos'}
                                                </p>
                                            </div>
                                        </div>

                                        <div style={{
                                            backgroundColor: '#f8f9fa',
                                            padding: '12px',
                                            borderRadius: '8px',
                                            marginBottom: '15px'
                                        }}>
                                            <p style={{ margin: 0, color: '#666', fontSize: '0.85rem' }}>Valor Total</p>
                                            <p style={{
                                                margin: '5px 0 0 0',
                                                fontSize: '1.5rem',
                                                fontWeight: 'bold',
                                                color: '#28a745'
                                            }}>
                                                ${(cot.ValorTotal || 0).toLocaleString()}
                                            </p>
                                        </div>

                                        <button
                                            onClick={() => verDetalle(cot.CotizacionID)}
                                            style={{
                                                width: '100%',
                                                padding: '12px',
                                                backgroundColor: '#1976d2',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '8px',
                                                fontSize: '0.95rem',
                                                fontWeight: '600',
                                                cursor: 'pointer',
                                                transition: 'background-color 0.2s'
                                            }}
                                            onMouseEnter={(e) => e.target.style.backgroundColor = '#1565c0'}
                                            onMouseLeave={(e) => e.target.style.backgroundColor = '#1976d2'}
                                        >
                                            Ver Detalle Completo
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {mostrarDetalle && cotizacionSeleccionada && (
                    <ModalDetalleCotizacion
                        cotizacion={cotizacionSeleccionada}
                        onClose={() => {
                            setMostrarDetalle(false);
                            setCotizacionSeleccionada(null);
                        }}
                    />
                )}
            </div>

            <FooterComponent></FooterComponent>

        </>

    );
};

const ModalDetalleCotizacion = ({ cotizacion, onClose }) => {
    const formatearFecha = (fecha) => {
        return new Date(fecha).toLocaleDateString('es-CO', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const estadoInfo = {
        'Pendiente': { bg: '#ffc107', color: '#000' },
        'Aprobada': { bg: '#28a745', color: '#fff' },
        'Rechazada': { bg: '#dc3545', color: '#fff' },
        'Procesada': { bg: '#17a2b8', color: '#fff' }
    };

    const estadoNombre = cotizacion.estado?.Nombre || 'Pendiente';
    const estilo = estadoInfo[estadoNombre] || { bg: '#6c757d', color: '#fff' };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
            overflowY: 'auto'
        }}>
            <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                maxWidth: '900px',
                width: '100%',
                maxHeight: '90vh',
                overflow: 'hidden',
                boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
                display: 'flex',
                flexDirection: 'column'
            }}>
                <div style={{
                    background: 'linear-gradient(90deg, #1976d2 60%, #64b5f6 100%)',
                    color: 'white',
                    padding: '25px 30px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 'bold' }}>
                            Cotización #{cotizacion.CotizacionID}
                        </h2>
                        <p style={{ margin: '5px 0 0 0', fontSize: '0.95rem', opacity: 0.9 }}>
                            {formatearFecha(cotizacion.FechaCotizacion)}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            backgroundColor: 'transparent',
                            border: '2px solid white',
                            color: 'white',
                            width: '45px',
                            height: '45px',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            fontSize: '1.5rem',
                            fontWeight: 'bold'
                        }}
                    >
                        ×
                    </button>
                </div>

                <div style={{ padding: '30px', overflowY: 'auto', flex: 1 }}>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '20px',
                        marginBottom: '30px'
                    }}>
                        <div style={{
                            backgroundColor: '#f8f9fa',
                            padding: '20px',
                            borderRadius: '10px',
                            border: '1px solid #e0e0e0'
                        }}>
                            <h6 style={{ color: '#666', fontSize: '0.85rem', marginBottom: '10px', fontWeight: '600' }}>
                                ESTADO
                            </h6>
                            <span style={{
                                display: 'inline-block',
                                backgroundColor: estilo.bg,
                                color: estilo.color,
                                padding: '8px 20px',
                                borderRadius: '20px',
                                fontSize: '1rem',
                                fontWeight: 'bold'
                            }}>
                                {estadoNombre}
                            </span>
                        </div>

                        <div style={{
                            backgroundColor: '#d4edda',
                            padding: '20px',
                            borderRadius: '10px',
                            border: '2px solid #28a745'
                        }}>
                            <h6 style={{ color: '#155724', fontSize: '0.85rem', marginBottom: '10px', fontWeight: '600' }}>
                                VALOR TOTAL
                            </h6>
                            <p style={{ margin: 0, fontSize: '1.8rem', fontWeight: 'bold', color: '#28a745' }}>
                                ${(cotizacion.ValorTotal || 0).toLocaleString()}
                            </p>
                        </div>
                    </div>

                    <h5 style={{
                        color: '#333',
                        marginBottom: '20px',
                        fontWeight: 'bold',
                        fontSize: '1.2rem',
                        borderBottom: '2px solid #1976d2',
                        paddingBottom: '10px'
                    }}>
                        Detalles de tu Cotización
                    </h5>

                    {cotizacion.detalles && cotizacion.detalles.map((detalle, index) => {
                        const esPrendaPropia = detalle.TraePrenda;

                        return (
                            <div
                                key={index}
                                style={{
                                    border: '1px solid #e0e0e0',
                                    borderRadius: '10px',
                                    padding: '20px',
                                    backgroundColor: '#fafafa',
                                    marginBottom: '15px'
                                }}
                            >
                                <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', alignItems: 'flex-start' }}>
                                    <div style={{
                                        width: '100px',
                                        height: '100px',
                                        backgroundColor: '#f0f0f0',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        overflow: 'hidden',
                                        border: '1px solid #ddd'
                                    }}>
                                        {esPrendaPropia ? (
                                            <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2">
                                                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                                                <line x1="3" y1="6" x2="21" y2="6" />
                                                <path d="M16 10a4 4 0 0 1-8 0" />
                                            </svg>
                                        ) : (
                                            detalle.producto?.ImagenProducto ? (
                                                <img
                                                    src={detalle.producto.ImagenProducto}
                                                    alt="Producto"
                                                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover' }}
                                                />
                                            ) : (
                                                <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2">
                                                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                                </svg>
                                            )
                                        )}
                                    </div>

                                    <div style={{ flex: 1 }}>
                                        <h6 style={{ color: '#1976d2', fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '10px' }}>
                                            {esPrendaPropia
                                                ? "🛍️ Tu prenda personalizada"
                                                : (detalle.producto?.Nombre || "Producto")}
                                        </h6>

                                        {esPrendaPropia && (
                                            <div style={{
                                                backgroundColor: '#fff3cd',
                                                padding: '12px',
                                                borderRadius: '8px',
                                                marginBottom: '10px',
                                                border: '1px solid #ffc107'
                                            }}>
                                                <p style={{ margin: 0, color: '#856404', fontSize: '0.9rem', fontWeight: '600' }}>
                                                    📝 Descripción de tu prenda:
                                                </p>
                                                <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '0.9rem' }}>
                                                    {detalle.PrendaDescripcion || "Sin descripción"}
                                                </p>
                                            </div>
                                        )}

                                        <p style={{ margin: '5px 0', color: '#666' }}>
                                            <strong>Cantidad:</strong> {detalle.Cantidad} {detalle.Cantidad === 1 ? 'unidad' : 'unidades'}
                                        </p>
                                    </div>
                                </div>

                                {/* SECCIÓN NUEVA: Mostrar Telas cuando no hay producto */}
                                {!esPrendaPropia && detalle.insumos && detalle.insumos.length > 0 && (
                                    <div style={{
                                        backgroundColor: '#e3f2fd',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        marginBottom: '15px',
                                        border: '1px solid #90caf9'
                                    }}>
                                        <p style={{ margin: 0, color: '#1565c0', fontSize: '0.9rem', fontWeight: '600', marginBottom: '8px' }}>
                                            Telas seleccionadas:
                                        </p>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                            {detalle.insumos.map((insumo, idx) => (
                                                <div
                                                    key={idx}
                                                    style={{
                                                        backgroundColor: 'white',
                                                        padding: '6px 12px',
                                                        borderRadius: '6px',
                                                        border: '1px solid #90caf9',
                                                        fontSize: '0.85rem'
                                                    }}
                                                >
                                                    <strong>{insumo.insumo?.Nombre || "Tela"}</strong>
                                                    {insumo.insumo?.PrecioTela && (
                                                        <span style={{ color: '#28a745', marginLeft: '8px' }}>
                                                            (+${insumo.insumo.PrecioTela.toLocaleString()})
                                                        </span>
                                                    )}
                                                    <span style={{ color: '#666', marginLeft: '8px' }}>
                                                        × {insumo.CantidadRequerida || detalle.Cantidad}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {detalle.tecnicas && detalle.tecnicas.length > 0 && (
                                    <div style={{
                                        marginTop: '15px',
                                        paddingTop: '15px',
                                        borderTop: '1px solid #ddd'
                                    }}>
                                        <h6 style={{ fontWeight: 'bold', marginBottom: '15px', color: '#1976d2' }}>
                                            Diseños Aplicados ({detalle.tecnicas.length})
                                        </h6>

                                        {detalle.tecnicas.map((tec, idx) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    backgroundColor: 'white',
                                                    border: '1px solid #e0e0e0',
                                                    borderRadius: '8px',
                                                    padding: '15px',
                                                    marginBottom: '10px'
                                                }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                    <div style={{ flex: 1 }}>
                                                        <p style={{ margin: '5px 0', fontSize: '0.95rem' }}>
                                                            <strong style={{ color: '#1976d2' }}>Técnica:</strong> {tec.tecnica?.Nombre || "N/A"}
                                                        </p>
                                                        <p style={{ margin: '5px 0', fontSize: '0.95rem' }}>
                                                            <strong style={{ color: '#1976d2' }}>Aplicado en:</strong> {tec.parte?.Nombre || "N/A"}
                                                        </p>
                                                        {tec.Observaciones && (
                                                            <p style={{ margin: '10px 0 0 0', fontSize: '0.9rem', color: '#666', fontStyle: 'italic' }}>
                                                                "{tec.Observaciones}"
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div style={{ textAlign: 'right', minWidth: '100px' }}>
                                                        <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: '#28a745' }}>
                                                            ${(tec.CostoTecnica || 0).toLocaleString()}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {!esPrendaPropia && (
                                    <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                                            {detalle.tallas && detalle.tallas.length > 0 && (
                                                <div style={{ fontSize: '0.9rem' }}>
                                                    <strong>Tallas:</strong> {detalle.tallas.map(t =>
                                                        `${t.talla?.Nombre} (${t.Cantidad})`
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
                                                    <strong>Telas:</strong> {detalle.insumos.map(i =>
                                                        `${i.insumo?.Nombre || "Tela"} (${i.CantidadRequerida || detalle.Cantidad})`
                                                    ).join(', ')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div style={{
                    borderTop: '1px solid #e0e0e0',
                    padding: '20px 30px',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    backgroundColor: '#f8f9fa'
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            padding: '10px 25px',
                            backgroundColor: '#6c757d',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '600',
                            fontSize: '0.95rem'
                        }}
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MisCotizaciones;