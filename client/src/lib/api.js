const API_BASE = import.meta.env.VITE_API_BASE || '';

async function request(path, options = {}) {
  const token = localStorage.getItem('souqna_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('تعذّر الاتصال بالخادم. تأكد من الاتصال بالإنترنت ثم حاول مرة أخرى.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    const message = data?.error?.message || 'عذراً، حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.';
    const err = new Error(message);
    err.status = res.status;
    err.code = data?.error?.code;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
};

export function formatPrice(value) {
  const n = Number(value || 0);
  return `${n.toLocaleString('ar-EG')} ج.م`;
}
