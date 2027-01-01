// Motore: funzioni matematiche uguali in ogni browser.
// Seni, esponenziali, logaritmi e potenze possono differire nell'ultima cifra da un browser all'altro, e una differenza
// così piccola può crescere fino a cambiare la mappa. Qui si usano soltanto le quattro operazioni, che JavaScript definisce
// in modo esatto, e la radice quadrata, che i processori calcolano tutti allo stesso modo (IEEE 754).
//
// Coefficienti e riduzioni sono adattati da fdlibm, con questa nota:
//   Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
//   Developed at SunSoft, a Sun Microsystems, Inc. business.
//   Permission to use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved.
export const Calcolo = (() => {
  const {abs, floor, round, sqrt} = Math, MEZZO_PI = Math.PI / 2;

  // fra -45 e 45 gradi; y è la coda dell'argomento, perduta nell'arrotondamento
  const seno = (x, y) => {
    const z = x * x, v = z * x, r = 8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10)));
    return x - ((z * (.5 * y - v * r) - y) - v * -1.66666666666666324348e-01);
  };
  const coseno = (x, y) => {
    const z = x * x, r = z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11)))));
    const h = .5 * z, w = 1 - h;
    return w + (((1 - w) - h) + (z * r - x * y));
  };
  /** Riporta l'angolo fra -45 e 45 gradi; `giro` conta i quarti di giro, a partire da 0 per il seno e 1 per il coseno. */
  function angolo(x, giro) {
    let y = 0;
    if (abs(x) > Math.PI / 4) {
      const n = round(x / MEZZO_PI), r = x - n * 1.57079632673412561417, w = n * 6.07710050650619224932e-11;
      x = r - w; y = (r - x) - w; giro += n;
    }
    const q = giro - 4 * floor(giro / 4), v = q % 2 ? coseno(x, y) : seno(x, y);
    return q > 1 ? -v : v;
  }

  function potenzaDiDue(k) {
    let p = 1;
    for (let b = k < 0 ? .5 : 2, n = abs(k); n; n = floor(n / 2), b *= b) if (n % 2) p *= b;
    return p;
  }
  function exp(x) {
    if (x > 709) return Infinity;
    if (x < -700) return 0;
    const k = round(x * 1.44269504088896338700), alto = x - k * 6.93147180369123816490e-01, basso = k * 1.90821492927058770002e-10, r = alto - basso, t = r * r;
    const c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
    return (1 - ((basso - (r * c) / (2 - c)) - alto)) * potenzaDiDue(k);
  }
  /** Logaritmo naturale di un numero positivo. */
  function log(x) {
    if (!(x > 0) || x === Infinity) return x === 0 ? -Infinity : x === Infinity ? x : NaN;
    let k = 0;
    while (x >= 1.4142135623730951) { x /= 2; k++; }
    while (x < .7071067811865476) { x *= 2; k--; }
    const f = x - 1, s = f / (2 + f), z = s * s, w = z * z, meta = .5 * f * f;
    const r = w * (3.999999999940941908e-01 + w * (2.222219843214978396e-01 + w * 1.531383769920937332e-01)) + z * (6.666666666666735130e-01 + w * (2.857142874366239149e-01 + w * (1.818357216161805012e-01 + w * 1.479819860511658591e-01)));
    return k * 6.93147180369123816490e-01 - ((meta - (s * (meta + r) + k * 1.90821492927058770002e-10)) - f);
  }

  const resto = z => z * (1.66666666666666657415e-01 + z * (-3.25565818622400915405e-01 + z * (2.01212532134862925881e-01 + z * (-4.00555345006794114027e-02 + z * (7.91534994289814532176e-04 + z * 3.47933107596021167570e-05)))))
    / (1 + z * (-2.40339491173441421878 + z * (2.02094576023350569471 + z * (-6.88283971605453293030e-01 + z * 7.70381505559019352791e-02))));
  function asin(x) {
    const a = abs(x);
    if (a < .5) return x + x * resto(x * x);
    const z = (1 - a) / 2, s = sqrt(z), v = MEZZO_PI - 2 * (s + s * resto(z));
    return x < 0 ? -v : v;
  }

  return {
    sin: x => angolo(x, 0), cos: x => angolo(x, 1), exp, log, asin, acos: x => MEZZO_PI - asin(x),
    /** Base non negativa. */
    pow: (base, esponente) => base === 0 ? 0 : exp(esponente * log(base)),
    hypot: (x, y) => sqrt(x * x + y * y),
    quad: x => x * x,
  };
})();
