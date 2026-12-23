class Azar {
  constructor(semilla) {
    this.estado = semilla >>> 0;
    this.tabla = Array.from({ length: 256 }, (_, i) => i);
    this.barajar(this.tabla);
    this.tabla = [...this.tabla, ...this.tabla];
  }

  numero(minimo = 0, maximo = 1) {
    this.estado = (this.estado + 0x6d2b79f5) >>> 0;
    let t = this.estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return minimo + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (maximo - minimo);
  }

  entero(minimo, maximo) {
    return Math.floor(this.numero(minimo, maximo + 1));
  }

  elegir(lista) {
    return lista[Math.floor(this.numero() * lista.length)];
  }

  barajar(lista) {
    for (let i = lista.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.numero() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  ruido(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const suave = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const mezclar = (a, b, t) => a + (b - a) * t;
    const esquina = (dx, dy) => {
      const valor = this.tabla[this.tabla[(xi + dx) & 255] + ((yi + dy) & 255)];
      const angulo = (valor / 256) * Math.PI * 2;
      return Math.cos(angulo) * (xf - dx) + Math.sin(angulo) * (yf - dy);
    };

    const u = suave(xf);
    return mezclar(mezclar(esquina(0, 0), esquina(1, 0), u), mezclar(esquina(0, 1), esquina(1, 1), u), suave(yf));
  }

  capas(x, y, cantidad = 3) {
    let total = 0;
    let peso = 1;
    let escala = 1;

    for (let i = 0; i < cantidad; i += 1) {
      total += this.ruido(x * escala + i * 17.3, y * escala + i * 9.1) * peso;
      peso *= 0.5;
      escala *= 2;
    }

    return total;
  }
}
