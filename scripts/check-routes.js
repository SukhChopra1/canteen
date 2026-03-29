const http = require('http');
const check = (path) => new Promise((resolve, reject) => {
  http.get({ hostname: 'localhost', port: 3001, path, timeout: 5000 }, (res) => {
    let body = '';
    res.on('data', (chunk) => { body += chunk; });
    res.on('end', () => resolve({ status: res.statusCode, body: body.slice(0, 120) }));
  }).on('error', reject);
});

(async () => {
  for (const path of ['/cart', '/api/orders/cart', '/api/products']) {
    try {
      const r = await check(path);
      console.log(path, r.status, r.body);
    } catch (err) {
      console.error(path, 'ERR', err.message);
    }
  }
})();
