import { Container, Row, Col, Card, Button, Badge, InputGroup, Form, Spinner, Alert } from "react-bootstrap";
import { useState, useEffect } from "react";
import NavbarComponent from "./NavBarLanding";
import FooterComponent from "./footer";

const Servicios = () => {
    const [tecnicas, setTecnicas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [busqueda, setBusqueda] = useState("");

    useEffect(() => {
        cargarTecnicas();
    }, []);

    const cargarTecnicas = async () => {
        try {
            setLoading(true);
            const response = await fetch('http://localhost:3000/api/tecnicas');
            if (!response.ok) {
                throw new Error('Error al cargar las técnicas');
            }
            const data = await response.json();
            setTecnicas(data.datos || data || []);
        } catch (err) {
            console.error('Error:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Filtrar técnicas por búsqueda
    const tecnicasFiltradas = tecnicas.filter(t => 
        t.Nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
        t.Descripcion?.toLowerCase().includes(busqueda.toLowerCase())
    );

    // Obtener imagen por defecto según el nombre
    const obtenerImagenTecnica = (tecnica) => {
        if (tecnica.imagenTecnica) return tecnica.imagenTecnica;
        
        const imagenesPorDefecto = {
            'serigrafía': 'https://cdn.shopify.com/s/files/1/0240/5856/0608/files/serigrafia-impresion-permeografica-branddu.webp?v=1701425637',
            'sublimación': 'https://www.brildor.com/blog/wp-content/uploads/2014/04/cabecera-que-es-la-sublimacion-2-1024x581.jpg',
            'bordado': 'https://cursos.artesdeolga.com/wp-content/uploads/2015/12/curso-bordado.jpg',
            'vinilo': 'https://alianzadigitalsyp.com/wp-content/uploads/2020/09/vinilo-adhesivo-textil-para-corte-alianza-digital-syp.jpg'
        };

        const nombre = tecnica.Nombre?.toLowerCase() || '';
        for (const [key, imagen] of Object.entries(imagenesPorDefecto)) {
            if (nombre.includes(key)) return imagen;
        }

        return 'https://via.placeholder.com/400x250?text=Técnica+de+Estampado';
    };

    return (
        <>
            <NavbarComponent />
            
            {/* Hero Section */}
            <section 
                className="py-5 text-white text-center" 
                style={{ 
                    background: "linear-gradient(135deg, #1976d2 0%, #64b5f6 100%)",
                    minHeight: "300px",
                    display: "flex",
                    alignItems: "center"
                }}
            >
                <Container>
                    <h1 className="fw-bold mb-3" style={{ fontSize: "3rem", textShadow: "2px 2px 4px rgba(0,0,0,0.2)" }}>
                        Nuestras Técnicas de Estampado
                    </h1>
                    <p className="lead mb-4" style={{ fontSize: "1.3rem", maxWidth: "700px", margin: "0 auto" }}>
                        Transformamos tus ideas en prendas únicas con las mejores técnicas del mercado
                    </p>
                    <div className="d-flex justify-content-center gap-3 flex-wrap">
                        <div className="text-center">
                            <h3 className="fw-bold mb-0">5+</h3>
                            <small>Años de experiencia</small>
                        </div>
                        <div className="border-start border-white mx-3"></div>
                        <div className="text-center">
                            <h3 className="fw-bold mb-0">100%</h3>
                            <small>Calidad garantizada</small>
                        </div>
                    </div>
                </Container>
            </section>

            {/* Sección Principal */}
            <section className="py-5" style={{ backgroundColor: "#f8f9fa" }}>
                <Container>
                    {/* Buscador */}
                    <Row className="mb-4">
                        <Col lg={6} className="mx-auto">
                            <InputGroup size="lg" className="shadow-sm">
                                <InputGroup.Text style={{ backgroundColor: "white", border: "2px solid #1976d2" }}>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="20" height="20"
                                        viewBox="0 0 16 16"
                                        fill="#1976d2"
                                    >
                                        <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001l3.85 3.85a1 1 0 0 0 1.415-1.415l-3.85-3.85h-.017zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z" />
                                    </svg>
                                </InputGroup.Text>
                                <Form.Control 
                                    placeholder="Buscar técnica de estampado..." 
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    style={{ border: "2px solid #1976d2", borderLeft: "none" }}
                                />
                            </InputGroup>
                        </Col>
                    </Row>

                    {/* Loading */}
                    {loading && (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" style={{ width: "3rem", height: "3rem" }} />
                            <p className="mt-3 text-muted fs-5">Cargando técnicas disponibles...</p>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <Alert variant="danger" className="text-center">
                            <Alert.Heading>Error al cargar las técnicas</Alert.Heading>
                            <p>{error}</p>
                            <Button variant="outline-danger" onClick={cargarTecnicas}>
                                Reintentar
                            </Button>
                        </Alert>
                    )}

                    {/* Grid de Técnicas */}
                    {!loading && !error && (
                        <>
                            {tecnicasFiltradas.length === 0 ? (
                                <div className="text-center py-5">
                                    <h4 className="text-muted">No se encontraron técnicas</h4>
                                    <p>Intenta con otra búsqueda</p>
                                </div>
                            ) : (
                                <Row className="g-4">
                                    {tecnicasFiltradas.map((tecnica, index) => (
                                        <Col md={6} lg={3} key={tecnica.TecnicaID || index}>
                                            <Card 
                                                className="h-100 shadow-sm border-0"
                                                style={{
                                                    transition: "all 0.3s ease",
                                                    cursor: "pointer"
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.transform = "translateY(-10px)";
                                                    e.currentTarget.style.boxShadow = "0 10px 30px rgba(0,0,0,0.2)";
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.transform = "translateY(0)";
                                                    e.currentTarget.style.boxShadow = "";
                                                }}
                                            >
                                                {/* Imagen con overlay */}
                                                <div style={{ position: "relative", overflow: "hidden" }}>
                                                    <Card.Img
                                                        variant="top"
                                                        src={obtenerImagenTecnica(tecnica)}
                                                        style={{ 
                                                            height: "220px", 
                                                            objectFit: "cover",
                                                            transition: "transform 0.3s"
                                                        }}
                                                        onError={(e) => {
                                                            e.target.src = 'https://via.placeholder.com/400x250?text=Técnica';
                                                        }}
                                                        onMouseEnter={(e) => {
                                                            e.target.style.transform = "scale(1.1)";
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            e.target.style.transform = "scale(1)";
                                                        }}
                                                    />
                                                    
                                                    {/* Badge superpuesto */}
                                                    <div style={{ 
                                                        position: "absolute", 
                                                        top: "15px", 
                                                        right: "15px" 
                                                    }}>
                                                        {tecnica.Estado ? (
                                                            <Badge 
                                                                bg="success" 
                                                                className="px-3 py-2 shadow"
                                                                style={{ fontSize: "0.9rem" }}
                                                            >
                                                                Disponible
                                                            </Badge>
                                                        ) : (
                                                            <Badge 
                                                                bg="secondary" 
                                                                className="px-3 py-2 shadow"
                                                                style={{ fontSize: "0.9rem" }}
                                                            >
                                                                No disponible
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>

                                                <Card.Body className="d-flex flex-column">
                                                    <Card.Title className="fw-bold text-primary mb-3">
                                                        {tecnica.Nombre}
                                                    </Card.Title>
                                                    
                                                    <Card.Text className="flex-grow-1 text-muted">
                                                        {tecnica.Descripcion || "Técnica de estampado profesional de alta calidad para tus prendas."}
                                                    </Card.Text>

                                                    {/* Características destacadas */}
                                                    {tecnica.Estado && (
                                                        <div className="mb-3 p-2 bg-light rounded">
                                                            <small className="d-flex align-items-center mb-1">
                                                                <span className="text-success me-2">✓</span>
                                                                <strong>Alta durabilidad</strong>
                                                            </small>
                                                            <small className="d-flex align-items-center mb-1">
                                                                <span className="text-success me-2">✓</span>
                                                                <strong>Acabado profesional</strong>
                                                            </small>
                                                            <small className="d-flex align-items-center">
                                                                <span className="text-success me-2">✓</span>
                                                                <strong>Resistente al lavado</strong>
                                                            </small>
                                                        </div>
                                                    )}

                                                    {/* Botón de acción */}
                                                    {tecnica.Estado ? (
                                                        <Button 
                                                            variant="primary" 
                                                            className="w-100 fw-bold"
                                                            onClick={() => window.location.href = '/cotizacionesLanding'}
                                                        >
                                                            Solicitar Servicio
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            variant="secondary"
                                                            className="w-100 fw-bold"
                                                            disabled
                                                        >
                                                            No disponible
                                                        </Button>
                                                    )}
                                                </Card.Body>
                                            </Card>
                                        </Col>
                                    ))}
                                </Row>
                            )}
                        </>
                    )}
                </Container>
            </section>

            {/* Sección de Por Qué Elegirnos */}
            <section className="py-5 bg-white">
                <Container>
                    <h2 className="text-center fw-bold mb-5" style={{ color: "#1976d2" }}>
                        ¿Por qué elegir nuestros servicios?
                    </h2>
                    <Row className="g-4">
                        <Col md={4}>
                            <Card className="border-0 text-center h-100">
                                <Card.Body>
                                    <div 
                                        className="rounded-circle bg-primary bg-opacity-10 d-inline-flex align-items-center justify-content-center mb-3"
                                        style={{ width: "80px", height: "80px" }}
                                    >
                                        <span style={{ fontSize: "2.5rem" }}></span>
                                    </div>
                                    <h5 className="fw-bold mb-3">Diseño Personalizado</h5>
                                    <p className="text-muted">
                                        Creamos diseños únicos adaptados completamente a tus necesidades y preferencias
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col md={4}>
                            <Card className="border-0 text-center h-100">
                                <Card.Body>
                                    <div 
                                        className="rounded-circle bg-success bg-opacity-10 d-inline-flex align-items-center justify-content-center mb-3"
                                        style={{ width: "80px", height: "80px" }}
                                    >
                                        <span style={{ fontSize: "2.5rem" }}></span>
                                    </div>
                                    <h5 className="fw-bold mb-3">Entrega Rápida</h5>
                                    <p className="text-muted">
                                        Tiempos de producción optimizados sin sacrificar la calidad del producto final
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col md={4}>
                            <Card className="border-0 text-center h-100">
                                <Card.Body>
                                    <div 
                                        className="rounded-circle bg-warning bg-opacity-10 d-inline-flex align-items-center justify-content-center mb-3"
                                        style={{ width: "80px", height: "80px" }}
                                    >
                                        <span style={{ fontSize: "2.5rem" }}></span>
                                    </div>
                                    <h5 className="fw-bold mb-3">Calidad Superior</h5>
                                    <p className="text-muted">
                                        Utilizamos materiales premium y técnicas profesionales en cada trabajo
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* Sección de Proceso */}
            <section className="py-5" style={{ backgroundColor: "#f8f9fa" }}>
                <Container>
                    <h2 className="text-center fw-bold mb-5" style={{ color: "#1976d2" }}>
                        Nuestro Proceso de Trabajo
                    </h2>
                    <Row className="g-4">
                        {[
                            { num: "1", titulo: "Consulta", desc: "Cuéntanos tu idea y te asesoramos sobre la mejor técnica" },
                            { num: "2", titulo: "Diseño", desc: "Creamos o adaptamos el diseño según tus especificaciones" },
                            { num: "3", titulo: "Producción", desc: "Aplicamos la técnica seleccionada con precisión" },
                            { num: "4", titulo: "Entrega", desc: "Recibe tu producto terminado en el tiempo acordado" }
                        ].map((paso, idx) => (
                            <Col md={3} key={idx}>
                                <div className="text-center">
                                    <div 
                                        className="rounded-circle bg-primary text-white fw-bold d-inline-flex align-items-center justify-content-center mb-3"
                                        style={{ width: "60px", height: "60px", fontSize: "1.5rem" }}
                                    >
                                        {paso.num}
                                    </div>
                                    <h5 className="fw-bold mb-2">{paso.titulo}</h5>
                                    <p className="text-muted">{paso.desc}</p>
                                </div>
                            </Col>
                        ))}
                    </Row>
                </Container>
            </section>

            {/* Call to Action */}
            <section 
                className="py-5 text-white text-center"
                style={{ 
                    background: "linear-gradient(135deg, #1976d2 0%, #64b5f6 100%)"
                }}
            >
                <Container>
                    <h2 className="fw-bold mb-3">¿Listo para crear algo increíble?</h2>
                    <p className="lead mb-4">Contáctanos y comencemos tu proyecto hoy mismo</p>
                    <Button 
                        variant="light" 
                        size="lg" 
                        className="fw-bold px-5"
                        onClick={() => window.location.href = '/cotizacionesLanding'}
                    >
                        Solicitar Cotización
                    </Button>
                </Container>
            </section>
            <FooterComponent />
        </>
    );
};

export default Servicios;