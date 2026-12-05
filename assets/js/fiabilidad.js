/* Calculadora de fiabilidad: índice β <-> probabilidad de fallo Pf, y cambio del periodo de referencia.
   β = −Φ⁻¹(Pf)  (CTE DB SE, expresión C.9).
   Φ: función de distribución normal estándar, calculada con la función de error complementaria
   (aproximación de Chebyshev, error relativo < 1,2·10⁻⁷). Φ⁻¹: algoritmo de Acklam con un paso de Newton. */
(function () {
  function erfc(x) {
    var z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  function Phi(x) { return 0.5 * erfc(-x / Math.SQRT2); }
  function PhiInv(p) {
    var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00],
        b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01],
        c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00],
        d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00],
        pl = 0.02425, q, r, x;
    if (p < pl) {
      q = Math.sqrt(-2 * Math.log(p));
      x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    } else if (p <= 1 - pl) {
      q = p - 0.5; r = q * q;
      x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    } else {
      q = Math.sqrt(-2 * Math.log(1 - p));
      x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    var e = Phi(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2);   // refinamiento (Halley)
    return x - u / (1 + x * u / 2);
  }
  function num(s) {   // admite 0,0001 · 1e-4 · 10^-4 · 1·10-4
    s = String(s).trim().replace(/\s/g, '').replace(',', '.').replace(/[·x×]/g, '*');
    var m = s.match(/^(?:([0-9.]+)\*)?10\^?(-?\d+)$/);
    if (m) return (m[1] ? parseFloat(m[1]) : 1) * Math.pow(10, parseInt(m[2], 10));
    return parseFloat(s);
  }
  function fmtP(p) {
    if (!(p > 0)) return '–';
    var e = Math.floor(Math.log10(p)), m = p / Math.pow(10, e);
    return m.toFixed(2).replace('.', ',') + '·10<sup>' + e + '</sup>';
  }
  function fmt(x, n) { return x.toFixed(n).replace('.', ','); }
  function $(id) { return document.getElementById(id); }
  if (!$('fb-beta')) return;
  function porBeta() {
    var b = num($('fb-beta').value);
    $('fb-r1').innerHTML = isFinite(b) ? 'P<sub>f</sub> = Φ(−β) = <strong>' + fmtP(Phi(-b)) + '</strong>' : 'Escribe un valor de β.';
  }
  function porPf() {
    var p = num($('fb-pf').value);
    $('fb-r2').innerHTML = (p > 0 && p < 1) ? 'β = −Φ<sup>−1</sup>(P<sub>f</sub>) = <strong>' + fmt(-PhiInv(p), 3) + '</strong>' : 'Escribe una probabilidad entre 0 y 1 (por ejemplo 1e-4 o 0,0001).';
  }
  function periodo() {
    var b1 = num($('fb-b1').value), n = num($('fb-n').value);
    if (!isFinite(b1) || !(n > 0)) { $('fb-r3').innerHTML = 'Escribe β y el número de años.'; return; }
    var p1 = Phi(-b1), pn = 1 - Math.pow(1 - p1, n);
    $('fb-r3').innerHTML = 'P<sub>f</sub> en 1 año = ' + fmtP(p1) + ' → en ' + fmt(n, 0) + ' años = ' + fmtP(pn) + ' → <strong>β = ' + fmt(-PhiInv(pn), 2) + '</strong>';
  }
  ['fb-beta'].forEach(function (i) { $(i).addEventListener('input', porBeta); });
  ['fb-pf'].forEach(function (i) { $(i).addEventListener('input', porPf); });
  ['fb-b1', 'fb-n'].forEach(function (i) { $(i).addEventListener('input', periodo); });
  porBeta(); porPf(); periodo();
  window.omjmFiabilidad = { Phi: Phi, PhiInv: PhiInv };   // para comprobar los cálculos desde la consola
})();
