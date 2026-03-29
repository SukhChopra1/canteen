const socket = io();

document.addEventListener('DOMContentLoaded', () => {
  const appUser = document.body.dataset.userEmail;
  if (appUser) {
    socket.emit('join-user', appUser);
  }
  if (document.body.dataset.isAdmin === 'true') {
    socket.emit('join-admin');
  }

  if (document.getElementById('search-form')) {
    initDashboard();
  }
  if (document.getElementById('cart-items')) {
    initCart();
  }
  if (document.getElementById('orders-list')) {
    initOrders();
  }
  if (document.getElementById('wallet-summary')) {
    initWallet();
  }
  if (document.getElementById('admin-dashboard')) {
    initAdmin();
  }
});

socket.on('new-order', (order) => {
  console.log('New order:', order);
  if (!document.body.dataset.isAdmin || document.body.dataset.isAdmin !== 'true') return;
  toast('New order received', `Order ${order.orderId} placed`);
});

socket.on('order-status-updated', (status) => {
  console.log('Order status update:', status);
  if (document.body.dataset.userEmail === status.userEmail) {
    toast('Order status updated', `${status.orderId} is now ${status.status}`);
  }
});

socket.on('low-balance-alert', (data) => {
  if (document.body.dataset.userEmail === data.email) {
    toast('Low Wallet Balance', `₹${data.balance} <= threshold ₹${data.threshold}`);
  }
});

socket.on('broadcast-message', (msg) => {
  toast('Broadcast', msg.message);
});

