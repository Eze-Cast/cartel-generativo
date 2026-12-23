const PALETAS = [
  { nombre: "Costa", fondo: "#14213d", tinta: "#fdf3d8", colores: ["#ff6b57", "#ffd166", "#2ec4b6", "#5b8def"] },
  { nombre: "Durazno", fondo: "#ffd9c7", tinta: "#4a1431", colores: ["#e4485d", "#ff8d5c", "#7b2d5e", "#b3274f"] },
  { nombre: "Selva", fondo: "#0d3b2e", tinta: "#f5f0c9", colores: ["#f4a23a", "#7cc06b", "#f26b6b", "#d8e68b"] },
  { nombre: "Papel", fondo: "#f4f4f1", tinta: "#1a1a1a", colores: ["#e63329", "#1d4ed8", "#f7b500", "#1a1a1a"] },
  { nombre: "Uva", fondo: "#2d1650", tinta: "#fbe8ff", colores: ["#ff5fa2", "#ffb84d", "#8f6bff", "#5fe0d0"] },
  { nombre: "Cielo", fondo: "#bfe3f5", tinta: "#0c2f52", colores: ["#0c5a9e", "#ffffff", "#ff7f6a", "#ffcf4a"] },
  { nombre: "Ladrillo", fondo: "#b9351f", tinta: "#ffeedd", colores: ["#ffc36b", "#5a0f12", "#ff8661", "#ffeedd"] },
  { nombre: "Noche", fondo: "#000000", tinta: "#ffffff", colores: ["#ffffff", "#8d8d94", "#4b6bff", "#d9d9de"] },
];

