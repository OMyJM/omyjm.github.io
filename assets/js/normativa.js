/* Normativa explicada: buscador de píldoras.
   Filtra los elementos con atributo data-k mirando su texto visible y sus palabras de búsqueda.
   No distingue mayúsculas ni tildes, y entiende «psi» como ψ y «gamma» como γ. */
(function () {
  var q = document.getElementById('nx-q');
  if (!q) return;
  var vacio = document.getElementById('nx-vacio');
  var items = [].slice.call(document.querySelectorAll('[data-k]'));
  var grupos = [].slice.call(document.querySelectorAll('[data-grupo]'));
  function norm(s) {
    return s.toLowerCase().replace(/ψ/g, ' psi ').replace(/γ/g, ' gamma ').replace(/β/g, ' beta ')
      .normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  items.forEach(function (e) { e._k = norm(e.textContent + ' ' + e.getAttribute('data-k')); });
  q.addEventListener('input', function () {
    var palabras = norm(q.value).split(/\s+/).filter(Boolean), n = 0;
    items.forEach(function (e) {
      var ok = palabras.every(function (p) { return e._k.indexOf(p) >= 0; });
      e.hidden = !ok;
      if (ok) n++;
    });
    grupos.forEach(function (g) { g.hidden = !g.querySelector('[data-k]:not([hidden])'); });
    if (vacio) vacio.hidden = n > 0;
  });
})();
