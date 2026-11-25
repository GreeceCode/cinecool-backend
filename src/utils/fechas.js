// Utilidades de fecha. Trabajan con cadenas "ingenuas" (sin zona horaria)
// para que coincidan con las columnas DATETIME de MySQL y evitar desfases.

const FECHA_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const FECHA_HORA_REGEX = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;

const esFechaReal = (anio, mes, dia) => {
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
};

// 'YYYY-MM-DD' válido (rechaza 2026-02-31) -> la misma cadena, o null.
const normalizarFecha = (valor) => {
  const m = FECHA_REGEX.exec(String(valor ?? '').trim());
  if (!m) return null;
  return esFechaReal(+m[1], +m[2], +m[3]) ? m[0] : null;
};

// 'YYYY-MM-DDTHH:mm' o 'YYYY-MM-DD HH:mm[:ss]' -> 'YYYY-MM-DD HH:mm:ss', o null.
const normalizarFechaHora = (valor) => {
  const m = FECHA_HORA_REGEX.exec(String(valor ?? '').trim());
  if (!m) return null;
  const [, anio, mes, dia, hh, mm, ss = '00'] = m;
  if (!esFechaReal(+anio, +mes, +dia) || +hh > 23 || +mm > 59 || +ss > 59) return null;
  return `${anio}-${mes}-${dia} ${hh}:${mm}:${ss}`;
};

module.exports = { normalizarFecha, normalizarFechaHora };
