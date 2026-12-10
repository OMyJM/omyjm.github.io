/* Formulario de contacto.
   - Si el formulario tiene data-endpoint (servicio de formularios), envía los datos allí y muestra la confirmación.
   - Si no, prepara un correo con los datos en el programa de correo del visitante, y ofrece copiar el texto
     por si su equipo no tiene programa de correo configurado. */
(function () {
  var form = document.getElementById('form-contacto');
  if (!form) return;
  var email = form.dataset.email, endpoint = form.dataset.endpoint, res = document.getElementById('form-res');
  function v(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function texto() {
    return 'Nombre y empresa: ' + v('n') + '\nContacto: ' + v('c') + '\nTipo de proyecto: ' + v('t') +
      '\n\nQué necesito:\n' + v('q') + '\n\nDónde y cuándo: ' + (v('d') || '-') + '\n';
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function copiable(msg) {
    res.innerHTML = '<div class="form-ok">' + msg + '<textarea readonly id="form-texto">' + esc(texto()) + '</textarea>' +
      '<button type="button" class="btn claro peq" id="form-copiar">Copiar el mensaje</button> ' +
      '<a class="btn claro peq" href="mailto:' + email + '">Escribir a ' + email + '</a></div>';
    document.getElementById('form-copiar').addEventListener('click', function () {
      var t = document.getElementById('form-texto'), b = this;
      function hecho() { b.textContent = 'Copiado'; }
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(hecho, function () { t.select(); document.execCommand('copy'); hecho(); });
      else { t.select(); document.execCommand('copy'); hecho(); }
    });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (endpoint) {
      var boton = form.querySelector('button[type=submit]');
      var textoBoton = boton.textContent; boton.disabled = true; boton.textContent = 'Enviando…';
      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); })
        .then(function () {
          form.reset();
          res.innerHTML = '<div class="form-ok"><strong>Consulta enviada.</strong> Gracias: te responderemos en breve. Si quieres enviarnos planos o fotos, escríbenos a <a href="mailto:' + email + '">' + email + '</a>.</div>';
        })
        .catch(function () { copiable('<strong>No se ha podido enviar el formulario.</strong> Copia el mensaje y envíalo a ' + email + ':'); })
        .then(function () { boton.disabled = false; boton.textContent = textoBoton; });
      return;
    }
    var asunto = 'Consulta desde la web: ' + v('t');
    location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(texto());
    copiable('<strong>Se ha abierto tu programa de correo con el mensaje preparado.</strong> Revísalo, adjunta los planos o fotos que tengas y envíalo. Si no se ha abierto ninguna ventana, copia el mensaje y envíalo desde tu correo a ' + email + ':');
  });
})();
