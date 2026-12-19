const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';
const JWT_SECRET = process.env.JWT_SECRET || 'nohada_erp_jwt_secret_key_2026';

module.exports = {
  PORT,
  HOST,
  JWT_SECRET
};
