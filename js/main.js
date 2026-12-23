const ANCHO = 1200;
const ALTO = 1600;
const MARGEN = 72;
const MAXIMO_ANTERIORES = 6;

const LETRAS = {
  ancha: { nombre: "Letra ancha", familia: '"Archivo"', peso: 900, estiramiento: "expanded", interlinea: 0.92 },
  clasica: { nombre: "Letra clásica", familia: '"Gloock"', peso: 400, estiramiento: "normal", interlinea: 1 },
  redonda: { nombre: "Letra redonda", familia: '"Bagel Fat One"', peso: 400, estiramiento: "normal", interlinea: 0.95 },
};

const elemento = (id) => document.getElementById(id);
const lienzo = elemento("cartel");

const estado = {
  estilo: "flujo",
  paleta: 0,
  letra: "ancha",
  titulo: elemento("titulo").value,
  linea: elemento("linea").value,
  detalle: 0.5,
  semilla: 20261223,
};

let anteriores = [];
let espera = 0;

function fuente({ familia, peso, estiramiento }, tamano) {
  return `${peso} ${estiramiento} ${tamano}px ${familia}, sans-serif`;
}

function partirTitulo(pincel, texto, letra, anchoMaximo) {
  const palabras = texto.trim().split(/\s+/).filter(Boolean);
  if (!palabras.length) return { renglones: [], tamano: 0 };

  const opciones = [];
  const total = palabras.length;
  for (let mascara = 0; mascara < 2 ** Math.min(total - 1, 4); mascara += 1) {
    const renglones = [palabras[0]];
    for (let i = 1; i < total; i += 1) {
      if (mascara & (1 << (i - 1))) renglones.push(palabras[i]);
      else renglones[renglones.length - 1] += ` ${palabras[i]}`;
    }
    if (renglones.length > 3) continue;

    pincel.font = fuente(letra, 100);
    const mayor = Math.max(...renglones.map((renglon) => pincel.measureText(renglon).width));
    const tamano = Math.min((anchoMaximo / mayor) * 100, 400 / (renglones.length * letra.interlinea));
    opciones.push({ renglones, tamano });
  }

  return opciones.sort((a, b) => b.tamano - a.tamano || a.renglones.length - b.renglones.length)[0];
}

function pintar(destino, opciones, escala) {
  const pincel = destino.getContext("2d");
  const paleta = PALETAS[opciones.paleta];
  const letra = LETRAS[opciones.letra];
  const azar = new Azar(opciones.semilla);
  const anchoUtil = ANCHO - MARGEN * 2;

  destino.width = ANCHO * escala;
  destino.height = ALTO * escala;
  pincel.setTransform(escala, 0, 0, escala, 0, 0);
  pincel.fillStyle = paleta.fondo;
  pincel.fillRect(0, 0, ANCHO, ALTO);

  const { renglones, tamano } = partirTitulo(pincel, opciones.titulo, letra, anchoUtil);
  const altoTitulo = renglones.length * tamano * letra.interlinea;
  const altoLinea = opciones.linea.trim() ? 54 : 0;
  const altoTexto = altoTitulo + altoLinea + (altoTitulo || altoLinea ? 44 : 0);
  const altoArte = ALTO - MARGEN * 2 - altoTexto;

  pincel.save();
  pincel.translate(MARGEN, MARGEN);
  pincel.beginPath();
  pincel.rect(0, 0, anchoUtil, altoArte);
  pincel.clip();
  ESTILOS[opciones.estilo].dibujar(pincel, {
    ancho: anchoUtil,
    alto: altoArte,
    azar,
    detalle: opciones.detalle,
    ...paleta,
  });
  pincel.restore();

  pincel.fillStyle = paleta.tinta;
  pincel.textAlign = "left";
  pincel.textBaseline = "alphabetic";
  pincel.font = fuente(letra, tamano);
  renglones.forEach((renglon, i) => {
    const y = MARGEN + altoArte + 44 + tamano * letra.interlinea * (i + 0.8);
    const sangria = pincel.measureText(renglon).actualBoundingBoxLeft;
    pincel.fillText(renglon, MARGEN + sangria, y);
  });

  if (altoLinea) {
    let medida = 34;
    pincel.font = `500 ${medida}px "Archivo", sans-serif`;
    const largo = pincel.measureText(opciones.linea).width;
    if (largo > anchoUtil) medida *= anchoUtil / largo;
    pincel.font = `500 ${medida}px "Archivo", sans-serif`;
    pincel.fillText(opciones.linea, MARGEN, ALTO - MARGEN);
  }
}

