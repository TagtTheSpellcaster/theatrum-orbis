// Zoom e spostamento: soltanto conti. Una vista {k, x, y} porta il punto p della mappa in p * k + (x, y) del riquadro.
export const ZOOM_MASSIMO = 8;

/** La mappa intera, centrata nel riquadro. */
export function adatta({l, a, L, A}) {
  const k = Math.min(l / L, a / A);
  return {k, x: (l - L * k) / 2, y: (a - A * k) / 2};
}

/** Riporta la vista nei limiti: mai più piccola della mappa intera, mai bordi vuoti evitabili. */
export function limita({k, x, y}, misure) {
  const {l, a, L, A} = misure, minimo = adatta(misure).k, q = Math.max(minimo, Math.min(minimo * ZOOM_MASSIMO, k));
  const asse = (v, riquadro, mappa) => mappa <= riquadro ? (riquadro - mappa) / 2 : Math.max(riquadro - mappa, Math.min(0, v));
  return {k: q, x: asse(x, l, L * q), y: asse(y, a, A * q)};
}

/** Ingrandisce di `fattore` tenendo fermo il punto (px, py) del riquadro. */
export function ingrandisci(vista, fattore, px, py, misure) {
  const minimo = adatta(misure).k, k = Math.max(minimo, Math.min(minimo * ZOOM_MASSIMO, vista.k * fattore)), f = k / vista.k;
  return limita({k, x: px - (px - vista.x) * f, y: py - (py - vista.y) * f}, misure);
}

export const sposta = (vista, dx, dy, misure) => limita({k: vista.k, x: vista.x + dx, y: vista.y + dy}, misure);
