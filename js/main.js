/* ═══════════════════════════════════════════
   ROZINA SIGNATURE LIVING — Storefront JS
   ═══════════════════════════════════════════ */

(() => {
  'use strict';

  /* ── State ── */
  let allProducts = [];
  let filteredProducts = [];
  let activeCategory = 'all';
  let activeSort = 'newest';
  let cart = loadCart();
  let searchTimeout;
  let toastTimer;

  /* ── DOM refs ── */
  const productGrid   = document.getElementById('product-grid');
  const emptyState    = document.getElementById('empty-state');
  const categoryBtns  = document.querySelectorAll('.cat-pill');
  const sortSelect    = document.getElementById('sort-select');
  const searchInput   = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const cartBtn       = document.getElementById('cart-btn');
  const cartCount     = document.getElementById('cart-count');
  const cartOverlay   = document.getElementById('cart-overlay');
  const cartDrawer    = document.getElementById('cart-drawer');
  const cartClose     = document.getElementById('cart-close');
  const cartItems     = document.getElementById('cart-items');
  const cartFooter    = document.getElementById('cart-footer');
  const cartTotalEl   = document.getElementById('cart-total-price');
  const checkoutBtn   = document.getElementById('checkout-btn');
  const modalOverlay  = document.getElementById('modal-overlay');
  const modalClose    = document.getElementById('modal-close');
  const modalInner    = document.getElementById('modal-inner');
  const toast         = document.getElementById('toast');
  const hamburger     = document.getElementById('hamburger');
  const mainNav       = document.getElementById('main-nav');
  const contactForm   = document.getElementById('contact-form');
  const formSuccess   = document.getElementById('form-success');
  const checkoutModal = document.getElementById('checkout-modal');
  const checkoutOverlay = document.getElementById('checkout-overlay');

  /* ══════════════ INIT ══════════════ */
  async function init() {
    await loadProducts();
    renderCart();
    bindEvents();
  }

  /* ══════════════ PRODUCTS ══════════════ */
  async function loadProducts() {
    try {
      productGrid.innerHTML = '<p class="loading-state">Loading products…</p>';
      allProducts = await RozinaAPI.getProducts();
      applyFilters();
    } catch (err) {
      productGrid.innerHTML = '<p class="empty-state">Could not load products. Make sure the server is running.</p>';
    }
  }

  function applyFilters() {
    let list = [...allProducts];
    if (activeCategory !== 'all') {
      list = list.filter(p => p.category === activeCategory);
    }
    /* client-side sort */
    switch (activeSort) {
      case 'price-asc':  list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      default:           list.sort((a, b) => b.createdAt - a.createdAt); break;
    }
    filteredProducts = list;
    renderGrid();
  }

  function renderGrid() {
    if (!filteredProducts.length) {
      productGrid.innerHTML = '';
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';
    productGrid.innerHTML = filteredProducts.map(p => productCardHTML(p)).join('');
    productGrid.querySelectorAll('.product-card').forEach(card => {
      const id = card.dataset.id;
      card.querySelector('.card-view-btn').addEventListener('click', e => { e.stopPropagation(); openModal(id); });
      card.querySelector('.card-cart-btn').addEventListener('click', e => { e.stopPropagation(); addToCart(id); });
      card.addEventListener('click', () => openModal(id));
    });
  }

  function productCardHTML(p) {
    const imgSrc = p.image || RozinaAPI.placeholderSVG();
    const badges = [];
    if (p.stock === 0) badges.push('<span class="badge badge-out">Out of Stock</span>');
    else if (p.isNew) badges.push('<span class="badge badge-new">New</span>');
    if (p.oldPrice) badges.push('<span class="badge badge-sale">Sale</span>');

    return `
      <div class="product-card" data-id="${p.id}">
        <div class="product-card-img">
          <img src="${imgSrc}" alt="${esc(p.name)}" loading="lazy"
               onerror="this.src='${RozinaAPI.placeholderSVG()}'" />
          ${badges.length ? `<div class="product-badges">${badges.join('')}</div>` : ''}
        </div>
        <div class="product-card-body">
          <p class="product-cat">${esc(p.category)}</p>
          <p class="product-name">${esc(p.name)}</p>
          <div class="product-pricing">
            <span class="product-price">${RozinaAPI.formatPrice(p.price)}</span>
            ${p.oldPrice ? `<span class="product-old-price">${RozinaAPI.formatPrice(p.oldPrice)}</span>` : ''}
          </div>
          <div class="product-card-actions">
            <button class="btn btn-outline card-view-btn" ${p.stock === 0 ? 'disabled' : ''}>View</button>
            <button class="btn btn-primary card-cart-btn" ${p.stock === 0 ? 'disabled' : ''}>Add to Cart</button>
          </div>
        </div>
      </div>`;
  }

  /* ══════════════ MODAL ══════════════ */
  async function openModal(id) {
    try {
      const p = allProducts.find(x => x.id === id) || await RozinaAPI.getProduct(id);
      const imgSrc = p.image || RozinaAPI.placeholderSVG();
      const stockLabel = p.stock === 0
        ? '<span class="modal-stock out">Out of stock</span>'
        : `<span class="modal-stock in">In stock (${p.stock} available)</span>`;

      modalInner.innerHTML = `
        <div class="modal-img">
          <img src="${imgSrc}" alt="${esc(p.name)}"
               onerror="this.src='${RozinaAPI.placeholderSVG()}'" />
        </div>
        <div class="modal-details">
          <p class="modal-cat">${esc(p.category)}</p>
          <h2 class="modal-name">${esc(p.name)}</h2>
          <div class="modal-pricing">
            <span class="modal-price">${RozinaAPI.formatPrice(p.price)}</span>
            ${p.oldPrice ? `<span class="modal-old">${RozinaAPI.formatPrice(p.oldPrice)}</span>` : ''}
          </div>
          <p class="modal-desc">${esc(p.description)}</p>
          ${stockLabel}
          <div class="modal-actions">
            <button class="btn btn-primary" id="modal-cart-btn" ${p.stock === 0 ? 'disabled' : ''}>Add to Cart</button>
            <button class="btn btn-ghost" id="modal-close-btn">Close</button>
          </div>
        </div>`;

      modalOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';

      document.getElementById('modal-cart-btn').addEventListener('click', () => { addToCart(id); closeModal(); });
      document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    } catch (err) {
      showToast('Could not load product details');
    }
  }

  function closeModal() {
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  /* ══════════════ CART ══════════════ */
  function loadCart() {
    try { return JSON.parse(localStorage.getItem('rozina_cart')) || []; }
    catch { return []; }
  }

  function saveCart() {
    localStorage.setItem('rozina_cart', JSON.stringify(cart));
  }

  function findProduct(id) {
    return allProducts.find(p => p.id === id) || null;
  }

  function addToCart(id) {
    const p = findProduct(id);
    if (!p || p.stock === 0) return;
    const existing = cart.find(i => i.id === id);
    if (existing) {
      if (existing.qty < p.stock) existing.qty++;
      else { showToast('Maximum available stock in cart'); return; }
    } else {
      cart.push({ id, qty: 1 });
    }
    saveCart();
    renderCart();
    showToast(`${p.name} added to cart`);
  }

  function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    renderCart();
  }

  function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    const p = findProduct(id);
    const newQty = item.qty + delta;
    if (newQty < 1) { removeFromCart(id); return; }
    if (p && newQty > p.stock) { showToast('Maximum available stock reached'); return; }
    item.qty = newQty;
    saveCart();
    renderCart();
  }

  function cartTotal() {
    return cart.reduce((sum, item) => {
      const p = findProduct(item.id);
      return p ? sum + p.price * item.qty : sum;
    }, 0);
  }

  function renderCart() {
    const totalItems = cart.reduce((s, i) => s + i.qty, 0);
    cartCount.textContent = totalItems;
    cartCount.style.display = totalItems ? 'flex' : 'none';

    if (!cart.length) {
      cartItems.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
      cartFooter.style.display = 'none';
      return;
    }

    cartItems.innerHTML = cart.map(item => {
      const p = findProduct(item.id);
      if (!p) return '';
      const imgSrc = p.image || RozinaAPI.placeholderSVG();
      return `
        <div class="cart-item" data-id="${p.id}">
          <div class="cart-item-img">
            <img src="${imgSrc}" alt="${esc(p.name)}"
                 onerror="this.src='${RozinaAPI.placeholderSVG()}'" />
          </div>
          <div class="cart-item-info">
            <p class="cart-item-name">${esc(p.name)}</p>
            <p class="cart-item-price">${RozinaAPI.formatPrice(p.price)}</p>
            <div class="cart-item-qty">
              <button class="qty-btn" data-action="dec" data-id="${p.id}">−</button>
              <span class="qty-num">${item.qty}</span>
              <button class="qty-btn" data-action="inc" data-id="${p.id}">+</button>
            </div>
          </div>
          <button class="cart-item-remove" data-id="${p.id}">&times;</button>
        </div>`;
    }).join('');

    cartFooter.style.display = 'flex';
    cartTotalEl.textContent = RozinaAPI.formatPrice(cartTotal());

    cartItems.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', () => changeQty(btn.dataset.id, btn.dataset.action === 'inc' ? 1 : -1));
    });
    cartItems.querySelectorAll('.cart-item-remove').forEach(btn => {
      btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
    });
  }

  function openCart() {
    cartDrawer.classList.add('open');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    cartDrawer.classList.remove('open');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  /* ══════════════ CHECKOUT ══════════════ */
  function openCheckout() {
    if (!cart.length) { showToast('Your cart is empty'); return; }
    closeCart();

    /* Build order summary inside modal */
    const lines = cart.map(item => {
      const p = findProduct(item.id);
      if (!p) return '';
      return `<div class="co-item">
        <span class="co-item-name">${esc(p.name)} × ${item.qty}</span>
        <span class="co-item-price">${RozinaAPI.formatPrice(p.price * item.qty)}</span>
      </div>`;
    }).join('');

    document.getElementById('co-summary').innerHTML = lines;
    document.getElementById('co-total').textContent = RozinaAPI.formatPrice(cartTotal());
    document.getElementById('checkout-error').textContent = '';
    document.getElementById('co-name').value = '';
    document.getElementById('co-phone').value = '';
    document.getElementById('co-address').value = '';
    document.getElementById('co-note').value = '';

    checkoutOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCheckout() {
    checkoutOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  async function submitOrder(e) {
    e.preventDefault();
    const errEl = document.getElementById('checkout-error');
    errEl.textContent = '';

    const name    = document.getElementById('co-name').value.trim();
    const phone   = document.getElementById('co-phone').value.trim();
    const address = document.getElementById('co-address').value.trim();
    const note    = document.getElementById('co-note').value.trim();

    if (!name || !phone || !address) {
      errEl.textContent = 'Please fill in your name, phone and delivery address.';
      return;
    }

    const submitEl = document.getElementById('co-submit');
    submitEl.disabled = true;
    submitEl.textContent = 'Placing order…';

    const orderItems = cart.map(item => {
      const p = findProduct(item.id);
      return { productId: item.id, name: p ? p.name : item.id, qty: item.qty, price: p ? p.price : 0 };
    });

    try {
      const order = await RozinaAPI.createOrder({
        customer: { name, phone, address },
        items: orderItems,
        total: cartTotal(),
        note,
      });

      /* clear cart */
      cart = [];
      saveCart();
      renderCart();
      closeCheckout();

      /* reload products to get updated stock */
      allProducts = await RozinaAPI.getProducts();
      applyFilters();

      /* show confirmation + WhatsApp option */
      showOrderConfirmation(order, name, phone);

    } catch (err) {
      errEl.textContent = 'Failed to place order. Please try again or call us directly.';
      submitEl.disabled = false;
      submitEl.textContent = 'Place Order';
    }
  }

  function showOrderConfirmation(order, name, phone) {
    const WHATSAPP_NUMBER = '254108907912'; // ← update to client's real WhatsApp number
    const itemsText = order.items.map(i => `• ${i.name} x${i.qty} — ${RozinaAPI.formatPrice(i.price * i.qty)}`).join('\n');
    const waMessage = encodeURIComponent(
      `Hello Rozina Signature Living,\n\nI'd like to confirm my order:\n\nOrder ID: ${order.id}\nName: ${name}\n\nItems:\n${itemsText}\n\nTotal: ${RozinaAPI.formatPrice(order.total)}\n\nPlease confirm and advise on delivery.`
    );

    const confOverlay = document.getElementById('confirm-overlay');
    document.getElementById('conf-order-id').textContent = order.id;
    document.getElementById('conf-name').textContent = name;
    document.getElementById('conf-total').textContent = RozinaAPI.formatPrice(order.total);
    document.getElementById('conf-whatsapp').href = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMessage}`;

    confOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  /* ══════════════ SEARCH ══════════════ */
  function handleSearch(query) {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      const q = query.trim().toLowerCase();
      if (!q) { searchResults.classList.remove('active'); return; }
      const results = allProducts.filter(p =>
        p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      ).slice(0, 6);

      if (!results.length) {
        searchResults.innerHTML = '<p class="search-no-result">No products found.</p>';
      } else {
        searchResults.innerHTML = results.map(p => {
          const imgSrc = p.image || RozinaAPI.placeholderSVG();
          return `<div class="search-result-item" data-id="${p.id}">
            <img src="${imgSrc}" alt="${esc(p.name)}" onerror="this.src='${RozinaAPI.placeholderSVG()}'" />
            <div class="search-result-info">
              <p class="search-result-name">${esc(p.name)}</p>
              <p class="search-result-price">${RozinaAPI.formatPrice(p.price)}</p>
            </div>
          </div>`;
        }).join('');
        searchResults.querySelectorAll('.search-result-item').forEach(item => {
          item.addEventListener('click', () => {
            openModal(item.dataset.id);
            searchResults.classList.remove('active');
            searchInput.value = '';
          });
        });
      }
      searchResults.classList.add('active');
    }, 250);
  }

  /* ══════════════ TOAST ══════════════ */
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }

  /* ══════════════ EVENTS ══════════════ */
  function bindEvents() {
    categoryBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        categoryBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeCategory = btn.dataset.cat;
        applyFilters();
      });
    });

    sortSelect.addEventListener('change', () => { activeSort = sortSelect.value; applyFilters(); });

    searchInput.addEventListener('input', e => handleSearch(e.target.value));
    document.addEventListener('click', e => {
      if (!e.target.closest('.search-wrap')) searchResults.classList.remove('active');
    });

    cartBtn.addEventListener('click', openCart);
    cartClose.addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);
    checkoutBtn.addEventListener('click', openCheckout);

    modalClose.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

    hamburger.addEventListener('click', () => mainNav.classList.toggle('open'));

    if (contactForm) {
      contactForm.addEventListener('submit', e => {
        e.preventDefault();
        formSuccess.style.display = 'block';
        contactForm.reset();
        setTimeout(() => formSuccess.style.display = 'none', 4000);
      });
    }

    /* checkout modal */
    document.getElementById('checkout-form').addEventListener('submit', submitOrder);
    document.getElementById('co-cancel').addEventListener('click', closeCheckout);
    checkoutOverlay.addEventListener('click', e => { if (e.target === checkoutOverlay) closeCheckout(); });

    /* confirmation modal */
    document.getElementById('confirm-overlay').addEventListener('click', e => {
      if (e.target.id === 'confirm-overlay') e.target.classList.remove('active');
    });
    document.getElementById('conf-close').addEventListener('click', () => {
      document.getElementById('confirm-overlay').classList.remove('active');
    });
  }

  function esc(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
