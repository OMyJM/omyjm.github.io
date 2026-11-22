/* OM&JM Estructuras · Datos geométricos de perfiles laminados (series europeas IPE, HEA, HEB)
   Dimensiones nominales en mm: h, b, tw, tf, r. Las propiedades se calculan a partir de la geometría
   (incluidos los acuerdos de radio r), y coinciden con los catálogos de fabricante. */
(function () {
  var D = {
    IPE: [[80,46,3.8,5.2,5],[100,55,4.1,5.7,7],[120,64,4.4,6.3,7],[140,73,4.7,6.9,7],[160,82,5,7.4,9],[180,91,5.3,8,9],
          [200,100,5.6,8.5,12],[220,110,5.9,9.2,12],[240,120,6.2,9.8,15],[270,135,6.6,10.2,15],[300,150,7.1,10.7,15],
          [330,160,7.5,11.5,18],[360,170,8,12.7,18],[400,180,8.6,13.5,21],[450,190,9.4,14.6,21],[500,200,10.2,16,21],
          [550,210,11.1,17.2,24],[600,220,12,19,24]],
    HEA: [[96,100,5,8,12],[114,120,5,8,12],[133,140,5.5,8.5,12],[152,160,6,9,15],[171,180,6,9.5,15],[190,200,6.5,10,18],
          [210,220,7,11,18],[230,240,7.5,12,21],[250,260,7.5,12.5,24],[270,280,8,13,24],[290,300,8.5,14,27],
          [310,300,9,15.5,27],[330,300,9.5,16.5,27],[350,300,10,17.5,27],[390,300,11,19,27],[440,300,11.5,21,27],
          [490,300,12,23,27],[540,300,12.5,24,27],[590,300,13,25,27]],
    HEB: [[100,100,6,10,12],[120,120,6.5,11,12],[140,140,7,12,12],[160,160,8,13,15],[180,180,8.5,14,15],[200,200,9,15,18],
          [220,220,9.5,16,18],[240,240,10,17,21],[260,260,10,17.5,24],[280,280,10.5,18,24],[300,300,11,19,27],
          [320,300,11.5,20.5,27],[340,300,12,21.5,27],[360,300,12.5,22.5,27],[400,300,13.5,24,27],[450,300,14,26,27],
          [500,300,14.5,28,27],[550,300,15,29,27],[600,300,15.5,30,27]]
  };
  // Tamaño nominal de HEA/HEB = el de la serie (HEA 200 tiene h = 190 mm)
  var NOM = { HEA: [100,120,140,160,180,200,220,240,260,280,300,320,340,360,400,450,500,550,600] };
  NOM.HEB = NOM.HEA;

  function props(h, b, tw, tf, r) {
    var PI = Math.PI, hw = h - 2 * tf, ac = PI * r * r / 4, k = (1 - PI / 4) * r * r;
    var A = 2 * b * tf + hw * tw + 4 * k;
    var Iq0 = (PI / 16 - 4 / (9 * PI)) * Math.pow(r, 4);
    var ysq = h / 2 - tf - r / 2, yq = h / 2 - tf - r + 4 * r / (3 * PI);
    var Iy = 2 * (b * Math.pow(tf, 3) / 12 + b * tf * Math.pow(h / 2 - tf / 2, 2)) + tw * Math.pow(hw, 3) / 12
           + 4 * ((Math.pow(r, 4) / 12 + r * r * ysq * ysq) - (Iq0 + ac * yq * yq));
    var Wply = 2 * (b * tf * (h / 2 - tf / 2) + tw * Math.pow(hw / 2, 2) / 2 + 2 * (r * r * ysq - ac * yq));
    var xsq = tw / 2 + r / 2, xq = tw / 2 + r - 4 * r / (3 * PI);
    var Iz = 2 * tf * Math.pow(b, 3) / 12 + hw * Math.pow(tw, 3) / 12
           + 4 * ((Math.pow(r, 4) / 12 + r * r * xsq * xsq) - (Iq0 + ac * xq * xq));
    var Wplz = 2 * (2 * tf * (b / 2) * (b / 4) + hw * (tw / 2) * (tw / 4) + 2 * (r * r * xsq - ac * xq));
    return {
      A: A / 100, P: A * 7850 / 1e6, Iy: Iy / 1e4, Wy: Iy / (h / 2) / 1e3, Wply: Wply / 1e3, iy: Math.sqrt(Iy / A) / 10,
      Iz: Iz / 1e4, Wz: Iz / (b / 2) / 1e3, Wplz: Wplz / 1e3, iz: Math.sqrt(Iz / A) / 10
    };
  }

  var lista = [];
  Object.keys(D).forEach(function (serie) {
    D[serie].forEach(function (g, i) {
      var nom = serie === 'IPE' ? g[0] : NOM[serie][i];
      var p = props(g[0], g[1], g[2], g[3], g[4]);
      p.nombre = serie + ' ' + nom; p.serie = serie; p.h = g[0]; p.b = g[1]; p.tw = g[2]; p.tf = g[3]; p.r = g[4];
      lista.push(p);
    });
  });
  window.PERFILES = lista;
  window.perfilSVG = function (p, ancho) {
    // Dibujo a escala de la sección (sin acuerdos), centrado en un lienzo cuadrado
    var L = 200, m = 18, s = (L - 2 * m) / Math.max(p.h, p.b), H = p.h * s, B = p.b * s, tw = Math.max(p.tw * s, 1.5), tf = Math.max(p.tf * s, 1.5);
    var x0 = (L - B) / 2, y0 = (L - H) / 2, cx = L / 2;
    var d = 'M' + x0 + ',' + y0 + 'h' + B + 'v' + tf + 'h' + (-(B - tw) / 2) + 'v' + (H - 2 * tf) + 'h' + ((B - tw) / 2) + 'v' + tf +
            'h' + (-B) + 'v' + (-tf) + 'h' + ((B - tw) / 2) + 'v' + (-(H - 2 * tf)) + 'h' + (-(B - tw) / 2) + 'z';
    return '<svg viewBox="0 0 ' + L + ' ' + L + '" width="' + (ancho || 200) + '" role="img" aria-label="Sección ' + p.nombre + '">' +
      '<line x1="' + cx + '" y1="6" x2="' + cx + '" y2="' + (L - 6) + '" stroke="#A9672F" stroke-dasharray="6 4" stroke-width="1"/>' +
      '<line x1="6" y1="' + L / 2 + '" x2="' + (L - 6) + '" y2="' + L / 2 + '" stroke="#A9672F" stroke-dasharray="6 4" stroke-width="1"/>' +
      '<path d="' + d + '" fill="#1E2D3D"/>' +
      '<text x="' + (L - 10) + '" y="' + (L / 2 - 6) + '" font-size="12" fill="#A9672F" text-anchor="end">y</text>' +
      '<text x="' + (cx + 6) + '" y="16" font-size="12" fill="#A9672F">z</text></svg>';
  };
  window.fmt = function (v, dec) {
    if (!isFinite(v)) return '—';
    return v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };
})();
