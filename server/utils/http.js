export function ok(res, data, extra = {}) {
  return res.json({ ok: true, data, ...extra });
}

export function fail(res, status, message, code = 'ERROR') {
  return res.status(status).json({ ok: false, error: { code, message } });
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