function toast(title, message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'px-4 py-2 bg-blue-600 text-white rounded shadow mb-2';
  el.innerHTML = `<strong>${title}</strong><div>${message}</div>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}

async function initDashboard() {
  const categorySelect = document.getElementById('category');
  const dietarySelect = document.getElementById('dietary');
  const productsGrid = document.getElementById('products-grid');
  const frequent = document.getElementById('frequent-orders');
  const cartCount = document.getElementById('cart-count');

  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  cartCount.textContent = cart.reduce((sum, i) => sum + i.quantity, 0);

  async function loadProducts() {
    const category = categorySelect.value;
    const dietary = dietarySelect.value;
    const res = await fetch(`/api/products?category=${encodeURIComponent(category)}&dietary=${encodeURIComponent(dietary)}`);
    const data = await res.json();
    productsGrid.innerHTML = data.products.map((item) => `
      <div class="rounded-lg border p-4 bg-white shadow">
        <h3 class="font-bold text-lg">${item.product_name}</h3>
        <p class="text-sm text-gray-600">${item.category} • ${item.isVeg ? 'Veg' : 'Non-Veg'}</p>
        <p class="mt-2 font-semibold">₹${item.price}</p>
        <div class="mt-3 flex gap-2">
          <button class="btn add-to-cart" data-id="${item._id}" data-name="${item.product_name}" data-price="${item.price}">Add</button>
          <button class="btn btn-secondary" data-action="details" data-id="${item._id}">Details</button>
        </div>
      </div>
    `).join('');
    document.querySelectorAll('.add-to-cart').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.dataset.id;
        const name = button.dataset.name;
        const price = parseFloat(button.dataset.price);
        addToCart({ id, name, price, quantity: 1 });
        cartCount.textContent = JSON.parse(localStorage.getItem('cart') || '[]').reduce((sum, i) => sum + i.quantity, 0);
        toast('Cart', `${name} added to cart`);
      });
    });
  }

  async function loadFrequent() {
    const res = await fetch('/api/orders/frequent');
    const data = await res.json();
    if (data.length === 0) {
      frequent.innerHTML = '<p class="text-gray-500">No frequent order data yet.</p>';
      return;
    }
    frequent.innerHTML = data.map((item) => `<div class="px-2 py-1 bg-gray-100 rounded mb-1"><strong>${item.name}</strong> x${item.count}</div>`).join('');
  }

  document.getElementById('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    loadProducts();
  });

  await loadProducts();
  await loadFrequent();
}

function addToCart(product) {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push(product);
  }
  localStorage.setItem('cart', JSON.stringify(cart));
}

async function initCart() {
  const container = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('checkout-btn');

  function renderCart() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    if (!cart.length) {
      container.innerHTML = '<div class="card">Cart is empty.</div>';
      totalEl.textContent = '₹0';
      return;
    }
    let subtotal = 0;
    container.innerHTML = cart.map((item, idx) => {
      const line = item.price * item.quantity;
      subtotal += line;
      return `<div class="rounded-lg border bg-white p-4 my-2">
        <div class="flex justify-between items-center">
          <h3 class="font-bold">${item.name}</h3>
          <span>₹${line.toFixed(2)}</span>
        </div>
        <div class="mt-2 flex gap-2 items-center">
          <button class="btn btn-secondary" data-action="dec" data-index="${idx}">-</button>
          <span>${item.quantity}</span>
          <button class="btn btn-secondary" data-action="inc" data-index="${idx}">+</button>
          <button class="btn btn-danger" data-action="remove" data-index="${idx}">Remove</button>
        </div>
      </div>`;
    }).join('');
    totalEl.textContent = `₹${subtotal.toFixed(2)}`;

    container.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const action = btn.dataset.action;
        const index = Number(btn.dataset.index);
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        if (!cart[index]) return;
        if (action === 'inc') cart[index].quantity += 1;
        if (action === 'dec') cart[index].quantity = Math.max(1, cart[index].quantity - 1);
        if (action === 'remove') cart.splice(index, 1);
        localStorage.setItem('cart', JSON.stringify(cart));
        renderCart();
      });
    });
  }

  checkoutBtn.addEventListener('click', async () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    if (!cart.length) {
      toast('Checkout', 'Your cart is empty.');
      return;
    }
    const pickupTime = document.getElementById('pickupTime').value || new Date(Date.now() + 30 * 60000).toISOString();
    const totalAmount = cart.reduce((sum, i) => sum + i.quantity * i.price, 0);

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart, pickupTime, totalAmount })
    });

    if (res.ok) {
      localStorage.removeItem('cart');
      window.location.href = '/order-success';
    } else {
      const data = await res.json();
      toast('Checkout failed', data.error || 'Unable to place order.');
    }
  });

  renderCart();
}

async function initOrders() {
  const orderList = document.getElementById('orders-list');
  const res = await fetch('/api/orders');
  if (!res.ok) {
    orderList.innerHTML = '<div class="card">Unable to load orders.</div>';
    return;
  }
  const orders = await res.json();
  if (!orders.length) {
    orderList.innerHTML = '<div class="card">No orders yet.</div>';
    return;
  }
  orderList.innerHTML = orders.map((order) => `
    <div class="rounded-lg border p-4 mb-2 bg-white">
      <div class="flex justify-between">
        <h3 class="font-bold">${order.orderId}</h3>
        <span>${order.status}</span>
      </div>
      <p>Pickup: ${order.pickupTime}</p>
      <p>Total: ₹${order.totalAmount}</p>
      <p>Items: ${order.items.map(i => `${i.product_name} x${i.quantity}`).join(', ')}</p>
    </div>
  `).join('');
}

async function initWallet() {
  const summary = document.getElementById('wallet-summary');
  const txnList = document.getElementById('transaction-list');

  async function loadWallet() {
    const res = await fetch('/api/wallet');
    if (!res.ok) return;
    const data = await res.json();
    summary.innerHTML = `<p>Balance: <strong>₹${data.balance.toFixed(2)}</strong></p><p>Low threshold: ₹${data.lowBalanceThreshold}</p>`;
  }

  async function loadTransactions() {
    const res = await fetch('/api/wallet/transactions');
    if (!res.ok) return;
    const txns = await res.json();
    if (!txns.length) {
      txnList.innerHTML = '<div class="card">No transactions yet.</div>';
      return;
    }
    txnList.innerHTML = txns.map(tx => `
      <div class="rounded-lg border p-3 mb-2 bg-white">
        <div class="flex justify-between"><span>${tx.type}</span><span>${tx.amount}</span></div>
        <div class="text-xs text-gray-500">${new Date(tx.timestamp).toLocaleString()}</div>
      </div>
    `).join('');
  }

  document.getElementById('topup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const amount = Number(document.getElementById('topup-amount').value);
    if (!amount || amount <= 0) return toast('Wallet', 'Enter a valid amount.');
    const res = await fetch('/api/wallet/topup', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({amount})});
    if (!res.ok) return toast('Wallet', 'Top up failed.');
    document.getElementById('topup-amount').value = '';
    await loadWallet();
    await loadTransactions();
    toast('Wallet', 'Top-up successful');
  });

  await loadWallet();
  await loadTransactions();
}

async function initAdmin() {
  const adminMetrics = document.getElementById('admin-dashboard');
  const res = await fetch('/api/admin/dashboard');
  if (!res.ok) {
    adminMetrics.innerHTML = '<div class="card">Unable to load admin metrics.</div>';
    return;
  }
  const data = await res.json();
  adminMetrics.innerHTML = `
    <div class="grid grid-cols-2 gap-4">
      <div class="card">Total Sales: ₹${data.totalSales}</div>
      <div class="card">Total Orders: ${data.totalOrders}</div>
      <div class="card">Pending Orders: ${data.pendingOrders}</div>
      <div class="card">Total Users: ${data.totalUsers}</div>
    </div>
  `;
}