const ESTILOS = {
  flujo: {
    nombre: "Corrientes",
    dibujar(pincel, { ancho, alto, azar, colores, detalle }) {
      const zoom = azar.numero(0.0011, 0.0021);
      const giro = azar.numero(0, 6.28);
      const fuerza = azar.numero(2.2, 4.2);
      const separacion = 24 - detalle * 14;
      const ocupado = new Set();
      const clave = (x, y) => Math.floor(x / separacion) * 10000 + Math.floor(y / separacion);

      pincel.lineCap = "round";
      pincel.lineJoin = "round";

      for (let intento = 0; intento < 2600 + detalle * 5200; intento += 1) {
        let x = azar.numero(0, ancho);
        let y = azar.numero(0, alto);
        const tono = azar.ruido(x * 0.0016 + 40, y * 0.0016 + 40);
        const propias = new Set();
        const puntos = [];

        for (let paso = 0; paso < 150; paso += 1) {
          const celda = clave(x, y);
          if (ocupado.has(celda) && !propias.has(celda)) break;
          if (x < -20 || y < -20 || x > ancho + 20 || y > alto + 20) break;
          propias.add(celda);
          puntos.push([x, y]);
          const angulo = giro + azar.capas(x * zoom, y * zoom, 2) * fuerza;
          x += Math.cos(angulo) * 7;
          y += Math.sin(angulo) * 7;
        }

        if (puntos.length < 9) continue;
        propias.forEach((celda) => ocupado.add(celda));
        const indice = Math.min(Math.max(Math.floor((tono + 0.42) * colores.length * 1.15), 0), colores.length - 1);
        pincel.strokeStyle = colores[azar.numero() < 0.12 ? azar.entero(0, colores.length - 1) : indice];
        pincel.lineWidth = separacion * azar.numero(0.42, 0.74);
        pincel.beginPath();
        puntos.forEach(([px, py]) => pincel.lineTo(px, py));
        pincel.stroke();
      }
    },
  },

  crestas: {
    nombre: "Crestas",
    dibujar(pincel, { ancho, alto, azar, colores, fondo, detalle }) {
      const filas = Math.round(20 + detalle * 44);
      const centro = azar.numero(0.3, 0.7) * ancho;
      const apertura = azar.numero(0.2, 0.34) * ancho;
      const altura = azar.numero(150, 260);
      const sol = azar.numero(150, 240);

      pincel.fillStyle = colores[0];
      pincel.beginPath();
      pincel.arc(centro, alto * azar.numero(0.2, 0.3), sol, 0, Math.PI * 2);
      pincel.fill();

      for (let fila = 0; fila < filas; fila += 1) {
        const avance = fila / (filas - 1);
        const base = alto * (0.27 + avance * 0.77);
        pincel.beginPath();
        pincel.moveTo(-10, alto + 10);

        for (let x = -10; x <= ancho + 10; x += 6) {
          const campana = Math.exp(-(((x - centro) / apertura) ** 2) / 2);
          const pico = Math.abs(azar.capas(x * 0.0062, fila * 0.17, 4)) * altura * 2.5;
          pincel.lineTo(x, base - campana * pico - azar.ruido(x * 0.02, fila * 3.1) * 7);
        }

        pincel.lineTo(ancho + 10, alto + 10);
        pincel.fillStyle = fondo;
        pincel.fill();
        pincel.strokeStyle = colores[1 + Math.floor(avance * (colores.length - 1) * 0.999)];
        pincel.lineWidth = 3 + (1 - detalle) * 3;
        pincel.stroke();
      }
    },
  },

  mosaico: {
    nombre: "Mosaico",
    dibujar(pincel, { ancho, alto, azar, colores, fondo, detalle }) {
      const columnas = Math.round(4 + detalle * 8);
      const lado = ancho / columnas;
      const filas = Math.ceil(alto / lado);
      const franjas = azar.elegir([2, 3, 3]);

      for (let fila = 0; fila < filas; fila += 1) {
        for (let columna = 0; columna < columnas; columna += 1) {
          pincel.save();
          pincel.beginPath();
          pincel.rect(columna * lado, fila * lado, lado + 0.6, lado + 0.6);
          pincel.clip();
          pincel.translate((columna + 0.5) * lado, (fila + 0.5) * lado);
          pincel.rotate((azar.entero(0, 3) * Math.PI) / 2);
          pincel.fillStyle = fondo;
          pincel.fillRect(-lado, -lado, lado * 2, lado * 2);

          [[-0.5, -0.5], [0.5, 0.5]].forEach(([x, y]) => {
            const tonos = azar.barajar([...colores]);
            for (let i = 0; i < franjas; i += 1) {
              const radio = lado * (0.5 + 0.34 * (1 - (2 * i) / franjas));
              pincel.fillStyle = tonos[i % tonos.length];
              pincel.beginPath();
              pincel.arc(x * lado, y * lado, radio, 0, Math.PI * 2);
              pincel.fill();
            }
            pincel.fillStyle = fondo;
            pincel.beginPath();
            pincel.arc(x * lado, y * lado, lado * 0.16, 0, Math.PI * 2);
            pincel.fill();
          });

          pincel.restore();
        }
      }
    },
  },

  orbes: {
    nombre: "Orbes",
    dibujar(pincel, { ancho, alto, azar, colores, fondo, detalle }) {
      const circulos = [];
      const mayor = 300 - detalle * 120;

      for (let intento = 0; intento < 1500 + detalle * 6000; intento += 1) {
        const x = azar.numero(-30, ancho + 30);
        const y = azar.numero(-30, alto + 30);
        let radio = mayor;
        for (const otro of circulos) {
          radio = Math.min(radio, Math.hypot(x - otro.x, y - otro.y) - otro.radio - 7);
          if (radio < 9) break;
        }
        if (radio >= 9) circulos.push({ x, y, radio });
      }

      circulos.forEach(({ x, y, radio }) => {
        const tonos = azar.barajar([...colores]);
        const tipo = radio < 26 ? 0 : azar.entero(0, 3);
        const circulo = (medida, color, dx = 0, dy = 0) => {
          pincel.fillStyle = color;
          pincel.beginPath();
          pincel.arc(x + dx, y + dy, medida, 0, Math.PI * 2);
          pincel.fill();
        };

        circulo(radio, tonos[0]);

        if (tipo === 1) {
          const anillos = Math.max(Math.round(radio / 24), 2);
          for (let i = 1; i < anillos; i += 1) circulo(radio * (1 - i / anillos), i % 2 ? fondo : tonos[i % tonos.length]);
        } else if (tipo === 2) {
          pincel.fillStyle = tonos[1];
          pincel.beginPath();
          const giro = (azar.entero(0, 7) * Math.PI) / 4;
          pincel.arc(x, y, radio, giro, giro + Math.PI);
          pincel.fill();
          circulo(radio * 0.42, fondo);
        } else if (tipo === 3) {
          const angulo = azar.numero(0, 6.28);
          circulo(radio * 0.56, tonos[1], Math.cos(angulo) * radio * 0.4, Math.sin(angulo) * radio * 0.4);
        }
      });
    },
  },

  relieve: {
    nombre: "Relieve",
    dibujar(pincel, { ancho, alto, azar, colores, tinta, detalle }) {
      const zoom = azar.numero(0.0016, 0.0026);
      const paso = 10;
      const columnas = Math.ceil(ancho / paso) + 1;
      const filas = Math.ceil(alto / paso) + 1;
      const niveles = Math.round(10 + detalle * 22);
      const mapa = Array.from({ length: filas }, (_, j) =>
        Array.from({ length: columnas }, (_, i) => azar.capas(i * paso * zoom, j * paso * zoom, 3)),
      );
      const valores = mapa.flat();
      const minimo = Math.min(...valores);
      const maximo = Math.max(...valores);

      const contorno = (nivel) => {
        const segmentos = new Path2D();
        for (let j = 0; j < filas - 1; j += 1) {
          for (let i = 0; i < columnas - 1; i += 1) {
            const esquinas = [mapa[j][i], mapa[j][i + 1], mapa[j + 1][i + 1], mapa[j + 1][i]];
            const lugares = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
            const dentro = [];
            const cortes = [];

            esquinas.forEach((valor, k) => {
              const siguiente = (k + 1) % 4;
              if (valor >= nivel) dentro.push(lugares[k]);
              if (valor >= nivel !== esquinas[siguiente] >= nivel) {
                const t = (nivel - valor) / (esquinas[siguiente] - valor);
                const corte = [
                  lugares[k][0] + (lugares[siguiente][0] - lugares[k][0]) * t,
                  lugares[k][1] + (lugares[siguiente][1] - lugares[k][1]) * t,
                ];
                cortes.push(corte);
              }
            });

            for (let c = 0; c + 1 < cortes.length; c += 2) {
              segmentos.moveTo(cortes[c][0] * paso, cortes[c][1] * paso);
              segmentos.lineTo(cortes[c + 1][0] * paso, cortes[c + 1][1] * paso);
            }
          }
        }
        return segmentos;
      };

      const manchas = Math.min(colores.length, 4);
      const muestra = 4;
      for (let y = 0; y < alto; y += muestra) {
        for (let x = 0; x < ancho; x += muestra) {
          const valor = (azar.capas(x * zoom, y * zoom, 3) - minimo) / (maximo - minimo);
          const banda = Math.floor(valor * (manchas + 1.6) - 0.9);
          if (banda < 0) continue;
          pincel.fillStyle = colores[Math.min(banda, manchas - 1)];
          pincel.fillRect(x, y, muestra + 0.5, muestra + 0.5);
        }
      }

      pincel.strokeStyle = tinta;
      pincel.lineCap = "round";
      for (let n = 1; n < niveles; n += 1) {
        pincel.lineWidth = n % 5 === 0 ? 4 : 1.6;
        pincel.stroke(contorno(minimo + ((maximo - minimo) * n) / niveles));
      }
    },
  },

  figuras: {
    nombre: "Figuras",
    dibujar(pincel, { ancho, alto, azar, colores, fondo, tinta, detalle }) {
      const columnas = Math.round(3 + detalle * 5);
      const lado = ancho / columnas;
      const filas = Math.ceil(alto / lado);
      const tonos = [...colores, fondo, tinta];

      const figuras = [
        () => pincel.arc(0, 0, lado / 2, 0, Math.PI * 2),
        () => pincel.arc(-lado / 2, -lado / 2, lado, 0, Math.PI / 2) || pincel.lineTo(-lado / 2, -lado / 2),
        () => pincel.arc(0, -lado / 2, lado / 2, 0, Math.PI),
        () => {
          pincel.moveTo(-lado / 2, lado / 2);
          pincel.lineTo(lado / 2, lado / 2);
          pincel.lineTo(-lado / 2, -lado / 2);
        },
        () => {
          [0, 2, 4].forEach((i) => pincel.rect(-lado / 2, -lado / 2 + (lado / 5) * i, lado, lado / 5));
        },
        () => {
          for (let i = 0; i < 4; i += 1) {
            for (let j = 0; j < 4; j += 1) {
              const x = -lado * 0.375 + i * lado * 0.25;
              const y = -lado * 0.375 + j * lado * 0.25;
              pincel.moveTo(x + lado * 0.07, y);
              pincel.arc(x, y, lado * 0.07, 0, Math.PI * 2);
            }
          }
        },
        () => {
          pincel.moveTo(0, -lado / 2);
          pincel.quadraticCurveTo(0, 0, lado / 2, 0);
          pincel.quadraticCurveTo(0, 0, 0, lado / 2);
          pincel.quadraticCurveTo(0, 0, -lado / 2, 0);
          pincel.quadraticCurveTo(0, 0, 0, -lado / 2);
        },
      ];

      for (let fila = 0; fila < filas; fila += 1) {
        for (let columna = 0; columna < columnas; columna += 1) {
          const base = azar.elegir(tonos);
          const frente = azar.elegir(tonos.filter((color) => color !== base));
          pincel.save();
          pincel.translate((columna + 0.5) * lado, (fila + 0.5) * lado);
          pincel.rotate((azar.entero(0, 3) * Math.PI) / 2);
          pincel.fillStyle = base;
          pincel.fillRect(-lado / 2 - 0.4, -lado / 2 - 0.4, lado + 0.8, lado + 0.8);
          pincel.fillStyle = frente;
          pincel.beginPath();
          azar.elegir(figuras)();
          pincel.fill();
          pincel.restore();
        }
      }
    },
  },
};
