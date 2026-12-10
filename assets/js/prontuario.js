/* Prontuario de perfiles: tabla filtrable, búsqueda del perfil más ligero por W (ELU) e I (ELS) y ficha del perfil */
(function () {
  var P = window.PERFILES, f = window.fmt;
  function $(id) { return document.getElementById(id); }
  function num(id) { var x = parseFloat(String($(id).value).replace(',', '.')); return isFinite(x) ? x : NaN; }
  var tabla = $('pr-tabla'), ficha = $('pr-ficha'), serieSel = $('pr-serie'), buscar = $('pr-buscar');
  var minW = $('pr-minw'), minI = $('pr-mini'), eje = $('pr-eje'), resumen = $('pr-res');
  var elegido = null;

  function W(p) { return eje.value === 'Wply' ? p.Wply : p.Wy; }
  function cumple(p) {
    var w = num('pr-minw'), i = num('pr-mini');
    return !((w > 0 && W(p) < w) || (i > 0 && p.Iy < i));
  }
  function filtrar() {
    var s = serieSel.value, q = buscar.value.trim().toUpperCase().replace(/\s+/g, '');
    return P.filter(function (p) {
      if (s !== 'TODAS' && p.serie !== s) return false;
      if (q && p.nombre.replace(/\s+/g, '').indexOf(q) < 0) return false;
      return cumple(p);
    });
  }
  function pintaTabla() {
    var filas = filtrar(), ligero = null, hayReq = num('pr-minw') > 0 || num('pr-mini') > 0;
    if (hayReq) filas.forEach(function (p) { if (!ligero || p.P < ligero.P) ligero = p; });
    if (!hayReq) resumen.innerHTML = '';
    else if (ligero) resumen.innerHTML = 'Perfil más ligero que cumple' + (serieSel.value !== 'TODAS' ? ' en la serie ' + serieSel.value : '') + ': <strong>' + ligero.nombre + '</strong> (' + f(ligero.P, 1) + ' kg/m · ' +
      (eje.value === 'Wply' ? 'W<sub>pl,y</sub>' : 'W<sub>el,y</sub>') + ' = ' + f(W(ligero), 0) + ' cm³ · I<sub>y</sub> = ' + f(ligero.Iy, 0) + ' cm⁴). <a href="#" id="pr-ver">Ver su ficha</a><br><span class="nota">Es el perfil más ligero que cumple los criterios de flexión y flecha introducidos, no necesariamente el óptimo para el conjunto de la estructura. No comprueba pandeo lateral, pandeo, interacción con axil y cortante, torsión, uniones ni las condiciones reales de apoyo.</span>';
    else resumen.innerHTML = '<strong>Ningún perfil de la serie cumple.</strong> Prueba con otra serie o con TODAS.';
    var ver = $('pr-ver'); if (ver) ver.addEventListener('click', function (e) { e.preventDefault(); pintaFicha(ligero); ficha.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    var h = '<table class="tabla-datos"><thead><tr><th>Perfil</th><th>h</th><th>b</th><th>tw</th><th>tf</th><th>r</th>' +
      '<th>A<br><small>cm²</small></th><th>Peso<br><small>kg/m</small></th><th>I<sub>y</sub><br><small>cm⁴</small></th>' +
      '<th>W<sub>el,y</sub><br><small>cm³</small></th><th>W<sub>pl,y</sub><br><small>cm³</small></th><th>i<sub>y</sub><br><small>cm</small></th>' +
      '<th>I<sub>z</sub><br><small>cm⁴</small></th><th>W<sub>el,z</sub><br><small>cm³</small></th><th>W<sub>pl,z</sub><br><small>cm³</small></th><th>i<sub>z</sub><br><small>cm</small></th></tr></thead><tbody>';
    filas.forEach(function (p) {
      var cls = elegido === p ? ' class="sel"' : '';
      h += '<tr' + cls + ' data-n="' + p.nombre + '" tabindex="0"><th scope="row">' + p.nombre + (p === ligero ? ' <span class="chip c">más ligero</span>' : '') + '</th><td>' + f(p.h, 0) + '</td><td>' + f(p.b, 0) + '</td><td>' + f(p.tw, 1) +
        '</td><td>' + f(p.tf, 1) + '</td><td>' + f(p.r, 0) + '</td><td>' + f(p.A, 1) + '</td><td>' + f(p.P, 1) + '</td><td>' + f(p.Iy, 0) +
        '</td><td>' + f(p.Wy, 1) + '</td><td>' + f(p.Wply, 1) + '</td><td>' + f(p.iy, 2) + '</td><td>' + f(p.Iz, 1) + '</td><td>' + f(p.Wz, 1) +
        '</td><td>' + f(p.Wplz, 1) + '</td><td>' + f(p.iz, 2) + '</td></tr>';
    });
    h += '</tbody></table>';
    tabla.innerHTML = filas.length ? h : '<p class="nota" style="padding:12px">Ningún perfil cumple el filtro.</p>';
  }
  function pintaFicha(p) {
    elegido = p;
    var w = num('pr-minw'), i = num('pr-mini'), est = '';
    if (w > 0 || i > 0) est = '<p class="nota">' + (w > 0 ? 'W: ' + f(W(p), 0) + ' / ' + f(w, 0) + ' cm³ ' + (W(p) >= w ? '✔' : '✘') + '  ' : '') +
      (i > 0 ? '· I<sub>y</sub>: ' + f(p.Iy, 0) + ' / ' + f(i, 0) + ' cm⁴ ' + (p.Iy >= i ? '✔' : '✘') : '') + '</p>';
    ficha.innerHTML = '<div class="pr-ficha-in"><div>' + window.perfilSVG(p, 190) + '</div><div><h3>' + p.nombre + '</h3>' +
      '<p class="nota">h = ' + f(p.h, 0) + ' mm · b = ' + f(p.b, 0) + ' mm · t<sub>w</sub> = ' + f(p.tw, 1) + ' mm · t<sub>f</sub> = ' + f(p.tf, 1) + ' mm · r = ' + f(p.r, 0) + ' mm</p>' + est +
      '<dl class="pr-dl"><div><dt>Área</dt><dd>' + f(p.A, 2) + ' cm²</dd></div><div><dt>Peso</dt><dd>' + f(p.P, 1) + ' kg/m</dd></div>' +
      '<div><dt>I<sub>y</sub></dt><dd>' + f(p.Iy, 0) + ' cm⁴</dd></div><div><dt>W<sub>el,y</sub> / W<sub>pl,y</sub></dt><dd>' + f(p.Wy, 1) + ' / ' + f(p.Wply, 1) + ' cm³</dd></div>' +
      '<div><dt>I<sub>z</sub></dt><dd>' + f(p.Iz, 1) + ' cm⁴</dd></div><div><dt>W<sub>el,z</sub> / W<sub>pl,z</sub></dt><dd>' + f(p.Wz, 1) + ' / ' + f(p.Wplz, 1) + ' cm³</dd></div>' +
      '<div><dt>i<sub>y</sub> / i<sub>z</sub></dt><dd>' + f(p.iy, 2) + ' / ' + f(p.iz, 2) + ' cm</dd></div>' +
      '<div><dt>M<sub>pl,y,Rd</sub> S275</dt><dd>' + f(p.Wply * 275 / 1.05 / 1000, 1) + ' kN·m</dd></div></dl>' +
      '<p><a class="btn claro" href="herramienta-vigas.html?perfil=' + encodeURIComponent(p.nombre) + '">Usar en el formulario de vigas</a></p></div></div>';
    pintaTabla();
  }
  // ayuda: W e I necesarios a partir de la viga
  var K = { ba: 5 / 384, ae: 1 / 185, ee: 1 / 384, vol: 1 / 8 };
  function ayuda() {
    var M = num('pr-med'), fy = num('pr-acero'), q = num('pr-qs'), L = num('pr-L'), lim = num('pr-lim'), t = $('pr-tipo').value, txt = [];
    if (M > 0) { var Wn = M * 1000 * 1.05 / fy; minW.value = Wn.toFixed(1); txt.push('W<sub>nec</sub> = ' + f(M, 1) + '·10³ · 1,05 / ' + fy + ' = <strong>' + f(Wn, 1) + ' cm³</strong>'); }
    if (q > 0 && L > 0) {
      var Lref = t === 'vol' ? 2 * L : L, dl = Lref * 1000 / lim; // mm
      var In = K[t] * q * Math.pow(L * 1000, 4) / (210000 * dl) / 1e4;
      minI.value = In.toFixed(0);
      txt.push('I<sub>nec</sub> = k·q·L⁴/(E·δ<sub>lím</sub>) con δ<sub>lím</sub> = ' + f(dl, 1) + ' mm → <strong>' + f(In, 0) + ' cm⁴</strong>');
    }
    $('pr-ayuda-res').innerHTML = txt.length ? txt.join('<br>') : 'Rellena el momento, la carga de servicio y la luz: el W y la I necesarios se escriben solos en los campos de arriba.';
    if (elegido) pintaFicha(elegido); else pintaTabla();
  }
  ['pr-med', 'pr-acero', 'pr-qs', 'pr-L', 'pr-lim', 'pr-tipo'].forEach(function (id) { $(id).addEventListener('input', ayuda); $(id).addEventListener('change', ayuda); });
  [serieSel, buscar, minW, minI, eje].forEach(function (el) {
    el.addEventListener('input', function () { pintaFicha(elegido); });
    el.addEventListener('change', function () { pintaFicha(elegido); });
  });
  tabla.addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-n]'); if (!tr) return;
    pintaFicha(P.filter(function (p) { return p.nombre === tr.dataset.n; })[0]);
    ficha.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  tabla.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset.n) e.target.click(); });
  pintaFicha(P.filter(function (p) { return p.nombre === 'IPE 300'; })[0]);
})();
