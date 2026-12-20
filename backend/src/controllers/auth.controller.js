const { readDB, writeDB } = require('../config/db');
const { DEFAULT_STAFF_USERS } = require('../lib/constants');
const { signJwt } = require('../lib/jwt');

function login(req, res) {
  const { username, password } = req.body || {};
  const db = readDB();
  const users = Array.isArray(db.users) && db.users.length > 0 ? db.users : DEFAULT_STAFF_USERS;
  const found = users.find(u =>
    u.username.toLowerCase() === String(username || '').trim().toLowerCase() &&
    u.password === String(password || '')
  );

  if (!found) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const tokenPayload = {
    username: found.username,
    displayName: found.displayName,
    role: found.role,
    employeeId: found.employeeId || ''
  };
  const token = signJwt(tokenPayload);

  res.json({ success: true, token, user: tokenPayload });
}

function getMe(req, res) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated or token expired' });
  }
  res.json({ success: true, user: req.user });
}

function changePassword(req, res) {
  const { username, currentPassword, newPassword } = req.body || {};
  if (!username || !currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Username, current password, and new password are required' });
  }
  if (String(newPassword).length < 4) {
    return res.status(400).json({ error: 'New password must be at least 4 characters' });
  }

  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = DEFAULT_STAFF_USERS.map(u => ({ ...u }));
  }

  const idx = db.users.findIndex(u =>
    u.username.toLowerCase() === String(username).trim().toLowerCase()
  );
  if (idx === -1) {
    return res.status(404).json({ error: 'User account not found' });
  }
  if (db.users[idx].password !== String(currentPassword)) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  db.users[idx].password = String(newPassword);
  writeDB(db);
  res.json({ success: true, message: 'Password updated successfully' });
}

module.exports = { login, getMe, changePassword };
