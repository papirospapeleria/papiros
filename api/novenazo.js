/*
 * El Novenazo — validación de códigos del raspa y gana.
 *
 * El repositorio es público, así que los códigos NUNCA se guardan aquí.
 * Viven en variables de entorno del proyecto en Vercel:
 *   NOVENAZO_CODIGOS   = todos los códigos válidos, separados por coma
 *   NOVENAZO_GANADORES = los códigos que ganan, separados por coma
 * La fuente es la carpeta local privado/ (ignorada por git y por Vercel).
 *
 * POST /api/novenazo  { "codigo": "NZ-XXXXX" }
 *   200 { valido:true, codigo, gana, casillas:[bool x4] }
 *   404 { valido:false }
 *   503 { error:"no-configurado" }  (faltan las variables de entorno)
 */
var N = 4;

function lista(v) {
  return new Set(String(v || '').toUpperCase().split(/[\s,;]+/).filter(Boolean));
}

function norm(s) {
  var c = String(s || '').toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^NZ[A-Z0-9]{5}$/.test(c)) c = 'NZ-' + c.slice(2);
  return c;
}

function hash(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* Casillas del tarjetón: todas arriba si gana; si no, 1 o 2 Picto tristes en posiciones fijas por código. */
function casillas(code, gana) {
  var r = [];
  for (var i = 0; i < N; i++) r.push(true);
  if (gana) return r;
  var h = hash('papiros-novenazo-2026|' + code);
  var a = (h >>> 8) % N;
  r[a] = false;
  if ((h >>> 12) % 3 === 0) r[(a + 1 + ((h >>> 16) % (N - 1))) % N] = false;
  return r;
}

module.exports = function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'metodo-no-permitido' });
  }
  var validos = lista(process.env.NOVENAZO_CODIGOS);
  if (!validos.size) return res.status(503).json({ error: 'no-configurado' });
  var ganadores = lista(process.env.NOVENAZO_GANADORES);

  var body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  var code = norm(body && body.codigo);

  if (!code || !validos.has(code)) return res.status(404).json({ valido: false });
  var gana = ganadores.has(code);
  return res.status(200).json({ valido: true, codigo: code, gana: gana, casillas: casillas(code, gana) });
};
