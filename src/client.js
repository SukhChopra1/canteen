// Client JS helper: attach to pages for sockets
const socket = io();

// Let's join rooms based on logged-in email from page data attributes (set by server)
const appUser = document.body.dataset.userEmail;
if (appUser) {
  socket.emit('join-user', appUser);
}
if (document.body.dataset.isAdmin === 'true') {
  socket.emit('join-admin');
}

socket.on('new-order', (order) => {
  console.log('New order:', order);
  if (!appUser) {
    alert('New order received (admin notification)');
  }
});

socket.on('order-status-updated', (status) => {
  console.log('Order status update:', status);
  if (appUser === status.userEmail) {
    alert(`Order ${status.orderId} status changed to ${status.status}`);
  }
});

socket.on('low-balance-alert', (data) => {
  if (appUser === data.email) {
    alert(`Low balance alert: ₹${data.balance} <= threshold ₹${data.threshold}`);
  }
});

socket.on('broadcast-message', (msg) => {
  console.log('Broadcast:', msg);
  alert(`Broadcast: ${msg.message}`);
});
