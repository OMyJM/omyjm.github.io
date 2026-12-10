/* Formulario de vigas de un vano, con cualquier combinación de apoyos y cargas.
   La viga se resuelve por el método de rigidez (elementos de viga de Euler-Bernoulli con cargas
   equivalentes consistentes). Cortantes y momentos se obtienen por equilibrio a partir de las reacciones.
   Convenios: cargas positivas hacia abajo, momentos aplicados positivos en sentido horario,
   momento flector positivo si tracciona la cara inferior (se dibuja hacia abajo). */
(function () {
  'use strict';
  var f = window.fmt, PF = window.PERFILES;
  function $(id) { return document.getElementById(id); }
  function num(v, d) { var x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : (d === undefined ? 0 : d); }
  function fv(v) { var a = Math.abs(v); return f(v, a >= 100 ? 1 : 2); }

  var TODO = 'todo'; // carga repartida en toda la luz
  function U(q) { return { t: 'q', a: 0, b: TODO, q1: q, q2: q }; }
  // id, nombre, apoyo izq., apoyo dcho., luz, cargas   (A articulado, E empotrado, L libre)
  var CASOS = [
    ['ba_q', 'Biapoyada · carga uniforme', 'A', 'A', 6, [U(20)]],
    ['ba_P', 'Biapoyada · puntual en el centro', 'A', 'A', 6, [{ t: 'P', a: 3, v: 50 }]],
    ['ba_Pa', 'Biapoyada · puntual en cualquier posición', 'A', 'A', 6, [{ t: 'P', a: 2, v: 50 }]],
    ['ba_2P', 'Biapoyada · dos puntuales simétricas', 'A', 'A', 6, [{ t: 'P', a: 2, v: 30 }, { t: 'P', a: 4, v: 30 }]],
    ['ba_tri', 'Biapoyada · carga triangular', 'A', 'A', 6, [{ t: 'q', a: 0, b: TODO, q1: 0, q2: 20 }]],
    ['ba_trap', 'Biapoyada · carga trapezoidal', 'A', 'A', 6, [{ t: 'q', a: 0, b: TODO, q1: 10, q2: 25 }]],
    ['ba_qp', 'Biapoyada · uniforme en parte de la luz', 'A', 'A', 6, [{ t: 'q', a: 0, b: 3, q1: 20, q2: 20 }]],
    ['ba_qP', 'Biapoyada · uniforme más puntual', 'A', 'A', 6, [U(10), { t: 'P', a: 3, v: 40 }]],
    ['ba_M', 'Biapoyada · momento en un extremo', 'A', 'A', 6, [{ t: 'M', a: 0, v: 40 }]],
    ['emp_q', 'Biempotrada · carga uniforme', 'E', 'E', 6, [U(20)]],
    ['emp_P', 'Biempotrada · puntual en el centro', 'E', 'E', 6, [{ t: 'P', a: 3, v: 50 }]],
    ['ae_q', 'Empotrada-apoyada · carga uniforme', 'E', 'A', 6, [U(20)]],
    ['ae_P', 'Empotrada-apoyada · puntual en el centro', 'E', 'A', 6, [{ t: 'P', a: 3, v: 50 }]],
    ['vol_q', 'Voladizo · carga uniforme', 'E', 'L', 3, [U(10)]],
    ['vol_P', 'Voladizo · puntual en el extremo', 'E', 'L', 3, [{ t: 'P', a: 3, v: 20 }]],
    ['vol_tri', 'Voladizo · carga triangular', 'E', 'L', 3, [{ t: 'q', a: 0, b: TODO, q1: 10, q2: 0 }]],
    ['vol_qP', 'Voladizo · uniforme más puntual en el extremo', 'E', 'L', 3, [U(5), { t: 'P', a: 3, v: 10 }]]
  ];
  var NOMBRE_AP = { A: 'Apoyo articulado', E: 'Empotramiento', L: 'Extremo libre' };

  var st = { apI: 'A', apD: 'A', L: 6, cargas: [] };
  var selCaso = $('vg-caso'), selP = $('vg-perfil');
  selCaso.innerHTML = CASOS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + '</option>'; }).join('') + '<option value="">Personalizada</option>';
  selP.innerHTML = '<option value="">— Introducir I y W a mano —</option>' + PF.map(function (p) { return '<option>' + p.nombre + '</option>'; }).join('');
  var qp = new URLSearchParams(location.search).get('perfil');
  selP.value = qp && PF.some(function (p) { return p.nombre === qp; }) ? qp : 'IPE 300';

  function copia(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
  function cargaCaso(id) {
    var c = CASOS.filter(function (x) { return x[0] === id; })[0]; if (!c) return;
    st.apI = c[2]; st.apD = c[3]; st.L = c[4]; st.cargas = c[5].map(copia);
    $('vg-apI').value = st.apI; $('vg-apD').value = st.apD; $('vg-L').value = st.L;
    pintaCargas(); calcula();
  }

  // ---------------- formulario de cargas ----------------
  function campo(i, k, et, val) {
    return '<div class="campo"><label for="vg-c' + i + k + '">' + et + '</label><input id="vg-c' + i + k + '" data-i="' + i + '" data-k="' + k + '" type="number" step="any" value="' + (+val.toFixed(4)) + '"></div>';
  }
  function pintaCargas() {
    $('vg-cargas').innerHTML = st.cargas.map(function (c, i) {
      var h = '<div class="carga"><div class="carga-cab"><select data-i="' + i + '" data-k="t" aria-label="Tipo de la carga ' + (i + 1) + '">' +
        '<option value="q"' + (c.t === 'q' ? ' selected' : '') + '>Carga repartida (kN/m)</option>' +
        '<option value="P"' + (c.t === 'P' ? ' selected' : '') + '>Carga puntual (kN)</option>' +
        '<option value="M"' + (c.t === 'M' ? ' selected' : '') + '>Momento puntual (kN·m)</option></select>' +
        '<button type="button" class="carga-x" data-x="' + i + '" aria-label="Quitar la carga ' + (i + 1) + '">×</button></div><div class="carga-campos">';
      if (c.t === 'q') h += campo(i, 'q1', 'q inicial', c.q1) + campo(i, 'q2', 'q final', c.q2) + campo(i, 'a', 'x desde (m)', c.a) + campo(i, 'b', 'x hasta (m)', c.b === TODO ? st.L : c.b);
      else h += campo(i, 'v', c.t === 'P' ? 'P (kN)' : 'M (kN·m)', c.v) + campo(i, 'a', 'x (m)', c.a);
      return h + '</div></div>';
    }).join('') || '<p class="nota">Sin cargas: añade al menos una o suma el peso propio.</p>';
  }
  $('vg-cargas').addEventListener('input', function (e) {
    var t = e.target, i = +t.dataset.i, k = t.dataset.k;
    if (!k || k === 't' || !st.cargas[i]) return;
    st.cargas[i][k] = num(t.value);
    selCaso.value = ''; calcula();
  });
  $('vg-cargas').addEventListener('change', function (e) {
    var t = e.target; if (t.dataset.k !== 't') return;
    var i = +t.dataset.i, L = st.L;
    st.cargas[i] = t.value === 'q' ? U(10) : t.value === 'P' ? { t: 'P', a: L / 2, v: 20 } : { t: 'M', a: 0, v: 10 };
    selCaso.value = ''; pintaCargas(); calcula();
  });
  $('vg-cargas').addEventListener('click', function (e) {
    var b = e.target.closest('[data-x]'); if (!b) return;
    st.cargas.splice(+b.dataset.x, 1); selCaso.value = ''; pintaCargas(); calcula();
  });
  $('vg-add').addEventListener('click', function () {
    st.cargas.push({ t: 'P', a: st.L / 2, v: 20 }); selCaso.value = ''; pintaCargas(); calcula();
  });
  selCaso.addEventListener('change', function () { if (selCaso.value) cargaCaso(selCaso.value); });
  $('vg-apI').addEventListener('change', function () { st.apI = this.value; selCaso.value = ''; calcula(); });
  $('vg-apD').addEventListener('change', function () { st.apD = this.value; selCaso.value = ''; calcula(); });
  $('vg-L').addEventListener('input', function () {
    var L = num(this.value); if (!(L > 0)) return;
    st.L = L; selCaso.value = '';
    pintaCargas(); calcula();
  });
  ['vg-perfil', 'vg-pp', 'vg-I', 'vg-W', 'vg-E', 'vg-lim'].forEach(function (id) {
    $(id).addEventListener('input', calcula); $(id).addEventListener('change', calcula);
  });

  // ---------------- cálculo ----------------
  function qEn(c, x) { return c.b - c.a > 1e-12 ? c.q1 + (c.q2 - c.q1) * (x - c.a) / (c.b - c.a) : c.q1; }

  function resuelve(L, apI, apD, cargas, EI) {
    var eps = 1e-9 * L, sop = [];
    if (apI !== 'L') sop.push({ x: 0, t: apI });
    if (apD !== 'L') sop.push({ x: L, t: apD });
    var clave = [0, L];
    cargas.forEach(function (c) { clave.push(c.a); if (c.t === 'q') clave.push(c.b); });
    clave.sort(function (a, b) { return a - b; });
    var k = [];
    clave.forEach(function (x) { if (!k.length || x - k[k.length - 1] > eps) k.push(x); });
    // nudos: puntos clave y subdivisión en tramos de L/240 como máximo
    var xs = [k[0]], h = L / 240, i, j;
    for (i = 1; i < k.length; i++) {
      var n = Math.max(1, Math.ceil((k[i] - k[i - 1]) / h - 1e-9));
      for (j = 1; j <= n; j++) xs.push(k[i - 1] + (k[i] - k[i - 1]) * j / n);
    }
    var nn = xs.length, nd = 2 * nn;
    function nodo(x) {
      var lo = 0, hi = nn - 1;
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
      return Math.abs(xs[lo] - x) <= Math.abs(xs[hi] - x) ? lo : hi;
    }
    // matriz de rigidez en banda (semiancho 3, triángulo superior) y vector de cargas
    var A = new Float64Array(nd * 4), F = new Float64Array(nd);
    function suma(r, c, v) { if (c < r) { var t = r; r = c; c = t; } A[r * 4 + (c - r)] += v; }
    for (var e = 0; e < nn - 1; e++) {
      var x1 = xs[e], x2 = xs[e + 1], le = x2 - x1, c0 = EI / (le * le * le);
      var ke = [[12, 6 * le, -12, 6 * le], [6 * le, 4 * le * le, -6 * le, 2 * le * le], [-12, -6 * le, 12, -6 * le], [6 * le, 2 * le * le, -6 * le, 4 * le * le]];
      var d = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3], a, b;
      for (a = 0; a < 4; a++) for (b = a; b < 4; b++) suma(d[a], d[b], c0 * ke[a][b]);
      var xm = (x1 + x2) / 2;
      for (a = 0; a < cargas.length; a++) {
        var c = cargas[a];
        if (c.t !== 'q' || xm < c.a || xm > c.b) continue;
        var p1 = -qEn(c, x1), p2 = -qEn(c, x2); // hacia arriba positivo
        F[d[0]] += le * (21 * p1 + 9 * p2) / 60; F[d[1]] += le * le * (3 * p1 + 2 * p2) / 60;
        F[d[2]] += le * (9 * p1 + 21 * p2) / 60; F[d[3]] -= le * le * (2 * p1 + 3 * p2) / 60;
      }
    }
    cargas.forEach(function (c) {
      if (c.t === 'P') F[2 * nodo(c.a)] -= c.v;
      if (c.t === 'M') F[2 * nodo(c.a) + 1] -= c.v; // horario positivo -> antihorario negativo
    });
    var A0 = A.slice(), F0 = F.slice(), fij = [];
    sop.forEach(function (s) { var n = nodo(s.x); fij.push(2 * n); if (s.t === 'E') fij.push(2 * n + 1); });
    fij.forEach(function (g) {
      for (var r = Math.max(0, g - 3); r < g; r++) A[r * 4 + (g - r)] = 0;
      for (var s = 1; s <= 3 && g + s < nd; s++) A[g * 4 + s] = 0;
      A[g * 4] = 1; F[g] = 0;
    });
    // eliminación de Gauss en banda (matriz simétrica definida positiva)
    var kk, ii, jj;
    for (kk = 0; kk < nd; kk++) {
      var piv = A[kk * 4];
      for (ii = kk + 1; ii <= Math.min(kk + 3, nd - 1); ii++) {
        var fac = A[kk * 4 + (ii - kk)] / piv; if (!fac) continue;
        for (jj = ii; jj <= Math.min(kk + 3, nd - 1); jj++) A[ii * 4 + (jj - ii)] -= fac * A[kk * 4 + (jj - kk)];
        F[ii] -= fac * F[kk];
      }
    }
    var u = new Float64Array(nd);
    for (kk = nd - 1; kk >= 0; kk--) {
      var s2 = F[kk];
      for (jj = kk + 1; jj <= Math.min(kk + 3, nd - 1); jj++) s2 -= A[kk * 4 + (jj - kk)] * u[jj];
      u[kk] = s2 / A[kk * 4];
    }
    function Ku(r) {
      var s = 0;
      for (var c = Math.max(0, r - 3); c <= Math.min(nd - 1, r + 3); c++) s += (c >= r ? A0[r * 4 + (c - r)] : A0[c * 4 + (r - c)]) * u[c];
      return s;
    }
    var reac = sop.map(function (s) {
      var n = nodo(s.x);
      return { x: s.x, t: s.t, R: Ku(2 * n) - F0[2 * n], C: s.t === 'E' ? Ku(2 * n + 1) - F0[2 * n + 1] : 0 };
    });
    // esfuerzos por equilibrio de la parte izquierda de la sección
    var fuerzas = [], pares = [], rep = [];
    reac.forEach(function (r) { fuerzas.push([r.x, r.R]); if (r.t === 'E') pares.push([r.x, r.C]); });
    cargas.forEach(function (c) { if (c.t === 'P') fuerzas.push([c.a, -c.v]); else if (c.t === 'M') pares.push([c.a, -c.v]); else rep.push(c); });
    function esf(x, dcha) {
      var V = 0, M = 0;
      fuerzas.forEach(function (p) { if (p[0] < x - eps || (dcha && Math.abs(p[0] - x) <= eps)) { V += p[1]; M += p[1] * (x - p[0]); } });
      pares.forEach(function (p) { if (p[0] < x - eps || (dcha && Math.abs(p[0] - x) <= eps)) M -= p[1]; });
      rep.forEach(function (c) {
        if (x <= c.a) return;
        var s = Math.min(x, c.b), l0 = s - c.a; if (l0 <= 0) return;
        var pa = -c.q1, ps = -qEn(c, s), R1 = pa * l0, R2 = (ps - pa) * l0 / 2;
        V += R1 + R2; M += R1 * (x - c.a - l0 / 2) + R2 * (x - c.a - 2 * l0 / 3);
      });
      return [V, M];
    }
    function esClave(x) { return k.some(function (y) { return Math.abs(y - x) <= eps; }); }
    var m = [];
    xs.forEach(function (x) {
      if (esClave(x)) { var l = esf(x, false), r = esf(x, true); m.push({ x: x, V: l[0], M: l[1] }); m.push({ x: x, V: r[0], M: r[1] }); }
      else { var q = esf(x, true); m.push({ x: x, V: q[0], M: q[1] }); }
    });
    var ext = [];
    for (i = 1; i < m.length; i++) {
      var s1 = m[i - 1], sB = m[i];
      if (sB.x - s1.x > eps && s1.V * sB.V < 0) {
        var x0 = s1.x + s1.V / (s1.V - sB.V) * (sB.x - s1.x);
        ext.push({ x: x0, M: esf(x0, true)[1] });
      }
    }
    var dv = xs.map(function (x, n) { return -u[2 * n]; }); // flecha hacia abajo positiva (m)
    return { L: L, xs: xs, dv: dv, reac: reac, m: m, ext: ext, clave: k, esf: esf, eps: eps };
  }

  function perfil() { return PF.filter(function (p) { return p.nombre === selP.value; })[0] || null; }

  function calcula() {
    var p = perfil(), E = num($('vg-E').value, 210000), lim = num($('vg-lim').value, 300), L = st.L;
    $('vg-manual').style.display = p ? 'none' : '';
    $('vg-pp-fila').style.display = p ? '' : 'none';
    var I = p ? p.Iy : num($('vg-I').value), W = p ? p.Wy : num($('vg-W').value);
    var cargas = [];
    st.cargas.forEach(function (c0) {
      var c = copia(c0);
      if (c.b === TODO) c.b = L;
      c.a = Math.min(Math.max(c.a, 0), L);
      if (c.t === 'q') { c.b = Math.min(Math.max(c.b, 0), L); if (c.b < c.a) { var t = c.a; c.a = c.b; c.b = t; var tq = c.q1; c.q1 = c.q2; c.q2 = tq; } if (c.b - c.a < 1e-9) return; }
      cargas.push(c);
    });
    var pp = p && $('vg-pp').checked ? p.P * 9.81 / 1000 : 0;
    if (pp > 0) cargas.push({ t: 'q', a: 0, b: L, q1: pp, q2: pp, pp: true });
    var estable = st.apI === 'E' || st.apD === 'E' ? !(st.apI === 'L' && st.apD === 'L') : (st.apI === 'A' && st.apD === 'A');
    var err = !(L > 0) ? 'Indica una luz mayor que cero.' :
      !(I > 0) || !(E > 0) ? 'Indica valores de I y de E mayores que cero.' :
      !estable ? 'Con estos apoyos la viga es un mecanismo y no se puede calcular: necesita un empotramiento o dos apoyos.' :
      !cargas.length ? 'Añade al menos una carga.' : '';
    if (err) { $('vg-res').innerHTML = '<div class="aviso">' + err + '</div>'; $('vg-dib').innerHTML = ''; return; }
    var EI = E * 1000 * I * 1e-8; // kN·m²
    var r = resuelve(L, st.apI, st.apD, cargas, EI);
    resultados(r, cargas, W, lim, pp);
    dibuja(r, cargas);
  }

  function extremos(r) {
    var o = { Mp: 0, xMp: 0, Mn: 0, xMn: 0, V: 0, xV: 0, d: 0, xd: 0 };
    r.m.concat(r.ext).forEach(function (s) {
      if (s.M > o.Mp) { o.Mp = s.M; o.xMp = s.x; }
      if (s.M < o.Mn) { o.Mn = s.M; o.xMn = s.x; }
      if (s.V !== undefined && Math.abs(s.V) > Math.abs(o.V)) { o.V = s.V; o.xV = s.x; }
    });
    r.dv.forEach(function (d, i) { if (Math.abs(d) > Math.abs(o.d)) { o.d = d; o.xd = r.xs[i]; } });
    return o;
  }

  function resultados(r, cargas, W, lim, pp) {
    var o = extremos(r), L = r.L, tol = 1e-4 * Math.max(o.Mp, -o.Mn, 1e-9) + 5e-4; // descarta restos numéricos
    var vol = st.apI === 'L' || st.apD === 'L', Lref = vol ? 2 * L : L;
    var dmm = Math.abs(o.d) * 1000, dlim = Lref * 1000 / lim;
    var Mabs = Math.max(o.Mp, -o.Mn), sigma = Mabs * 1000 / W;
    var filas = r.reac.map(function (a) {
      var Mi = a.t === 'E' ? r.esf(a.x, a.x === 0)[1] : null;
      return '<tr><th>' + NOMBRE_AP[a.t] + ' · x = ' + f(a.x, 2) + ' m</th><td>' + fv(a.R) + ' kN' + (a.R >= 0 ? ' ↑' : ' ↓') + '</td><td>' + (Mi === null ? '—' : fv(Mi) + ' kN·m') + '</td></tr>';
    }).join('');
    var h = '<table class="tabla comp"><thead><tr><th>Reacciones</th><th>Vertical</th><th>Momento flector</th></tr></thead><tbody>' + filas + '</tbody></table><dl class="res">' +
      (o.Mp > tol ? '<div><dt>Momento máximo positivo</dt><dd>' + fv(o.Mp) + ' kN·m <small>(x = ' + f(o.xMp, 2) + ' m)</small></dd></div>' : '') +
      (o.Mn < -tol ? '<div><dt>Momento máximo negativo</dt><dd>' + fv(o.Mn) + ' kN·m <small>(x = ' + f(o.xMn, 2) + ' m)</small></dd></div>' : '') +
      '<div><dt>Cortante máximo</dt><dd>' + fv(Math.abs(o.V)) + ' kN <small>(x = ' + f(o.xV, 2) + ' m)</small></dd></div>' +
      '<div><dt>Flecha máxima</dt><dd>' + f(dmm, 1) + ' mm <small>(x = ' + f(o.xd, 2) + ' m · L/' + (dmm > 0 ? f(L * 1000 / dmm, 0) : '∞') + ')</small></dd></div>' +
      '<div class="' + (dmm <= dlim ? 'ok' : 'no') + '"><dt>Límite de flecha ' + (vol ? '2L' : 'L') + '/' + lim + '</dt><dd>' + f(dlim, 1) + ' mm · ' + (dmm <= dlim ? 'cumple' : 'no cumple') + '</dd></div>' +
      (isFinite(sigma) && W > 0 ? '<div><dt>Tensión máxima σ = M/W<sub>el</sub></dt><dd>' + f(sigma, 0) + ' N/mm²</dd></div>' +
        '<div class="' + (sigma <= 275 / 1.05 ? 'ok' : 'no') + '"><dt>Aprovechamiento elástico S275</dt><dd>' + f(sigma / (275 / 1.05) * 100, 0) + ' %</dd></div>' +
        '<div class="' + (sigma <= 355 / 1.05 ? 'ok' : 'no') + '"><dt>Aprovechamiento elástico S355</dt><dd>' + f(sigma / (355 / 1.05) * 100, 0) + ' %</dd></div>' : '') +
      '</dl>' + (pp > 0 ? '<p class="nota">Incluye el peso propio del perfil: ' + f(pp, 2) + ' kN/m.</p>' : '') +
      '<p class="nota">La tensión es una comprobación elemental de flexión (M/W<sub>el</sub> frente a f<sub>y</sub>/γ<sub>M0</sub>), no una verificación completa según el Código Estructural: no incluye pandeo lateral, abolladura, interacción con el cortante ni uniones.</p>';
    $('vg-res').innerHTML = h;
  }

  // ---------------- dibujo ----------------
  function dibuja(r, cargas) {
    var L = r.L, X0 = 60, X1 = 590, sx = (X1 - X0) / L, o = extremos(r), eps = r.eps;
    function X(x) { return X0 + x * sx; }
    function T(x, y, txt, anc, col, extra) {
      return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (anc || 'middle') + '" fill="' + (col || '#1E2D3D') + '" font-size="12.5"' + (extra || '') + '>' + txt + '</text>';
    }
    function anc(x) { return X(x) < X0 + 30 ? 'start' : X(x) > X1 - 30 ? 'end' : 'middle'; }
    var s = '<svg viewBox="0 0 650 600"role="img" aria-label="Esquema de la viga, diagramas de cortantes y de momentos y deformada" font-family="Segoe UI,Arial,sans-serif">';
    s += '<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#A9672F"/></marker>' +
      '<marker id="fm" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#A9672F"/></marker></defs>';
    // líneas guía en los extremos
    s += '<g stroke="#C9CED4" stroke-dasharray="3 4"><line x1="' + X0 + '" y1="60" x2="' + X0 + '" y2="575"/><line x1="' + X1 + '" y1="60" x2="' + X1 + '" y2="575"/></g>';

    // 1. esquema
    var Yb = 96;
    var qmax = 0; cargas.forEach(function (c) { if (c.t === 'q' && !c.pp) qmax = Math.max(qmax, Math.abs(c.q1), Math.abs(c.q2)); });
    cargas.forEach(function (c) {
      if (c.t === 'q' && !c.pp && qmax > 0) {
        var h1 = 34 * Math.abs(c.q1) / qmax, h2 = 34 * Math.abs(c.q2) / qmax, xa = X(c.a), xb = X(c.b), y0 = Yb - 5;
        s += '<polygon points="' + xa + ',' + y0 + ' ' + xa + ',' + (y0 - h1) + ' ' + xb + ',' + (y0 - h2) + ' ' + xb + ',' + y0 + '" fill="rgba(169,103,47,.12)" stroke="#A9672F" stroke-width="1.2"/>';
        var nfl = Math.max(2, Math.round((xb - xa) / 26));
        for (var i = 0; i <= nfl; i++) {
          var xf = xa + (xb - xa) * i / nfl, hf = h1 + (h2 - h1) * i / nfl;
          if (hf > 6) s += '<line x1="' + xf + '" y1="' + (y0 - hf) + '" x2="' + xf + '" y2="' + (y0 - 2) + '" stroke="#A9672F" stroke-width="1.2" marker-end="url(#fl)"/>';
        }
        var et = Math.abs(c.q1 - c.q2) < 1e-9 ? fv(c.q1) + ' kN/m' : fv(c.q1) + ' → ' + fv(c.q2) + ' kN/m';
        s += T((xa + xb) / 2, y0 - Math.max(h1, h2) - 6, et, 'middle', '#A9672F');
      } else if (c.t === 'P') {
        var xp = X(c.a);
        s += '<line x1="' + xp + '" y1="' + (Yb - 58) + '" x2="' + xp + '" y2="' + (Yb - 4) + '" stroke="#A9672F" stroke-width="2.5" marker-end="url(#fl)"/>';
        s += T(xp + 5, Yb - 62, fv(c.v) + ' kN', anc(c.a) === 'end' ? 'end' : 'start', '#A9672F', ' font-weight="700"');
      } else if (c.t === 'M') {
        var xm = X(c.a), sent = c.v >= 0; // horario
        s += '<path d="M' + (xm - 16) + ',' + (Yb - 4) + ' A16,16 0 1,1 ' + (xm + 16) + ',' + (Yb - 4) + '" fill="none" stroke="#A9672F" stroke-width="2" marker-' + (sent ? 'end' : 'start') + '="url(#fm)"/>';
        s += T(xm, Yb - 26, fv(Math.abs(c.v)) + ' kN·m', anc(c.a), '#A9672F', ' font-weight="700"');
      }
    });
    s += '<line x1="' + X0 + '" y1="' + Yb + '" x2="' + X1 + '" y2="' + Yb + '" stroke="#1E2D3D" stroke-width="5"/>';
    function apoyo(xp) { return '<path d="M' + xp + ',' + (Yb + 3) + 'l-11,17h22z" fill="#fff" stroke="#1E2D3D" stroke-width="2"/><line x1="' + (xp - 16) + '" y1="' + (Yb + 24) + '" x2="' + (xp + 16) + '" y2="' + (Yb + 24) + '" stroke="#1E2D3D" stroke-width="1.5"/>'; }
    function emp(xp, dir) {
      var g = '<line x1="' + xp + '" y1="' + (Yb - 24) + '" x2="' + xp + '" y2="' + (Yb + 24) + '" stroke="#1E2D3D" stroke-width="3"/>';
      for (var k = -22; k <= 16; k += 8) g += '<line x1="' + xp + '" y1="' + (Yb + k) + '" x2="' + (xp - 9 * dir) + '" y2="' + (Yb + k + 8) + '" stroke="#1E2D3D"/>';
      return g;
    }
    if (st.apI === 'A') s += apoyo(X0); if (st.apI === 'E') s += emp(X0, 1);
    if (st.apD === 'A') s += apoyo(X1); if (st.apD === 'E') s += emp(X1, -1);
    s += '<g stroke="#4A5663" stroke-width="1"><line x1="' + X0 + '" y1="' + (Yb + 40) + '" x2="' + X1 + '" y2="' + (Yb + 40) + '"/><line x1="' + X0 + '" y1="' + (Yb + 34) + '" x2="' + X0 + '" y2="' + (Yb + 46) + '"/><line x1="' + X1 + '" y1="' + (Yb + 34) + '" x2="' + X1 + '" y2="' + (Yb + 46) + '"/></g>';
    s += T((X0 + X1) / 2, Yb + 36, 'L = ' + f(L, 2) + ' m', 'middle', '#4A5663');

    // función común para los diagramas
    function diagrama(y0, amp, clave, titulo, color, abajo, etiquetas) {
      var mx = 0; r.m.forEach(function (p) { mx = Math.max(mx, Math.abs(p[clave])); });
      var sc = mx > 1e-9 ? amp / mx : 0, sg = abajo ? 1 : -1;
      function Y(v) { return y0 + sg * v * sc; }
      var pts = r.m.map(function (p) { return X(p.x).toFixed(1) + ',' + Y(p[clave]).toFixed(1); }).join(' ');
      var g = T(8, y0 - amp - 26, titulo, 'start', '#4A5663', ' font-weight="700"');
      g += '<polygon points="' + X0 + ',' + y0 + ' ' + pts + ' ' + X1 + ',' + y0 + '" fill="' + color + '" fill-opacity=".16" stroke="' + color + '" stroke-width="2" stroke-linejoin="round"/>';
      g += '<line x1="' + X0 + '" y1="' + y0 + '" x2="' + X1 + '" y2="' + y0 + '" stroke="#4A5663"/>';
      var usados = [];
      etiquetas.forEach(function (e) {
        if (Math.abs(e.v) < 1e-4 * mx + 5e-4) return;
        var yv = Y(e.v), fuera = (sg * e.v > 0);
        var yt = fuera ? yv + 15 : yv - 6;
        if (!abajo) yt = e.v > 0 ? yv - 6 : yv + 15;
        var xt = X(e.x) + (e.lado === 'i' ? -4 : e.lado === 'd' ? 4 : 0);
        var a = e.lado === 'i' ? 'end' : e.lado === 'd' ? 'start' : anc(e.x);
        if (usados.some(function (u) { return Math.abs(u[0] - xt) < 38 && Math.abs(u[1] - yt) < 13; })) return;
        usados.push([xt, yt]);
        g += '<circle cx="' + X(e.x).toFixed(1) + '" cy="' + yv.toFixed(1) + '" r="2.6" fill="' + color + '"/>';
        g += T(xt, yt, fv(e.v), a, '#1E2D3D', ' font-weight="600"');
      });
      return g;
    }
    // etiquetas de cortante: a izquierda y derecha de cada punto clave
    var eV = [], eM = [];
    r.clave.forEach(function (x) {
      var l = r.esf(x, false), d = r.esf(x, true), salto = Math.abs(l[0] - d[0]) > 1e-6;
      if (salto) { if (x > eps) eV.push({ x: x, v: l[0], lado: 'i' }); if (x < L - eps) eV.push({ x: x, v: d[0], lado: 'd' }); }
      else eV.push({ x: x, v: d[0] });
      if (Math.abs(l[1] - d[1]) > 1e-6) { if (x > eps) eM.push({ x: x, v: l[1], lado: 'i' }); if (x < L - eps) eM.push({ x: x, v: d[1], lado: 'd' }); }
      else eM.push({ x: x, v: x < L - eps ? d[1] : l[1] });
    });
    r.ext.forEach(function (e) { eM.unshift({ x: e.x, v: e.M }); });
    s += diagrama(244, 44, 'V', 'Cortantes V (kN)', '#2F6690', false, eV);
    s += diagrama(398, 54, 'M', 'Momentos flectores M (kN·m) · positivos hacia abajo', '#A9672F', true, eM);

    // deformada (exagerada)
    var y0 = 530, dmax = 0; r.dv.forEach(function (d) { dmax = Math.max(dmax, Math.abs(d)); });
    var sd = dmax > 0 ? 36 / dmax : 0;
    s += T(8, y0 - 46, 'Deformada (exagerada) y flecha máxima', 'start', '#4A5663', ' font-weight="700"');
    s += '<line x1="' + X0 + '" y1="' + y0 + '" x2="' + X1 + '" y2="' + y0 + '" stroke="#8796A6" stroke-dasharray="5 4"/>';
    s += '<polyline points="' + r.xs.map(function (x, i) { return X(x).toFixed(1) + ',' + (y0 + r.dv[i] * sd).toFixed(1); }).join(' ') + '" fill="none" stroke="#1E2D3D" stroke-width="2.5"/>';
    if (dmax > 0) {
      var yd = y0 + o.d * sd;
      s += '<circle cx="' + X(o.xd) + '" cy="' + yd + '" r="3.5" fill="#A9672F"/>';
      s += T(X(o.xd) + (anc(o.xd) === 'end' ? -6 : anc(o.xd) === 'start' ? 6 : 0), o.d >= 0 ? yd + 18 : yd - 8, 'δ = ' + f(Math.abs(o.d) * 1000, 1) + ' mm · x = ' + f(o.xd, 2) + ' m', anc(o.xd), '#A9672F', ' font-weight="700"');
    }
    s += '</svg>';
    $('vg-dib').innerHTML = s;
  }

  cargaCaso(CASOS[0][0]);
})();
