/* Menú móvil */
(function () {
  var b = document.querySelector('.menu-btn'), n = document.getElementById('nav');
  if (!b || !n) return;
  b.addEventListener('click', function () {
    var abierto = b.getAttribute('aria-expanded') === 'true';
    b.setAttribute('aria-expanded', String(!abierto));
    n.classList.toggle('abierto', !abierto);
  });
})();
