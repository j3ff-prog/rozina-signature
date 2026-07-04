/* ═══════════════════════════════════════════
   ROZINA SIGNATURE LIVING — API Client
   All data lives in db.json via the Express server
   ═══════════════════════════════════════════ */

const RozinaAPI = (() => {
  const BASE = '/api';

  async function request(method, path, body, isFormData = false) {
    const opts = { method, headers: {} };
    if (body) {
      if (isFormData) {
        opts.body = body; // FormData — no Content-Type header
      } else {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
      }
    }
    const res = await fetch(BASE + path, opts);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Request failed');
    }
    return res.json();
  }

  /* ── Products ── */
  const getProducts  = (category) => request('GET', '/products' + (category && category !== 'all' ? `?category=${category}` : ''));
  const getProduct   = (id)       => request('GET', `/products/${id}`);
  const addProduct   = (fd)       => request('POST', '/products', fd, true);
  const updateProduct= (id, fd)   => request('PUT', `/products/${id}`, fd, true);
  const deleteProduct= (id)       => request('DELETE', `/products/${id}`);

  /* ── Orders ── */
  const createOrder  = (data)     => request('POST', '/orders', data);
  const getOrders    = ()         => request('GET', '/orders');
  const updateOrderStatus = (id, status) => request('PUT', `/orders/${id}/status`, { status });

  /* ── Formatting ── */
  function formatPrice(num) {
    return 'KSh ' + Number(num).toLocaleString('en-KE');
  }

  function placeholderSVG() {
    return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23ece9e3'/%3E%3Cpath d='M170 130h60v40h-60z' fill='%23c8c2ba' opacity='.5'/%3E%3Ccircle cx='200' cy='118' r='14' fill='%23c8c2ba' opacity='.5'/%3E%3C/svg%3E`;
  }

  return { getProducts, getProduct, addProduct, updateProduct, deleteProduct, createOrder, getOrders, updateOrderStatus, formatPrice, placeholderSVG };
})();