function actualizar() {
  const densidad = Math.min(devicePixelRatio || 1, 2);
  const visible = lienzo.clientWidth || 600;
  pintar(lienzo, estado, Math.min(Math.max((visible * densidad) / ANCHO, 0.5), 1.4));
  lienzo.setAttribute(
    "aria-label",
    `Cartel "${estado.titulo}", estilo ${ESTILOS[estado.estilo].nombre}, paleta ${PALETAS[estado.paleta].nombre}`,
  );
}

function actualizarPronto() {
  clearTimeout(espera);
  espera = setTimeout(actualizar, 90);
}

function guardarAnterior() {
  const miniatura = document.createElement("canvas");
  pintar(miniatura, estado, 0.15);
  anteriores = [{ opciones: { ...estado }, imagen: miniatura.toDataURL("image/png") }, ...anteriores].slice(0, MAXIMO_ANTERIORES);

  elemento("historial").hidden = false;
  elemento("anteriores").replaceChildren(
    ...anteriores.map(({ opciones, imagen }, i) => {
      const boton = document.createElement("button");
      const foto = document.createElement("img");
      boton.type = "button";
      boton.setAttribute("aria-label", `Recuperar diseño anterior ${i + 1}`);
      foto.src = imagen;
      foto.alt = "";
      boton.append(foto);
      boton.addEventListener("click", () => recuperar(opciones));
      return boton;
    }),
  );
}

function recuperar(opciones) {
  Object.assign(estado, opciones);
  elemento("titulo").value = estado.titulo;
  elemento("linea").value = estado.linea;
  elemento("detalle").value = estado.detalle * 100;
  marcarOpciones();
  actualizar();
}

function otroDiseno() {
  guardarAnterior();
  estado.semilla = Math.floor(Math.random() * 4294967295);
  actualizar();
}

function marcarOpciones() {
  ["estilo", "paleta", "letra"].forEach((grupo) => {
    document.querySelectorAll(`[data-${grupo}]`).forEach((boton) => {
      boton.setAttribute("aria-pressed", boton.dataset[grupo] === String(estado[grupo]));
    });
  });
}

function crearOpcion(grupo, valor, { texto = "", nombre = "", contenido = "" }) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.dataset[grupo] = valor;
  if (nombre) boton.setAttribute("aria-label", nombre);
  if (contenido) boton.innerHTML = contenido;
  else boton.textContent = texto;
  boton.addEventListener("click", () => {
    estado[grupo] = grupo === "paleta" ? Number(valor) : valor;
    marcarOpciones();
    actualizar();
  });
  return boton;
}

function descargar() {
  const grande = document.createElement("canvas");
  pintar(grande, estado, 2.5);
  grande.toBlob((archivo) => {
    const enlace = document.createElement("a");
    const nombre = estado.titulo.normalize("NFD").replace(/[^\w\s]/g, "").trim().replace(/\s+/g, "-").toLowerCase();
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = `${nombre || "cartel"}.png`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  }, "image/png");
}

elemento("estilos").append(
  ...Object.entries(ESTILOS).map(([id, { nombre }]) => crearOpcion("estilo", id, { texto: nombre })),
);

elemento("paletas").append(
  ...PALETAS.map(({ nombre, fondo, colores }, i) =>
    crearOpcion("paleta", i, {
      nombre: `Paleta ${nombre}`,
      contenido: [fondo, ...colores].map((color) => `<span style="background:${color}"></span>`).join(""),
    }),
  ),
);

Object.entries(LETRAS).forEach(([id, letra]) => {
  const boton = crearOpcion("letra", id, { texto: "Aa", nombre: letra.nombre });
  boton.style.fontFamily = letra.familia;
  boton.style.fontWeight = letra.peso;
  elemento("letras").append(boton);
});

["titulo", "linea"].forEach((id) => {
  elemento(id).addEventListener("input", (evento) => {
    estado[id] = evento.target.value;
    actualizarPronto();
  });
});

elemento("detalle").addEventListener("input", (evento) => {
  estado.detalle = Number(evento.target.value) / 100;
  actualizarPronto();
});

elemento("otro").addEventListener("click", otroDiseno);
elemento("descargar").addEventListener("click", descargar);

addEventListener("keydown", (evento) => {
  if (evento.code !== "Space" || document.activeElement.matches("input, button")) return;
  evento.preventDefault();
  otroDiseno();
});

addEventListener("resize", actualizarPronto);

marcarOpciones();
actualizar();
Promise.all(Object.values(LETRAS).map((letra) => document.fonts.load(fuente(letra, 40)))).then(actualizar);
