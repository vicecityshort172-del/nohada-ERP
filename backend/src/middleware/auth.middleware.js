const { verifyJwtToken } = require('../lib/jwt');

function jwtMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || req.headers['x-access-token'];
  let token = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (typeof authHeader === 'string') {
    token = authHeader;
  }

  if (!token) {
    req.user = null;
    return next();
  }

  const decoded = verifyJwtToken(token);
  req.user = decoded || null;
  next();
}

module.exports = { jwtMiddleware };
