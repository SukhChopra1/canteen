const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

function getTokenFromRequest(req) {
  if (req.cookies && req.cookies.token) return req.cookies.token;
  const auth = req.headers && req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) return auth.slice(7);
  return null;
}

function authenticateJWT(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) return res.redirect('/login');

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.redirect('/login');
    req.user = payload;
    next();
  });
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).send('Unauthorized');
    if (req.user.role !== role) return res.status(403).send('Forbidden');
    next();
  };
}

module.exports = { authenticateJWT, requireRole };
