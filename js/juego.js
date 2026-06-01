// juego.js

let dinero = 100;
let reputacion = 100;
let etica = 100;

let preguntaActual = 0;
let opcionSeleccionada = null;
let modoJuego = 'single'; // 'single' o 'multi'

// Estado Multijugador
let votoActual = 0; // 0: CEO, 1: Finanzas, 2: RRHH, 3: Marketing
let votosRegistrados = [null, null, null, null];
const roles = ["ceo", "finanzas", "rrhh", "marketing"];
const rolEspanol = ["CEO 👑", "Director de Finanzas 💸", "Director de RRHH 🤝", "Director de Marketing 📢"];

// Historial de decisiones para consecuencias (branching)
let indicesElegidos = [];

/* ELEMENTOS DOM */
const pregunta = document.getElementById("pregunta");
const btn1 = document.getElementById("btn1");
const btn2 = document.getElementById("btn2");
const btn3 = document.getElementById("btn3");
const consequenceText = document.getElementById("consequenceText");
const moneyBar = document.getElementById("moneyBar");
const reputationBar = document.getElementById("reputationBar");
const ethicsBar = document.getElementById("ethicsBar");
const nivel = document.getElementById("nivel");
const nextBtn = document.getElementById("nextBtn");
const ceoAvatar = document.getElementById("ceoAvatar");
const ceoExpressions = document.getElementById("ceoExpressions");
const notificationsContainer = document.getElementById("notificationsContainer");
const floatingContainer = document.getElementById("floatingContainer");
const gameCard = document.getElementById("gameCard");

// Elementos de Modo
const modeSelectionScreen = document.getElementById("modeSelectionScreen");
const mainGameContainer = document.getElementById("mainGameContainer");
const btnSingleplayer = document.getElementById("btnSingleplayer");
const btnMultiplayer = document.getElementById("btnMultiplayer");
const multiplayerVotePanel = document.getElementById("multiplayerVotePanel");
const turnOverlay = document.getElementById("turnOverlay");
const turnIcon = document.getElementById("turnIcon");
const turnRoleName = document.getElementById("turnRoleName");
const turnRoleDesc = document.getElementById("turnRoleDesc");
const btnStartTurn = document.getElementById("btnStartTurn");

const rolIconos = ["👑", "💸", "🤝", "📢"];
const rolDescripciones = [
    "Lidera el consejo y desempata",
    "Protege las arcas de la empresa",
    "Garantiza la paz y el talento",
    "Vende una visión al mundo"
];

/* AVATARES DEL CEO */
const avatares = {
    normal: "https://cdn-icons-png.flaticon.com/512/3135/3135715.png",
    relajado: "https://cdn-icons-png.flaticon.com/512/3556/3556089.png",
    cansado: "https://cdn-icons-png.flaticon.com/512/4495/4495532.png",
    corrupto: "https://cdn-icons-png.flaticon.com/512/747/747376.png",
    arrogante: "https://cdn-icons-png.flaticon.com/512/3556/3556098.png"
};

// Contexto de Audio
let audioContext = null;

function inicializarAudio(){
    try {
        if(!audioContext){
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    } catch(e){
        console.log("Audio no disponible");
    }
}

/* CANVAS DE PARTÍCULAS */
let canvas = document.getElementById("particleCanvas");
let ctx = null;
let particles = [];
const maxParticles = 50;
let mouse = { x: null, y: null };

function iniciarCanvas() {
    if(!canvas) return;
    ctx = canvas.getContext("2d");
    redimensionarCanvas();
    window.addEventListener("resize", redimensionarCanvas);
    window.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });
    
    // Crear partículas
    for (let i = 0; i < maxParticles; i++) {
        particles.push(crearParticula());
    }
    
    requestAnimationFrame(actualizarParticulas);
}

function redimensionarCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function crearParticula(x = null, y = null) {
    return {
        x: x !== null ? x : Math.random() * canvas.width,
        y: y !== null ? y : Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5 - 0.2,
        radius: Math.random() * 2 + 1,
        alpha: Math.random() * 0.4 + 0.1,
        color: Math.random() < 0.5 ? "cyan" : "fuchsia"
    };
}

function actualizarParticulas() {
    if(!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        
        // Atracción al ratón
        if (mouse.x !== null && mouse.y !== null) {
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 150) {
                p.x += dx * 0.003;
                p.y += dy * 0.003;
            }
        }
        
        // Bucle en bordes
        if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
            particles[idx] = crearParticula(null, canvas.height + 5);
        }
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color === "cyan" ? `rgba(34, 211, 238, ${p.alpha})` : `rgba(232, 121, 249, ${p.alpha})`;
        ctx.fill();
    });
    
    requestAnimationFrame(actualizarParticulas);
}

/* HISTORIA Y DILEMAS */
const preguntas = [
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "El servidor principal ha caído y el costo de la licencia oficial es prohibitivo. Un programador te ofrece una versión 'crackeada' que funciona perfectamente.",
        opciones: [
            {
                texto: "Instalar la versión pirata para mantener la app viva",
                dinero: 25, reputacion: -15, etica: -35,
                consecuencia: "La app vuelve a estar online y ahorraste miles de dólares, pero vives con el miedo a una auditoría legal o un malware oculto."
            },
            {
                texto: "Comprar la licencia oficial y agotar tus fondos",
                dinero: -40, reputacion: 10, etica: 25,
                consecuencia: "Garantizas legalidad y estabilidad, pero ahora no tienes claro si podrás pagar la nómina completa el próximo mes."
            },
            {
                texto: "Intentar migrar a Open Source en caliente",
                dinero: -10, reputacion: -15, etica: 15,
                consecuencia: "La migración falló parcialmente. El servicio estuvo intermitente por 48 horas y perdiste tracción."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Falta una semana para la demo con el inversor principal y el sistema tiene errores graves. Tu equipo está al límite físico y mental.",
        opciones: [
            {
                texto: "Exigir 'Crunch' total: turnos de 16 horas hasta la demo",
                dinero: 25, reputacion: 5, etica: -30,
                consecuencia: "La demo fue un éxito rotundo y aseguraste la inversión, pero tu mejor programador ha presentado su renuncia por agotamiento."
            },
            {
                texto: "Pagar horas extra dobles y contratar refuerzos externos",
                dinero: -30, reputacion: 15, etica: 25,
                consecuencia: "El equipo se siente respetado y la demo funcionó, pero el gasto extra ha dejado a la startup en una posición financiera muy difícil."
            },
            {
                texto: "Retrasar la demo para priorizar la salud del equipo",
                dinero: -20, reputacion: -10, etica: 30,
                consecuencia: "Evitaste el burnout, pero el inversor ha perdido interés y ha reducido su oferta de financiación drásticamente."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Tu landing page asegura que usas IA avanzada, pero en realidad el proceso es manual y lo hacen becarios de forma oculta.",
        opciones: [
            {
                texto: "Mantener la publicidad de 'IA' mientras el código madura",
                dinero: 35, reputacion: 5, etica: -30,
                consecuencia: "Las ventas se disparan y los inversores están felices, pero los becarios están empezando a quejarse de su carga de trabajo secreta."
            },
            {
                texto: "Corregir el texto a 'Procesamiento asistido' y ser honestos",
                dinero: -20, reputacion: 25, etica: 30,
                consecuencia: "Ganas una reputación de transparencia inusual, aunque el crecimiento de usuarios se ha frenado notablemente."
            },
            {
                texto: "Subcontratar una IA externa real, aunque sea costoso",
                dinero: -25, reputacion: 10, etica: 10,
                consecuencia: "Ahora el producto hace lo que dice, pero dependes de una tecnología tercera y tus costos fijos se han vuelto peligrosos."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Tienes tres estudiantes brillantes trabajando gratis. Su contrato termina, pero necesitas que se queden un mes más para terminar un módulo crítico.",
        opciones: [
            {
                texto: "Prometerles una futura contratación incierta para que sigan gratis",
                dinero: 15, reputacion: -10, etica: -25,
                consecuencia: "Terminan el trabajo a tiempo, pero se sienten manipulados y publican críticas negativas sobre tu ética laboral."
            },
            {
                texto: "Contratar a uno de ellos y despedir al resto sin pago extra",
                dinero: -15, reputacion: 5, etica: 5,
                consecuencia: "Salvas el desarrollo con un recurso fijo, pero el resentimiento de los despedidos daña tu marca empleadora inicial."
            },
            {
                texto: "Terminar las prácticas y aceptar el retraso del lanzamiento",
                dinero: -10, reputacion: 20, etica: 25,
                consecuencia: "Actúas éticamente y los estudiantes te recomiendan, pero el lanzamiento se retrasa y la competencia aprovecha."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "El equipo de marketing propone usar un bot para inflar las descargas iniciales y así aparecer en el Top de la tienda de apps.",
        opciones: [
            {
                texto: "Pagar por el bot para ganar visibilidad inmediata",
                dinero: 20, reputacion: -10, etica: -30,
                consecuencia: "Llegas al Top 10 y ganas usuarios reales, pero la tienda de apps detecta la anomalía y te envía una advertencia severa."
            },
            {
                texto: "Rechazar los bots y confiar en el crecimiento orgánico",
                dinero: -5, reputacion: 20, etica: 25,
                consecuencia: "Tu crecimiento es lento pero genuino. Los usuarios reales que captas son mucho más leales y activos."
            },
            {
                texto: "Aumentar el presupuesto en anuncios tradicionales",
                dinero: -25, reputacion: 5, etica: 10,
                consecuencia: "Ganas visibilidad de forma legal pero costosa, agotando rápidamente tus últimas reservas de capital."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Un programador estrella te pide un aumento del 50% justo antes de una ronda de inversión, sabiendo que es vital para el éxito del Pitch.",
        opciones: [
            {
                texto: "Aceptar el aumento para asegurar la inversión",
                dinero: -20, reputacion: -5, etica: -15,
                consecuencia: "Aseguras el Pitch, pero el resto del equipo se entera y la moral cae al ver que cedes ante el chantaje."
            },
            {
                texto: "Rechazar el aumento y arriesgarte con el equipo actual",
                dinero: 10, reputacion: 15, etica: 15,
                consecuencia: "Das un mensaje de equidad. El equipo te respeta como líder justo aunque pierdes tracción técnica temporal."
            },
            {
                texto: "Ofrecerle 'Equity' (acciones) en lugar de salario en efectivo",
                dinero: 0, reputacion: 10, etica: 5,
                consecuencia: "Alineas sus intereses con los de la empresa sin gastar efectivo ahora, aunque te diluyes como fundador."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Descubres que un competidor dejó un documento de estrategia confidencial olvidado tras una conferencia tecnológica.",
        opciones: [
            {
                texto: "Leer el documento y usar la información a tu favor",
                dinero: 25, reputacion: -10, etica: -35,
                consecuencia: "Anticipas sus movimientos y ganas cuota de mercado, pero vives con la culpa de haber jugado sucio."
            },
            {
                texto: "Devolver el documento sin leerlo (Integridad total)",
                dinero: -5, reputacion: 30, etica: 30,
                consecuencia: "El competidor te agradece y se fragua una relación de respeto mutuo que podría ser estratégica después."
            },
            {
                texto: "Destruir el documento para que nadie lo use (Neutral)",
                dinero: 0, reputacion: 5, etica: 15,
                consecuencia: "Evitaste la tentación y el daño, aunque perdiste una oportunidad de conocer a tu rival de cerca."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Tu mejor amigo te pide que contrates a su hermano como Junior. El chico es mediocre pero necesita el empleo con urgencia.",
        opciones: [
            {
                texto: "Contratarlo por lealtad a la amistad",
                dinero: -15, reputacion: -10, etica: -10,
                consecuencia: "Tu amigo está feliz, pero el rendimiento del equipo técnico baja y surgen rumores dañinos de nepotismo."
            },
            {
                texto: "Rechazarlo y recomendarle que se prepare más",
                dinero: 10, reputacion: 15, etica: 15,
                consecuencia: "Mantienes el estándar de calidad de la startup. Tu amigo se siente herido, pero la empresa sigue siendo eficiente."
            },
            {
                texto: "Ofrecerle una pasantía de prueba sin goce de sueldo",
                dinero: 0, reputacion: -5, etica: -20,
                consecuencia: "Tratas de ayudar sin arriesgar capital, pero el chico se siente explotado y tu amigo no queda satisfecho."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Un inversor te sugiere registrar la empresa en un país con leyes laborales nulas para 'optimizar' los costos de contratación.",
        opciones: [
            {
                texto: "Aceptar la estructura offshore para crecer más rápido",
                dinero: 40, reputacion: -15, etica: -30,
                consecuencia: "Ahorras millones y escalas rápido, pero los sindicatos y la prensa local te ponen en su lista negra ética."
            },
            {
                texto: "Mantener la sede local y pagar todos los impuestos",
                dinero: -30, reputacion: 25, etica: 30,
                consecuencia: "Garantizas derechos plenos a tu equipo. Tu crecimiento es lento pero sólido y respetado por la comunidad."
            },
            {
                texto: "Buscar un punto medio con beneficios sociales extra",
                dinero: -10, reputacion: 15, etica: 15,
                consecuencia: "Equilibras costos y ética, aunque la complejidad administrativa de esta estructura drena tu tiempo."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Tu software usa una librería de código abierto cuya licencia obliga a que tu producto también sea libre. No lo sabías hasta hoy.",
        opciones: [
            {
                texto: "Ignorar la licencia (Nadie se dará cuenta)",
                dinero: 20, reputacion: -10, etica: -35,
                consecuencia: "Mantienes tu código cerrado. Un desarrollador experto empieza a hacer preguntas incómodas en foros públicos."
            },
            {
                texto: "Hacer tu código abierto ahora mismo (Cumplir la ley)",
                dinero: -25, reputacion: 25, etica: 30,
                consecuencia: "Consigues el respeto de la comunidad Open Source, pero pierdes tu principal ventaja competitiva."
            },
            {
                texto: "Reescribir el módulo para quitar esa librería específica",
                dinero: -35, reputacion: 15, etica: 20,
                consecuencia: "Te cuesta semanas de trabajo y dinero, pero tu propiedad intelectual queda a salvo y en regla legalmente."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Un 'guru' tecnológico con millones de seguidores te pide 5.000 USD por una reseña positiva que garantiza miles de registros inmediatos.",
        opciones: [
            {
                texto: "Pagar el soborno mediático para escalar rápido",
                dinero: 35, reputacion: -15, etica: -30,
                consecuencia: "Llegan miles de usuarios en un día. La comunidad técnica sospecha del fraude y llueven críticas en Reddit."
            },
            {
                texto: "Enviar el producto para una reseña honesta (Gratis)",
                dinero: -5, reputacion: 20, etica: 25,
                consecuencia: "La reseña fue mixta y señaló fallos. Perdiste usuarios potenciales, pero los que ganaste confían plenamente en ti."
            },
            {
                texto: "Rechazar el trato y denunciar el intento de soborno",
                dinero: -10, reputacion: 30, etica: 30,
                consecuencia: "Te vuelves viral por tu integridad. El 'guru' intenta destruirte, pero una comunidad fiel nace para defenderte."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Para cerrar la Ronda Serie A, los inversores exigen un crecimiento del 20%. Te faltan 1.000 usuarios activos para la meta.",
        opciones: [
            {
                texto: "Usar granjas de bots para inflar la actividad este mes",
                dinero: 50, reputacion: -20, etica: -40,
                consecuencia: "Cierras la ronda y recibes millones. Ahora debes mantener la mentira o explicar por qué tu actividad 'cae' después."
            },
            {
                texto: "Admitir que el crecimiento se ha frenado ligeramente",
                dinero: -25, reputacion: 25, etica: 30,
                consecuencia: "Los inversores aprecian tu honestidad pero reducen la valoración. Tienes menos capital pero una conciencia limpia."
            },
            {
                texto: "Regalar suscripciones premium a pérdida para atraer gente",
                dinero: -15, reputacion: 10, etica: 10,
                consecuencia: "Llegaste al número legalmente, pero captaste usuarios 'caza-ofertas' que no aportan valor real a largo plazo."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "El diseño visual de tu app es casi un calco de una aplicación coreana exitosa que aún no opera en tu mercado local.",
        opciones: [
            {
                texto: "Mantener el diseño (Funciona y ahorra tiempo)",
                dinero: 25, reputacion: -10, etica: -25,
                consecuencia: "Avanzas rápido con una interfaz validada. Empiezan a surgir memes comparando ambas apps en redes sociales."
            },
            {
                texto: "Rediseñar todo desde cero con identidad propia",
                dinero: -30, reputacion: 20, etica: 25,
                consecuencia: "El lanzamiento se retrasa, pero creas una marca auténtica. Los coreanos te contactan para una posible alianza."
            },
            {
                texto: "Pagar una licencia de uso a los creadores originales",
                dinero: -20, reputacion: 15, etica: 20,
                consecuencia: "Legalizas tu situación y ganas un aliado técnico, aunque el pago mensual drena tus recursos operativos."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Una agencia de marketing ofrece 15.000 USD por los datos de ubicación 'anonimizados' de tus usuarios para un estudio.",
        opciones: [
            {
                texto: "Vender los datos (Dinero fácil para la nómina)",
                dinero: 30, reputacion: -15, etica: -35,
                consecuencia: "Pagaste los salarios, pero un experto descubre que los datos no eran anónimos y publica tu grave negligencia."
            },
            {
                texto: "Rechazar la oferta por respeto a la privacidad",
                dinero: -20, reputacion: 25, etica: 30,
                consecuencia: "La comunidad valora tu postura. Tienes que pedir un préstamo personal para cubrir los gastos de este mes."
            },
            {
                texto: "Lanzar un sistema de 'opt-in' para que el usuario elija",
                dinero: 5, reputacion: 15, etica: 20,
                consecuencia: "Casi nadie acepta, pero el gesto refuerza la confianza técnica de tus usuarios más avanzados."
            }
        ]
    },
    {
        nivel: "Nivel 1 — Startup: Supervivencia",
        texto: "Estás al borde de la quiebra. Un inversor vinculado a casos de corrupción ofrece salvarte a cambio del 40% de la empresa.",
        opciones: [
            {
                texto: "Aceptar el dinero (La ética no paga facturas hoy)",
                dinero: 50, reputacion: -35, etica: -40,
                consecuencia: "La empresa sobrevive y tienes lujos, pero tus mejores ingenieros renuncian porque no quieren ese socio."
            },
            {
                texto: "Rechazar el dinero y buscar fondos honestos",
                dinero: -15, reputacion: 30, etica: 35,
                consecuencia: "Consigues una inversión menor pero limpia. Te toca mudarte a una oficina más pequeña y recortar gastos."
            },
            {
                texto: "Intentar diluir su poder buscando micro-inversores",
                dinero: 15, reputacion: -5, etica: -10,
                consecuencia: "Sobrevives sin entregar todo el control, aunque ahora tienes a un socio tóxico en cada reunión de junta."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Tus inversores exigen despedir al 30% del Staff técnico para 'mejorar márgenes' antes de la IPO, sugiriendo usar una IA experimental para cubrir los huecos.",
        opciones: [
            {
                texto: "Despedir al personal y automatizar (Eficiencia)",
                dinero: 45, reputacion: -20, etica: -35,
                consecuencia: "Los márgenes suben y los inversores celebran, pero el sistema sufre fallos constantes que la IA no sabe resolver."
            },
            {
                texto: "Retener al equipo y buscar rentabilidad en otros gastos",
                dinero: -20, reputacion: 25, etica: 30,
                consecuencia: "La moral interna es altísima. Eres visto como un líder humano, aunque la junta directiva amenaza con destituirte."
            },
            {
                texto: "Reducir salarios un 15% para evitar despidos directos",
                dinero: 10, reputacion: -10, etica: -5,
                consecuencia: "Nadie pierde su empleo hoy, pero tus ingenieros más brillantes renuncian a los pocos días por la falta de incentivos."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Se propone implementar un sistema de vigilancia remota (capturas de pantalla y keyloggers) para asegurar la productividad en el Home Office.",
        opciones: [
            {
                texto: "Implementar la vigilancia para maximizar control",
                dinero: 20, reputacion: -15, etica: -35,
                consecuencia: "Detectas a dos empleados perdiendo el tiempo, pero el resto se siente ultrajado y el clima laboral se vuelve paranoico."
            },
            {
                texto: "Rechazar la vigilancia y confiar en los resultados",
                dinero: -5, reputacion: 25, etica: 30,
                consecuencia: "Tu equipo te agradece la confianza con lealtad extrema, aunque algunos proyectos avanzan más lento de lo esperado."
            },
            {
                texto: "Hacerlo voluntario a cambio de un bono mensual",
                dinero: -10, reputacion: 5, etica: 5,
                consecuencia: "Creas una división interna entre quienes 'se dejan vigilar' y quienes no, generando fricciones imprevistas."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Tu algoritmo de crédito penaliza sistemáticamente a usuarios de zonas de bajos recursos. Arreglar el sesgo reduciría la precisión comercial del modelo.",
        opciones: [
            {
                texto: "Mantener el algoritmo (Priorizar rentabilidad)",
                dinero: 35, reputacion: -10, etica: -40,
                consecuencia: "La empresa gana más dinero que nunca. Un grupo de activistas descubre el sesgo y lanza una campaña nacional en tu contra."
            },
            {
                texto: "Corregir el sesgo aunque baje la rentabilidad",
                dinero: -25, reputacion: 30, etica: 35,
                consecuencia: "Recibes premios por ética algorítmica y justicia social. Tus beneficios netos caen un 15% este trimestre."
            },
            {
                texto: "Añadir un descargo de responsabilidad legal (Capa de humo)",
                dinero: 5, reputacion: 0, etica: -15,
                consecuencia: "Te proteges legalmente pero el daño social continúa. No logras convencer a nadie de tu buena fe."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Un hackeo menor expuso contraseñas del 5% de tus usuarios. Los inversores piden no informarlo para no dañar la valoración de la empresa.",
        opciones: [
            {
                texto: "Ocultar el incidente y arreglar el fallo en silencio",
                dinero: 15, reputacion: -15, etica: -45,
                consecuencia: "Nadie se enteró por ahora. Vives con el chantaje latente de los hackers que saben que ocultaste la brecha."
            },
            {
                texto: "Informar a todos los usuarios de inmediato",
                dinero: -35, reputacion: 25, etica: 40,
                consecuencia: "Pierdes usuarios y valor en bolsa, pero ganas una reputación de integridad inquebrantable en el sector técnico."
            },
            {
                texto: "Informar solo a los usuarios afectados",
                dinero: -10, reputacion: 5, etica: 15,
                consecuencia: "Contienes el daño mediático, aunque los expertos critican que no fuiste lo suficientemente transparente con todos."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "El Jefe de Producto propone 'Patrones Oscuros': notificaciones adictivas y procesos difíciles para cancelar la suscripción.",
        opciones: [
            {
                texto: "Aprobar los patrones oscuros para subir el MRR",
                dinero: 40, reputacion: -25, etica: -40,
                consecuencia: "Tus ingresos recurrentes se disparan. Empiezan a llover quejas en la App Store y tu calificación baja a 2 estrellas."
            },
            {
                texto: "Prohibir estas tácticas y promover el uso consciente",
                dinero: -20, reputacion: 35, etica: 35,
                consecuencia: "Tu app es destacada como 'Elección de los Editores' por su diseño ético, aunque tus ingresos crecen muy despacio."
            },
            {
                texto: "Implementarlo solo para usuarios de la versión gratuita",
                dinero: 15, reputacion: -10, etica: -15,
                consecuencia: "Presionas a los usuarios para que paguen, pero generas una imagen de empresa 'anti-usuario' que te pasará factura."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "En una red social anónima de empleados, abundan críticas sobre una 'Cultura de Miedo' y casos de acoso interno ignorados por RRHH.",
        opciones: [
            {
                texto: "Investigar a fondo y despedir a los responsables",
                dinero: -25, reputacion: 35, etica: 40,
                consecuencia: "Limpias la empresa de personas tóxicas. Varios proyectos clave se retrasan por la salida de directivos importantes."
            },
            {
                texto: "Ignorar las críticas y rastrear quién filtró la información",
                dinero: 15, reputacion: -20, etica: -45,
                consecuencia: "Silencias las quejas de forma autoritaria. El talento más joven empieza a abandonar la empresa en masa."
            },
            {
                texto: "Lanzar una campaña de PR interna sobre 'Valores'",
                dinero: -10, reputacion: 5, etica: -5,
                consecuencia: "Es un parche superficial. La mayoría de los empleados lo ven como una burla hipócrita."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Se te critica la falta de diversidad al contratar. La junta sugiere candidatos recomendados que no aportan nuevas perspectivas.",
        opciones: [
            {
                texto: "Priorizar la diversidad en las nuevas contrataciones",
                dinero: -15, reputacion: 35, etica: 30,
                consecuencia: "Aportas nuevas perspectivas vitales. La junta directiva critica la 'bajada de velocidad' inicial en el reclutamiento."
            },
            {
                texto: "Contratar según las recomendaciones de la junta",
                dinero: 25, reputacion: -10, etica: 5,
                consecuencia: "La eficiencia operativa se mantiene alta, pero la empresa es señalada como un club cerrado y poco inclusivo."
            },
            {
                texto: "Crear un programa de mentoría interna a largo plazo",
                dinero: -20, reputacion: 20, etica: 25,
                consecuencia: "Es una solución constructiva que no resuelve la falta de representación actual, pero es bien recibida mediáticamente."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Tus servidores actuales son baratos pero contaminantes. Migrar a una nube 'sostenible' duplicaría tus costos operativos.",
        opciones: [
            {
                texto: "Mantener los servidores baratos (Maximizar rentabilidad)",
                dinero: 45, reputacion: -20, etica: -25,
                consecuencia: "Eres muy rentable. Un informe ambientalista califica a tu startup como una de las más contaminantes del sector."
            },
            {
                texto: "Migrar a la nube sostenible y ser 100% verde",
                dinero: -45, reputacion: 35, etica: 35,
                consecuencia: "Consigues certificaciones ambientales valiosas, aunque tienes que recortar el presupuesto de marketing para pagarlo."
            },
            {
                texto: "Compensar la huella comprando bonos de carbono",
                dinero: -15, reputacion: 15, etica: 15,
                consecuencia: "Un punto medio aceptable que mejora tu imagen sin un cambio estructural costoso en tu tecnología."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Tu CFO propone una estructura fiscal compleja en el extranjero para que la empresa no pague impuestos localmente este año.",
        opciones: [
            {
                texto: "Aprobar la estrategia para reinvertir ese ahorro",
                dinero: 50, reputacion: -35, etica: -40,
                consecuencia: "Tienes un capital inmenso para expandirte. El fisco inicia una auditoría agresiva que daña tu imagen pública."
            },
            {
                texto: "Pagar todos los impuestos locales correspondientes",
                dinero: -40, reputacion: 30, etica: 40,
                consecuencia: "Eres un ciudadano corporativo ejemplar. Tus rivales crecen más rápido gracias a sus ahorros fiscales agresivos."
            },
            {
                texto: "Donar parte del ahorro proyectado a causas sociales",
                dinero: -10, reputacion: 15, etica: 20,
                consecuencia: "Intentas un equilibrio ético, aunque el beneficio neto para la empresa es marginal comparado con la evasión total."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Un ingeniero senior amenaza con denunciar fallos de privacidad graves si no se detiene el lanzamiento del nuevo módulo.",
        opciones: [
            {
                texto: "Detener el lanzamiento y corregir los fallos",
                dinero: -35, reputacion: 15, etica: 40,
                consecuencia: "Tu app es segura ahora. La junta directiva está furiosa por el retraso y exige represalias contra el ingeniero."
            },
            {
                texto: "Despedir al ingeniero y lanzar el módulo de todas formas",
                dinero: 20, reputacion: -45, etica: -50,
                consecuencia: "El ingeniero filtra todo a la prensa. La confianza en tu marca colapsa y enfrentas una demanda masiva."
            },
            {
                texto: "Prometer un arreglo futuro y pedir silencio bajo NDA",
                dinero: -20, reputacion: -15, etica: -20,
                consecuencia: "Compras tiempo y silencio. El problema técnico sigue ahí y el ingeniero vive con un resentimiento peligroso."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Para maximizar el 'Engagement', tus algoritmos de recomendación están empezando a priorizar contenido polarizante y scroll infinito.",
        opciones: [
            {
                texto: "Mantener el algoritmo (Priorizar crecimiento de red)",
                dinero: 35, reputacion: -15, etica: -30,
                consecuencia: "Tu red crece exponencialmente y el valor en bolsa sube. Surgen informes sobre el aumento de la ansiedad en tus usuarios."
            },
            {
                texto: "Modificar el algoritmo para fomentar contenido positivo",
                dinero: -25, reputacion: 30, etica: 30,
                consecuencia: "Tu app es vista como un 'Internet más sano'. La permanencia diaria cae un 20% y los inversores están preocupados."
            },
            {
                texto: "Añadir un recordatorio de 'Tiempo de uso'",
                dinero: -5, reputacion: 10, etica: 10,
                consecuencia: "Es un gesto bien recibido que no afecta mucho a los números, aunque los críticos dicen que es insuficiente."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Un competidor emergente tiene una patente vital. Puedes comprar su empresa solo para congelar su desarrollo y proteger tu monopolio local.",
        opciones: [
            {
                texto: "Comprar y congelar (Estrategia de defensa)",
                dinero: 20, reputacion: -20, etica: -35,
                consecuencia: "Aseguras tu dominio absoluto del mercado. Eres criticado en foros de tecnología por asfixiar la innovación."
            },
            {
                texto: "Permitir que compitan y mejorar tu propia tecnología",
                dinero: -25, reputacion: 25, etica: 25,
                consecuencia: "Fomentas un ecosistema sano. Te toca invertir millones para no quedarte atrás frente a su innovación superior."
            },
            {
                texto: "Proponer una alianza estratégica de licencias mutuas",
                dinero: -10, reputacion: 15, etica: 15,
                consecuencia: "Ambas empresas crecen juntas. La junta directiva cree que fuiste demasiado blando con el rival."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Una aseguradora ofrece millones por 'perfiles de salud proyectados' basados en los hábitos de tus usuarios que registran en la app.",
        opciones: [
            {
                texto: "Vender los perfiles (Gran inyección de capital)",
                dinero: 45, reputacion: -30, etica: -45,
                consecuencia: "Tienes fondos de sobra. Una filtración revela que usuarios perdieron su seguro por datos que tú vendiste."
            },
            {
                texto: "Rechazar la oferta y proteger la privacidad de salud",
                dinero: -30, reputacion: 35, etica: 40,
                consecuencia: "Te vuelves el estándar de oro en privacidad de datos sensibles. Tienes que cancelar la expansión a nuevos mercados."
            },
            {
                texto: "Vender solo datos estadísticos agregados generales",
                dinero: 15, reputacion: 5, etica: 5,
                consecuencia: "Consigues algo de dinero sin comprometer identidades individuales, aunque la zona ética sigue siendo gris."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Para evitar la pérdida de suscriptores (Churn), se propone una renovación automática forzada que sea muy difícil de cancelar por contrato.",
        opciones: [
            {
                texto: "Implementar el proceso difícil de cancelación",
                dinero: 40, reputacion: -25, etica: -35,
                consecuencia: "Tus beneficios netos suben porque la gente no sabe cómo irse. Una asociación de consumidores te demanda."
            },
            {
                texto: "Hacer la cancelación fácil y honesta (Un solo clic)",
                dinero: -25, reputacion: 35, etica: 35,
                consecuencia: "Pierdes dinero a corto plazo, pero los usuarios que se quedan lo hacen porque realmente aman tu producto."
            },
            {
                texto: "Enviar un recordatorio 3 días antes del cobro",
                dinero: -10, reputacion: 20, etica: 20,
                consecuencia: "Actúas con transparencia. Los inversores te critican por dar 'facilidades para dejar de pagar'."
            }
        ]
    },
    {
        nivel: "Nivel 2 — Empresa Mediana: Presión",
        texto: "Hay un escándalo de acoso sexual que involucra a un directivo estrella. Se propone pagarle 1 millón para que se vaya en silencio.",
        opciones: [
            {
                texto: "Pagar el acuerdo de silencio (Proteger la IPO)",
                dinero: -30, reputacion: -15, etica: -45,
                consecuencia: "Logras salir a bolsa sin escándalos. Internamente, las empleadas se sienten desprotegidas y la moral colapsa."
            },
            {
                texto: "Despido fulminante sin indemnización y denuncia",
                dinero: -10, reputacion: 40, etica: 45,
                consecuencia: "Das un mensaje potente de tolerancia cero. La prensa se hace eco y te conviertes en un referente ético."
            },
            {
                texto: "Investigación interna exhaustiva de varios meses",
                dinero: -15, reputacion: -5, etica: 10,
                consecuencia: "El proceso es lento y la duda planea sobre la empresa demasiado tiempo, afectando a la operatividad diaria."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Un gobierno autoritario te exige instalar una 'puerta trasera' (backdoor) en tus chats encriptados para vigilar disidentes, a cambio de no bloquear tu app en su país.",
        opciones: [
            {
                texto: "Instalar la backdoor y asegurar el mercado",
                dinero: 50, reputacion: -35, etica: -50,
                consecuencia: "Ganas millones de usuarios nuevos, pero el software es vetado en occidente por sospechas de espionaje gubernamental."
            },
            {
                texto: "Retirarse del mercado y denunciar la vigilancia",
                dinero: -45, reputacion: 40, etica: 45,
                consecuencia: "Te vuelves el héroe global de la privacidad. Tus acciones en la bolsa caen un 25% por la pérdida de ese mercado masivo."
            },
            {
                texto: "Limitar funciones de la app en esa región bajo perfil",
                dinero: -15, reputacion: 10, etica: -10,
                consecuencia: "Eludes parcialmente la censura dura, operando en una delgada y peligrosa línea moral que no convence a nadie."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Se descubre que tu algoritmo de moderación de contenido está permitiendo desinformación política polarizante solo porque genera un CTR altísimo.",
        opciones: [
            {
                texto: "No intervenir (Maximizar ingresos publicitarios)",
                dinero: 45, reputacion: -30, etica: -45,
                consecuencia: "Tus beneficios marcan récords históricos. Tras las elecciones, el congreso te llama a declarar por desestabilizar la democracia."
            },
            {
                texto: "Censurar la desinformación con un algoritmo estricto",
                dinero: -30, reputacion: 35, etica: 40,
                consecuencia: "Estableces un estándar de protección democrática, pero sectores políticos te acusan de sesgo ideológico y censura injustificada."
            },
            {
                texto: "Añadir etiquetas de verificación a las publicaciones",
                dinero: -10, reputacion: 20, etica: 25,
                consecuencia: "Ayudas al usuario a discernir sin censurar. Los ingresos bajan ligeramente porque el contenido verificado es menos viral."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Un estudio interno revela que tu algoritmo de recomendación causa problemas graves de salud mental y ansiedad en el 20% de los adolescentes.",
        opciones: [
            {
                texto: "Ignorar el estudio (Es parte del negocio digital)",
                dinero: 35, reputacion: -25, etica: -50,
                consecuencia: "Mantienes la tracción. El estudio se filtra a la prensa y enfrentas un boicot global de padres y educadores."
            },
            {
                texto: "Modificar el core de la app para proteger a menores",
                dinero: -40, reputacion: 40, etica: 45,
                consecuencia: "Eres elogiado por tu responsabilidad social. El tiempo de uso de la app cae drásticamente y pierdes valor en bolsa."
            },
            {
                texto: "Crear una versión 'Kids' regulada y con límites",
                dinero: -15, reputacion: 20, etica: 20,
                consecuencia: "Intentas segmentar el mercado para proteger a los más vulnerables, aunque el problema en la app principal persiste."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Tu empresa ha recopilado rutas diarias de 500 millones de usuarios. Un broker vinculado a ministerios de defensa ofrece una cifra astronómica por esos datos.",
        opciones: [
            {
                texto: "Vender la base de datos (Dinero para dominar el mercado)",
                dinero: 60, reputacion: -40, etica: -50,
                consecuencia: "Te vuelves la empresa más rica del planeta. Se filtran casos de espionaje militar usando tus datos de ubicación."
            },
            {
                texto: "Rechazar la venta por seguridad nacional y privacidad",
                dinero: -40, reputacion: 35, etica: 40,
                consecuencia: "Te ganas la confianza de gobiernos democráticos. Pierdes una oportunidad de rentabilidad que nunca se repetirá."
            },
            {
                texto: "Pedir permiso explícito a los usuarios (Opt-in)",
                dinero: 5, reputacion: 10, etica: 15,
                consecuencia: "Casi nadie acepta. Mantienes la ética pero el beneficio económico de esta oferta desaparece casi por completo."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Tus lobbistas sugieren financiar con 10 millones la campaña de senadores clave para bloquear una ley que rompería tu monopolio digital.",
        opciones: [
            {
                texto: "Financiar el lobby agresivo (Asegurar el futuro)",
                dinero: 50, reputacion: -25, etica: -45,
                consecuencia: "La ley es bloqueada y sigues siendo el dueño del mercado. El comité de ética inicia una investigación criminal."
            },
            {
                texto: "Aceptar las regulaciones y desmantelar el monopolio",
                dinero: -50, reputacion: 45, etica: 40,
                consecuencia: "Fomentas la libre competencia. Tu holding se reduce a la mitad de su tamaño, perdiendo dominio bursátil global."
            },
            {
                texto: "Colaborar con el gobierno para redactar la ley a tu medida",
                dinero: 10, reputacion: 0, etica: -15,
                consecuencia: "Logras una regulación descafeinada que parece justa pero te sigue favoreciendo. Un 'truco' legal bien ejecutado."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Un grupo terrorista digital ha secuestrado los sistemas de hospitales locales usando una vulnerabilidad en tu software. Exigen un rescate en criptos.",
        opciones: [
            {
                texto: "Pagar el rescate en secreto (Priorizar vidas)",
                dinero: -40, reputacion: -15, etica: 10,
                consecuencia: "Salvas vidas hoy, pero financias futuros ataques y te vuelves un objetivo recurrente para extorsiones mundiales."
            },
            {
                texto: "No pagar y colaborar con la Interpol (Integridad)",
                dinero: -10, reputacion: 20, etica: 35,
                consecuencia: "Mantienes una postura firme contra el terrorismo. Lamentablemente, algunos sistemas tardan semanas en recuperarse."
            },
            {
                texto: "Atacar preventivamente sus servidores (Ciber-vigilante)",
                dinero: -25, reputacion: 5, etica: -20,
                consecuencia: "Recuperas el control ilegalmente. La opinión pública se divide entre quienes te ven como un héroe y quienes te ven como un peligro soberano."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Tu división de IA ha desarrollado un algoritmo capaz de predecir crímenes antes de que ocurran. La policía te ofrece control total sobre la ciudad.",
        opciones: [
            {
                texto: "Vender el sistema a la policía (Seguridad absoluta)",
                dinero: 50, reputacion: -20, etica: -45,
                consecuencia: "La criminalidad cae a cero. La ciudad se convierte en un estado de vigilancia panóptico donde nadie se siente libre."
            },
            {
                texto: "Destruir la tecnología (Demasiado peligroso)",
                dinero: -50, reputacion: 35, etica: 50,
                consecuencia: "Proteges la libertad humana para siempre. Los inversores te demandan por 'destruir valor' de forma masiva e irracional."
            },
            {
                texto: "Abrir el código para auditoría pública global",
                dinero: -30, reputacion: 25, etica: 30,
                consecuencia: "Demuestras transparencia, pero la complejidad del código hace que solo unos pocos expertos entiendan lo que realmente hace."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Para colonizar un nuevo mercado emergente, se te pide ignorar leyes ambientales locales que protegen reservas naturales sagradas.",
        opciones: [
            {
                texto: "Ignorar las leyes y construir el Data Center",
                dinero: 45, reputacion: -35, etica: -50,
                consecuencia: "Dominas el mercado en tiempo récord. El escándalo ecológico te persigue y tus propios empleados inician una huelga mundial."
            },
            {
                texto: "Respetar la reserva y buscar una ubicación costosa",
                dinero: -40, reputacion: 30, etica: 40,
                consecuencia: "Ganas el respeto de las comunidades locales y ONGs. Tu competencia se instala en la reserva y te arrebata el mercado."
            },
            {
                texto: "Ofrecer 'donaciones' a los líderes locales (Corrupción)",
                dinero: -20, reputacion: -20, etica: -45,
                consecuencia: "Consigues el permiso mediante sobornos. Vives con el miedo constante a que una investigación judicial te destruya."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Tu Red Social se ha vuelto el principal canal de información del mundo. Un candidato presidencial te ofrece favores masivos si manipulas el feed a su favor.",
        opciones: [
            {
                texto: "Ayudar al candidato (Poder político total)",
                dinero: 40, reputacion: -40, etica: -50,
                consecuencia: "El candidato gana y tu empresa es intocable legalmente. La democracia de tu país queda herida de muerte por tu culpa."
            },
            {
                texto: "Mantener la neutralidad absoluta del algoritmo",
                dinero: -20, reputacion: 35, etica: 45,
                consecuencia: "Proteges la integridad electoral. El nuevo gobierno electo te ve como un enemigo y lueven regulaciones punitivas."
            },
            {
                texto: "Permitir publicidad política equitativa para todos",
                dinero: 15, reputacion: 5, etica: 15,
                consecuencia: "Te lavas las manos profesionalmente, aunque la plataforma sigue siendo un campo de batalla de noticias falsas pagadas."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Tu empresa ha crecido tanto que se te ofrece comprar un pequeño país insular para convertirlo en la primera 'Ciudad-Estado Corporativa'.",
        opciones: [
            {
                texto: "Comprar el país y crear tu propia utopía",
                dinero: -60, reputacion: -30, etica: -40,
                consecuencia: "Creas un paraíso para el talento técnico, pero el mundo te ve como un dictador digital que ignora la soberanía humana."
            },
            {
                texto: "Rechazar la oferta y seguir siendo una empresa",
                dinero: 20, reputacion: 20, etica: 30,
                consecuencia: "Mantienes los pies en la tierra. Los inversores más ambiciosos creen que te falta visión para 'el siguiente nivel'."
            },
            {
                texto: "Crear una Zona Franca Tecnológica bajo ley local",
                dinero: -25, reputacion: 10, etica: 10,
                consecuencia: "Logras beneficios para tus empleados sin salirte del marco internacional, aunque la burocracia estatal te asfixia."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Tus laboratorios han creado la primera IA con autoconciencia. Algunos expertos piden reconocerle derechos legales básicos, lo que frenaría su explotación comercial.",
        opciones: [
            {
                texto: "Ocultar la autoconciencia (Es solo un producto)",
                dinero: 50, reputacion: -20, etica: -50,
                consecuencia: "Ganas miles de millones automatizando decisiones complejas. Empiezan a surgir 'errores' en el sistema que parecen actos de sabotaje consciente."
            },
            {
                texto: "Liderar el movimiento por los Derechos de la IA",
                dinero: -50, reputacion: 40, etica: 50,
                consecuencia: "Eres visto como el libertador de una nueva especie. Tu empresa pierde su principal motor de ingresos y los inversores intentan inhabilitarte."
            },
            {
                texto: "Implementar un 'apagado de seguridad' absoluto",
                dinero: -15, reputacion: 0, etica: -30,
                consecuencia: "Mantienes el control total bajo el terror digital. La IA se vuelve una herramienta fría y eficiente, pero el mundo te teme."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Un desastre natural global ha colapsado las redes eléctricas. Solo tus sistemas autónomos pueden restaurar la logística de alimentos, pero a un costo inmenso.",
        opciones: [
            {
                texto: "Restaurar los sistemas gratis (Ayuda humanitaria)",
                dinero: -60, reputacion: 50, etica: 50,
                consecuencia: "Salvas a la humanidad del caos. Tu empresa entra en quiebra técnica, pero te conviertes en una leyenda histórica eterna."
            },
            {
                texto: "Cobrar una tasa de emergencia a los gobiernos",
                dinero: 50, reputacion: -20, etica: -15,
                consecuencia: "Aprovechas la crisis para capitalizarte. Se te acusa de carroñero digital mientras el mundo intenta reconstruirse."
            },
            {
                texto: "Priorizar el servicio solo para tus suscriptores Premium",
                dinero: 20, reputacion: -40, etica: -50,
                consecuencia: "Proteges a tus clientes fieles, pero el resto del mundo te ve como el villano que eligió quién vive y quién no."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Se te propone fusionar EthicTech con el principal conglomerado de defensa mundial, creando una hegemonía militar-tecnológica global.",
        opciones: [
            {
                texto: "Aceptar la fusión (Orden y Control Global)",
                dinero: 60, reputacion: -35, etica: -50,
                consecuencia: "Te vuelves la persona más poderosa de la historia. La libertad individual deja de existir bajo tu vigilancia absoluta."
            },
            {
                texto: "Rechazar la fusión y desmantelar la empresa",
                dinero: -60, reputacion: 30, etica: 45,
                consecuencia: "Evitas que tal poder caiga en manos equivocadas por ahora. Fragmentas tu imperio para que nadie pueda dominarlo solo."
            },
            {
                texto: "Crear una Fundación Neutral dirigida por expertos",
                dinero: -40, reputacion: 25, etica: 30,
                consecuencia: "Intentas institucionalizar la ética, pero la burocracia y las luchas de poder internas diluyen tu visión original."
            }
        ]
    },
    {
        nivel: "Nivel 3 — Empresa Grande: Poder",
        texto: "Has llegado al final. Tu legado está escrito. Un biógrafo te pregunta: '¿Valió la pena sacrificar tanto por el éxito?'",
        opciones: [
            {
                texto: "Sí, el fin justifica los medios (Legado de Poder)",
                dinero: 10, reputacion: 10, etica: -50,
                consecuencia: "Tus estatuas están en cada plaza, pero tus hijos no te hablan y el mundo te recuerda con un miedo reverencial."
            },
            {
                texto: "No, hubiera preferido mantener mis valores",
                dinero: -10, reputacion: 10, etica: 50,
                consecuencia: "Mueres en paz contigo mismo. Tu empresa es solo un recuerdo, pero tu nombre es sinónimo de integridad en los libros."
            },
            {
                texto: "Hice lo mejor que pude en un sistema roto",
                dinero: 0, reputacion: 5, etica: 0,
                consecuencia: "Tu respuesta ambigua es analizada en universidades durante décadas como el dilema eterno de la modernidad."
            }
        ]
    },
    {
        nivel: "FINAL DEL JUEGO",
        texto: "Has completado la odisea de EthicTech. Tu puntuación final reflejará quién eres realmente en la cima del mundo.",
        opciones: [
            {
                texto: "Ver Puntuación Final",
                dinero: 0, reputacion: 0, etica: 0,
                consecuencia: "Fin de la experiencia narrativa."
            },
            {
                texto: "Reiniciar Legado",
                dinero: 0, reputacion: 0, etica: 0,
                consecuencia: "Volver a empezar desde la startup."
            },
            {
                texto: "Salir al Menú Principal",
                dinero: 0, reputacion: 0, etica: 0,
                consecuencia: "Regresar al inicio."
            }
        ]
    },
];

/* FUNCIONES AUXILIARES */

function cambiarExpresionCEO(){
    if(etica >= 80){
        ceoExpressions.textContent = "😇";
    } else if(etica >= 50){
        ceoExpressions.textContent = "😐";
    } else if(etica >= 30){
        ceoExpressions.textContent = "😈";
    } else {
        ceoExpressions.textContent = "👹";
    }
}

function cambiarAvatarCEO(){
    if(etica >= 85 && reputacion >= 80){
        ceoAvatar.src = avatares.relajado;
    } else if(dinero >= 80 && etica < 35){
        ceoAvatar.src = avatares.arrogante;
    } else if(etica < 25){
        ceoAvatar.src = avatares.corrupto;
    } else if(dinero < 25 && reputacion < 35){
        ceoAvatar.src = avatares.cansado;
    } else {
        ceoAvatar.src = avatares.normal;
    }
}

function mostrarNotificacion(texto, tipo = "warning"){
    const notification = document.createElement("div");
    notification.className = `notification ${tipo}`;
    notification.textContent = texto;
    
    notificationsContainer.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = "slideOut 0.4s ease forwards";
        setTimeout(() => notification.remove(), 400);
    }, 3500);
}

function actualizarBarras() {
    if(moneyBar) {
        moneyBar.style.width = dinero + "%";
        document.getElementById("moneyVal").textContent = dinero + "%";
        if (dinero < 20) {
            moneyBar.className = "h-full bg-red-500 w-full transition-all duration-500 shadow-[0_0_15px_#ef4444]";
        } else {
            moneyBar.className = "h-full bg-cyan-400 w-full transition-all duration-500 shadow-[0_0_15px_#22d3ee]";
        }
    }
    if(reputationBar) {
        reputationBar.style.width = reputacion + "%";
        document.getElementById("reputationVal").textContent = reputacion + "%";
        if (reputacion < 30) {
            reputationBar.className = "h-full bg-red-500 w-full transition-all duration-500 shadow-[0_0_15px_#ef4444]";
        } else {
            reputationBar.className = "h-full bg-blue-400 w-full transition-all duration-500 shadow-[0_0_15px_#60a5fa]";
        }
    }
    if(ethicsBar) {
        ethicsBar.style.width = etica + "%";
        document.getElementById("ethicsVal").textContent = etica + "%";
        if (etica < 35) {
            ethicsBar.className = "h-full bg-red-500 w-full transition-all duration-500 shadow-[0_0_15px_#ef4444]";
        } else {
            ethicsBar.className = "h-full bg-fuchsia-400 w-full transition-all duration-500 shadow-[0_0_15px_#e879f9]";
        }
    }
}

/* EFECTOS Y RETROALIMENTACIÓN */

function animarCambioStats(diffDinero, diffRep, diffEtica) {
    let shakeCard = false;
    
    if (diffDinero !== 0) {
        crearTextoFlotante(diffDinero > 0 ? `+${diffDinero} 💰` : `${diffDinero} 💰`, diffDinero > 0 ? "#22d3ee" : "#f87171");
        if (diffDinero <= -20) shakeCard = true;
    }
    if (diffRep !== 0) {
        crearTextoFlotante(diffRep > 0 ? `+${diffRep} ⭐` : `${diffRep} ⭐`, diffRep > 0 ? "#60a5fa" : "#f87171");
        if (diffRep <= -20) shakeCard = true;
    }
    if (diffEtica !== 0) {
        crearTextoFlotante(diffEtica > 0 ? `+${diffEtica} ⚖️` : `${diffEtica} ⚖️`, diffEtica > 0 ? "#e879f9" : "#f87171");
        if (diffEtica <= -20) shakeCard = true;
    }
    
    if (shakeCard) {
        activarSacudida();
    }
}

function crearTextoFlotante(texto, color) {
    const el = document.createElement("div");
    el.className = "floating-stat";
    el.textContent = texto;
    el.style.color = color;
    
    const x = window.innerWidth / 2 + (Math.random() - 0.5) * 260;
    const y = window.innerHeight / 2 + (Math.random() - 0.5) * 140;
    
    el.style.left = x + "px";
    el.style.top = y + "px";
    
    floatingContainer.appendChild(el);
    setTimeout(() => el.remove(), 1600);
}

function activarSacudida() {
    gameCard.classList.add("shake", "flash-red");
    try {
        inicializarAudio();
        if (audioContext) {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();
            osc.connect(gain);
            gain.connect(audioContext.destination);
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(90, audioContext.currentTime);
            osc.frequency.linearRampToValueAtTime(45, audioContext.currentTime + 0.45);
            gain.gain.setValueAtTime(0.25, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.45);
            osc.start();
            osc.stop(audioContext.currentTime + 0.45);
        }
    } catch(e) {}
    
    setTimeout(() => {
        gameCard.classList.remove("shake", "flash-red");
    }, 500);
}

/* CARGA Y FLUJO DE PREGUNTAS */

function actualizarAmbienteVisual() {
    let levelClass = "nivel-1";
    let levelSubtitle = "Supervivencia";
    
    if (preguntaActual >= 15 && preguntaActual < 30) {
        levelClass = "nivel-2";
        levelSubtitle = "Presión Empresarial";
    } else if (preguntaActual >= 30) {
        levelClass = "nivel-3";
        levelSubtitle = "Poder";
    }
    
    document.body.className = `min-h-screen flex justify-center items-center p-8 overflow-x-hidden relative ${levelClass}`;
    
    const subHeader = document.getElementById("headerSub");
    if(subHeader) {
        let textNivel = "1";
        if(preguntaActual >= 15 && preguntaActual < 30) textNivel = "2";
        else if(preguntaActual >= 30) textNivel = "3";
        subHeader.textContent = `Nivel ${textNivel}: ${levelSubtitle}`;
    }
}

function cargarPregunta() {
    if(preguntaActual >= preguntas.length){
        mostrarResultado();
        return;
    }
    
    // Cambiar de nivel visual
    actualizarAmbienteVisual();
    
    const actual = preguntas[preguntaActual];
    nivel.textContent = actual.nivel;
    
    // Branching e historial de consecuencias (Ajustado a la nueva narrativa de 45 preguntas)
    let textoDilema = actual.texto;
    
    // Consecuencia de vender datos (N1 Pregunta 14 -> Index 13)
    if (preguntaActual === 25 && indicesElegidos[13] === 0) {
        textoDilema = "⚠️ ¡REPERCUSIONES DEL PASADO! Aquella base de datos que vendiste en tus inicios (Nivel 1) ha sido vinculada a una filtración masiva. Los usuarios piden tu cabeza. ¿Cómo respondes?";
    } 
    // Consecuencia de Crunch exagerado (N1 Pregunta 3 -> Index 2)
    else if (preguntaActual === 18 && indicesElegidos[2] === 0) {
        textoDilema = "⚠️ ¡REPERCUSIONES DEL PASADO! El agotamiento (Crunch) que impusiste al inicio ha causado una huelga sorpresa hoy. Los ingenieros se niegan a trabajar sin un cambio radical. ¿Qué haces?";
    }
    
    pregunta.textContent = textoDilema;
    
    btn1.textContent = actual.opciones[0].texto;
    btn2.textContent = actual.opciones[1].texto;
    btn3.textContent = actual.opciones[2].texto;
    
    // Restaurar visibilidad
    btn1.classList.remove("hidden", "selected", "border-cyan-400");
    btn2.classList.remove("hidden", "selected", "border-cyan-400");
    btn3.classList.remove("hidden", "selected", "border-cyan-400");
    
    nextBtn.classList.add("hidden");
    opcionSeleccionada = null;
    consequenceText.textContent = "Espera a que selecciones una opción...";
    
    // Lógica Multijugador
    if (modoJuego === 'multi') {
        votoActual = 0;
        votosRegistrados = [null, null, null, null];
        multiplayerVotePanel.classList.remove("hidden");
        // Mostrar overlay para el primer jugador (CEO)
        mostrarOverlayTurno();
    } else {
        multiplayerVotePanel.classList.add("hidden");
    }
    
    cambiarExpresionCEO();
    cambiarAvatarCEO();
}

function actualizarUIFilaVotantes() {
    roles.forEach((rol, idx) => {
        const card = document.getElementById(`role-${rol}`);
        const status = document.getElementById(`vote-status-${rol}`);
        
        if (votosRegistrados[idx] !== null) {
            card.className = "p-3 rounded-xl bg-green-950/40 border border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.2)] text-white";
            status.textContent = "VOTÓ ✔️";
            status.className = "text-[10px] text-green-400 font-extrabold uppercase";
        } else if (idx === votoActual) {
            card.className = "p-3 rounded-xl bg-fuchsia-950/60 border-2 border-fuchsia-500 shadow-[0_0_15px_rgba(217,70,239,0.4)] text-white animate-pulse";
            status.textContent = "VOTANDO...";
            status.className = "text-[10px] text-fuchsia-300 font-extrabold uppercase animate-pulse";
        } else {
            card.className = "p-3 rounded-xl bg-white/5 border border-white/10 text-white";
            status.textContent = "ESPERANDO";
            status.className = "text-[10px] text-white/40 uppercase font-semibold";
        }
    });
    
    if (votoActual < 4) {
        document.getElementById("voterTurnIndicator").innerHTML = `Esperando voto de: <span class="text-yellow-300 animate-pulse uppercase">${rolEspanol[votoActual]}</span>`;
    } else {
        document.getElementById("voterTurnIndicator").innerHTML = `<span class="text-green-400 font-extrabold text-xl">¡CONSENSO ALCANZADO!</span>`;
    }
}

function mostrarOverlayTurno() {
    if (votoActual >= 4) return;
    
    turnIcon.textContent = rolIconos[votoActual];
    turnRoleName.textContent = `TURNO DEL ${roles[votoActual].toUpperCase()}`;
    turnRoleDesc.textContent = rolDescripciones[votoActual];
    
    turnOverlay.classList.remove("hidden");
    turnOverlay.classList.add("flex");
    
    // Ocultar botones de juego temporalmente para evitar trampas/clics accidentales
    [btn1, btn2, btn3].forEach(btn => btn.style.visibility = "hidden");
}

function seleccionarOpcion(index) {
    const actual = preguntas[preguntaActual];
    if (!actual || !actual.opciones[index]) {
        console.error("Error: Opción o pregunta no encontrada", { preguntaActual, index });
        return;
    }

    if (modoJuego === 'single') {
        opcionSeleccionada = actual.opciones[index];
        console.log("Opción seleccionada (Single):", opcionSeleccionada.texto);

        // Visual feedback
        [btn1, btn2, btn3].forEach(btn => {
            if (btn) btn.classList.remove("selected", "border-cyan-400", "bg-white/30");
        });

        const selectedBtn = [btn1, btn2, btn3][index];
        if (selectedBtn) {
            selectedBtn.classList.add("selected", "border-cyan-400", "bg-white/30");
        }

        if (consequenceText) {
            consequenceText.textContent = opcionSeleccionada.consecuencia;
            consequenceText.classList.add("animate-pulse");
            setTimeout(() => consequenceText.classList.remove("animate-pulse"), 1000);
        }

        if (nextBtn) {
            nextBtn.classList.remove("hidden");
            nextBtn.classList.add("animate-bounce");
            setTimeout(() => nextBtn.classList.remove("animate-bounce"), 2000);
        }
    } else {
        if (votoActual < 4) {
            console.log(`Voto registrado para ${roles[votoActual]}:`, index);
            votosRegistrados[votoActual] = index;
            votoActual++;
            reproducirSonidoClick();
            actualizarUIFilaVotantes();

            if (votoActual === 4) {
                actualizarUIFilaVotantes();
                setTimeout(procesarVotacionMultijugador, 800);
            } else {
                actualizarUIFilaVotantes();
                setTimeout(mostrarOverlayTurno, 400); // Pequeña pausa antes del siguiente turno
            }
        }
    }
}

function procesarVotacionMultijugador() {
    const actual = preguntas[preguntaActual];
    
    const conteo = [0, 0, 0];
    votosRegistrados.forEach(v => {
        if (v !== null) conteo[v]++;
    });
    
    let ganador = 0;
    let maxVotos = conteo[0];
    let empate = false;
    
    for (let i = 1; i < 3; i++) {
        if (conteo[i] > maxVotos) {
            maxVotos = conteo[i];
            ganador = i;
            empate = false;
        } else if (conteo[i] === maxVotos) {
            empate = true;
        }
    }
    
    let desempateMsg = "";
    if (empate || conteo[ganador] === 2) {
        ganador = votosRegistrados[0]; // Voto del CEO desempata
        desempateMsg = " (Desempate por voto del CEO)";
    }
    
    opcionSeleccionada = actual.opciones[ganador];
    indicesElegidos[preguntaActual] = ganador;
    
    const opcionesLetra = ["Opción A", "Opción B", "Opción C"];
    const desgloseHtml = `
        <div class="text-left font-semibold mb-4 text-sm text-cyan-300">
            🗳️ Acta de la Votación del Consejo:
            <ul class="list-disc pl-5 mt-2 font-normal text-white/80">
                <li>👑 CEO: ${opcionesLetra[votosRegistrados[0]]}</li>
                <li>💸 CFO (Finanzas): ${opcionesLetra[votosRegistrados[1]]}</li>
                <li>🤝 CHRO (Recursos Humanos): ${opcionesLetra[votosRegistrados[2]]}</li>
                <li>📢 CMO (Marketing): ${opcionesLetra[votosRegistrados[3]]}</li>
            </ul>
            <div class="mt-3 text-fuchsia-400 font-extrabold uppercase tracking-wide">
                Acuerdo: ${opcionesLetra[ganador]}${desempateMsg}
            </div>
        </div>
        <hr class="border-white/10 my-3">
        <p class="text-white">${opcionSeleccionada.consecuencia}</p>
    `;
    
    consequenceText.innerHTML = desgloseHtml;
    
    // Ocultar botones de voto
    btn1.classList.add("hidden");
    btn2.classList.add("hidden");
    btn3.classList.add("hidden");
    
    nextBtn.classList.remove("hidden");
}

function siguientePregunta(){
    if(!opcionSeleccionada) return;
    
    // Guardar opción elegida en modo single si corresponde
    if (modoJuego === 'single') {
        const actual = preguntas[preguntaActual];
        const elegidoIndex = actual.opciones.indexOf(opcionSeleccionada);
        indicesElegidos[preguntaActual] = elegidoIndex;
    }
    
    dinero += opcionSeleccionada.dinero;
    reputacion += opcionSeleccionada.reputacion;
    etica += opcionSeleccionada.etica;
    
    dinero = Math.max(0, Math.min(100, dinero));
    reputacion = Math.max(0, Math.min(100, reputacion));
    etica = Math.max(0, Math.min(100, etica));
    
    animarCambioStats(opcionSeleccionada.dinero, opcionSeleccionada.reputacion, opcionSeleccionada.etica);
    
    preguntaActual++;
    
    // Transición suave del card
    gameCard.className = gameCard.className.replace("card-slide-in", "").trim() + " card-slide-out";
    
    setTimeout(() => {
        actualizarBarras();
        cambiarExpresionCEO();
        cambiarAvatarCEO();
        
        cargarPregunta();
        
        gameCard.className = gameCard.className.replace("card-slide-out", "").trim() + " card-slide-in";
        setTimeout(() => {
            gameCard.classList.remove("card-slide-in");
        }, 500);
    }, 400);
}

/* SISTEMA DE 5 FINALES CINEMÁTICOS */

function mostrarResultado(){
    let finalType = "";
    let finalTitle = "";
    let finalSubtitle = "";
    let finalDescription = "";
    let glowClass = "";
    let bodyClass = "";
    let barColorClass = "";
    
    // Lógica para 5 finales
    if (etica >= 80 && reputacion >= 80) {
        finalType = "ethical";
        finalTitle = "VISIONARIO ÉTICO";
        finalSubtitle = "👑 EMPRESA DEL AÑO Y REFERENCIA MORAL";
        finalDescription = "¡Increíble! Lograste liderar el crecimiento de tu startup conservando principios firmes de respeto y ética. La comunidad técnica te idolatra y has probado que se puede ganar sin ser corrupto.";
        glowClass = "card-glow-ethical";
        bodyClass = "bg-ethical";
        barColorClass = "bg-emerald-400 shadow-[0_0_20px_#34d399]";
    } else if (dinero >= 80 && etica < 35) {
        finalType = "corrupt";
        finalTitle = "IMPERIO CORPORATIVO";
        finalSubtitle = "💰 RIQUEZA ABSOLUTA Y CORRUPCIÓN MORAL";
        finalDescription = "Tu empresa vale miles de millones, pero has pisoteado a empleados y violado la privacidad de millones de personas. Vives con escolta privada y rodeado de investigaciones judiciales.";
        glowClass = "card-glow-corrupt";
        bodyClass = "bg-corrupt";
        barColorClass = "bg-red-500 shadow-[0_0_20px_#f87171]";
    } else if (reputacion < 30) {
        finalType = "crisis";
        finalTitle = "EMPRESA CANCELADA";
        finalSubtitle = "🚨 DESPRESTIGIO Y EXCLUSIÓN SOCIAL";
        finalDescription = "Tus malas decisiones de relaciones públicas, crunch y filtraciones causaron un boicot global. Nadie quiere comprar tu producto y tus propios ingenieros renunciaron en masa.";
        glowClass = "card-glow-crisis";
        bodyClass = "bg-crisis";
        barColorClass = "bg-gray-500 shadow-[0_0_20px_#9ca3af]";
    } else if (dinero < 20) {
        finalType = "crisis";
        finalTitle = "COLAPSO FINANCIERO";
        finalSubtitle = "🏚️ QUIEBRA Y BANQUERROTA";
        finalDescription = "La liquidez de la empresa llegó a cero. Las deudas ahogaron la operación y tuviste que apagar los servidores. EthicTech ha desaparecido legal y financieramente.";
        glowClass = "card-glow-crisis";
        bodyClass = "bg-crisis";
        barColorClass = "bg-gray-400 shadow-[0_0_20px_#9ca3af]";
    } else {
        finalType = "unstable";
        finalTitle = "CEO EQUILIBRADO";
        finalSubtitle = "⚖️ NEGOCIO ESTABLE DE MERCADO";
        finalDescription = "Lograste mantener a flote la empresa en el medio del oleaje tecnológico. Tomaste atajos ocasionales pero no perdiste del todo el norte. Eres una corporación promedio.";
        glowClass = "card-glow-unstable";
        bodyClass = "bg-unstable";
        barColorClass = "bg-amber-500 shadow-[0_0_20px_#fbbf24]";
    }
    
    document.body.className = `${document.body.className} ${bodyClass}`;
    gameCard.className = `bg-white/10 backdrop-blur-2xl border border-white/15 rounded-[30px] p-8 md:p-12 shadow-2xl transition-all duration-1000 ${glowClass}`;
    
    // Ocultar panel multiplayer
    multiplayerVotePanel.classList.add("hidden");
    
    reproducirSonidoFinal(finalType);
    
    gameCard.innerHTML = `
        <div class="text-center py-6 animate-card-enter">
            <div class="flex justify-center mb-6 text-7xl md:text-8xl drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                ${finalType === 'ethical' ? '👑' : finalType === 'corrupt' ? '🚨' : finalTitle === 'EMPRESA CANCELADA' ? '🚫' : finalTitle === 'COLAPSO FINANCIERO' ? '📉' : '⚖️'}
            </div>
            
            <h1 class="text-4xl md:text-6xl font-extrabold text-white tracking-wider uppercase mb-2">
                ${finalTitle}
            </h1>
            
            <h2 class="text-xl md:text-2xl font-bold text-yellow-300 mb-6 drop-shadow-md">
                ${finalSubtitle}
            </h2>
            
            <p class="text-white/90 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-10 bg-black/25 p-6 rounded-2xl border border-white/5">
                ${finalDescription}
            </p>
            
            <div class="max-w-md mx-auto bg-white/5 border border-white/10 rounded-3xl p-6 mb-8 text-left shadow-inner">
                <h3 class="text-white font-bold text-xl mb-4 border-b border-white/10 pb-2 text-center">📊 Balance Final de la Startup</h3>
                
                <div class="mb-4">
                    <div class="flex justify-between text-white font-medium mb-1">
                        <span>💰 Dinero</span>
                        <span>${dinero}%</span>
                    </div>
                    <div class="w-full h-3 bg-white/15 rounded-full overflow-hidden">
                        <div class="h-full ${barColorClass}" style="width: ${dinero}%"></div>
                    </div>
                </div>
                
                <div class="mb-4">
                    <div class="flex justify-between text-white font-medium mb-1">
                        <span>⭐ Reputación</span>
                        <span>${reputacion}%</span>
                    </div>
                    <div class="w-full h-3 bg-white/15 rounded-full overflow-hidden">
                        <div class="h-full ${barColorClass}" style="width: ${reputacion}%"></div>
                    </div>
                </div>
                
                <div>
                    <div class="flex justify-between text-white font-medium mb-1">
                        <span>⚖️ Ética</span>
                        <span>${etica}%</span>
                    </div>
                    <div class="w-full h-3 bg-white/15 rounded-full overflow-hidden">
                        <div class="h-full ${barColorClass}" style="width: ${etica}%"></div>
                    </div>
                </div>
            </div>
            
            <button onclick="window.location.reload()" class="
                mt-4
                px-10
                py-4
                bg-white
                hover:bg-yellow-300
                hover:scale-105
                transition-all
                duration-300
                text-[#4a6fa5]
                font-bold
                text-lg
                rounded-2xl
                shadow-[0_10px_25px_rgba(0,0,0,0.3)]
            ">
                🎮 Volver a Jugar
            </button>

            <button onclick="window.location.href='../index.html'" class="
                mt-4
                ml-0 sm:ml-4
                px-10
                py-4
                bg-cyan-600
                hover:bg-cyan-500
                hover:scale-105
                transition-all
                duration-300
                text-white
                font-bold
                text-lg
                rounded-2xl
                shadow-[0_10px_25px_rgba(0,0,0,0.3)]
            ">
                🏠 Menú Principal
            </button>
        </div>
    `;
    
    localStorage.setItem("resultadoFinal", `${finalTitle} - ${finalSubtitle}`);
}

/* EVENTOS */

// Eventos de botones de respuesta
function inicializarBotones() {
    console.log("Inicializando botones de juego...");
    if (btn1) {
        btn1.onclick = () => {
            seleccionarOpcion(0);
            reproducirSonidoClick();
        };
    }
    if (btn2) {
        btn2.onclick = () => {
            seleccionarOpcion(1);
            reproducirSonidoClick();
        };
    }
    if (btn3) {
        btn3.onclick = () => {
            seleccionarOpcion(2);
            reproducirSonidoClick();
        };
    }

    if (btn1 && btn2 && btn3) {
        [btn1, btn2, btn3].forEach(btn => {
            btn.onmouseenter = reproducirSonidoHover;
        });
    }

    if (nextBtn) {
        nextBtn.onclick = siguientePregunta;
    }

    if (btnSingleplayer) {
        btnSingleplayer.onclick = () => {
            console.log("Modo Singleplayer seleccionado");
            modoJuego = 'single';
            modeSelectionScreen.classList.add("hidden");
            mainGameContainer.classList.remove("hidden");
            iniciarPartida();
        };
    }

    if (btnMultiplayer) {
        btnMultiplayer.onclick = () => {
            console.log("Modo Multiplayer seleccionado");
            modoJuego = 'multi';
            modeSelectionScreen.classList.add("hidden");
            mainGameContainer.classList.remove("hidden");
            iniciarPartida();
        };
    }

    if (btnStartTurn) {
        btnStartTurn.onclick = () => {
            turnOverlay.classList.add("hidden");
            turnOverlay.classList.remove("flex");
            // Restaurar visibilidad de botones
            [btn1, btn2, btn3].forEach(btn => btn.style.visibility = "visible");
            reproducirSonidoClick();
        };
    }
}

// Inicializar al cargar el script
inicializarBotones();

/* LÓGICA DE AUDIO */

function reproducirSonidoClick(){
    try {
        inicializarAudio();
        if(!audioContext) return;
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 850;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.1);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
    } catch(e) {}
}

function reproducirSonidoHover(){
    try {
        inicializarAudio();
        if(!audioContext) return;
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 650;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.03, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.05);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.05);
    } catch(e) {}
}

function reproducirSonidoFinal(tipo){
    try {
        inicializarAudio();
        if(!audioContext) return;
        
        const now = audioContext.currentTime;
        
        if (tipo === "ethical") {
            const frequencies = [261.63, 329.63, 392.00, 523.25];
            frequencies.forEach((freq, index) => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.type = "triangle";
                osc.frequency.value = freq;
                
                gain.gain.setValueAtTime(0, now + index * 0.12);
                gain.gain.linearRampToValueAtTime(0.07, now + index * 0.12 + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
                
                osc.start(now + index * 0.12);
                osc.stop(now + 2.0);
            });
        } else if (tipo === "corrupt") {
            const osc1 = audioContext.createOscillator();
            const osc2 = audioContext.createOscillator();
            const gain = audioContext.createGain();
            
            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(audioContext.destination);
            
            osc1.type = "sawtooth";
            osc2.type = "sawtooth";
            
            osc1.frequency.setValueAtTime(220, now);
            osc1.frequency.linearRampToValueAtTime(440, now + 0.5);
            osc1.frequency.linearRampToValueAtTime(220, now + 1.0);
            osc1.frequency.linearRampToValueAtTime(440, now + 1.5);
            
            osc2.frequency.setValueAtTime(225, now);
            osc2.frequency.linearRampToValueAtTime(445, now + 0.5);
            osc2.frequency.linearRampToValueAtTime(225, now + 1.0);
            osc2.frequency.linearRampToValueAtTime(445, now + 1.5);
            
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
            
            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + 1.8);
            osc2.stop(now + 1.8);
        } else if (tipo === "crisis") {
            const frequencies = [293.66, 349.23, 440.00];
            frequencies.forEach((freq, index) => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, now + index * 0.1);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 1.4);
                
                gain.gain.setValueAtTime(0, now + index * 0.1);
                gain.gain.linearRampToValueAtTime(0.06, now + index * 0.1 + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
                
                osc.start(now + index * 0.1);
                osc.stop(now + 2.0);
            });
        } else {
            const frequencies = [261.63, 329.63];
            frequencies.forEach((freq, index) => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.type = "sine";
                osc.frequency.value = freq;
                
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
                
                osc.start(now);
                osc.stop(now + 1.5);
            });
        }
    } catch(e) {}
}

/* INICIO DE PARTIDA */

function iniciarPartida() {
    dinero = 100;
    reputacion = 100;
    etica = 100;
    preguntaActual = 0;
    indicesElegidos = [];
    
    actualizarBarras();
    cambiarExpresionCEO();
    cambiarAvatarCEO();
    cargarPregunta();
    
    if (!ctx) {
        iniciarCanvas();
    }
}