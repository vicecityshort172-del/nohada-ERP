const { readDB, writeDB } = require('../config/db');
const { DEFAULT_STAFF_USERS, DEFAULT_DEMO_CHAT_MESSAGES } = require('../lib/constants');

function initChatData(db) {
  if (!db.chatMessages || !Array.isArray(db.chatMessages) || db.chatMessages.length === 0) {
    db.chatMessages = DEFAULT_DEMO_CHAT_MESSAGES;
    writeDB(db);
  }
}

function getMessages(req, res) {
  const db = readDB();
  initChatData(db);

  const currentUser = String(req.query.user || req.user?.username || 'admin').toLowerCase();
  const recipient = String(req.query.recipient || 'all').toLowerCase();

  let messages = db.chatMessages || [];

  if (recipient === 'all' || recipient.startsWith('channel-')) {
    messages = messages.filter(m => (m.recipient || '').toLowerCase() === recipient);
  } else {
    messages = messages.filter(m =>
      (m.sender.toLowerCase() === currentUser && m.recipient.toLowerCase() === recipient) ||
      (m.sender.toLowerCase() === recipient && m.recipient.toLowerCase() === currentUser)
    );
  }

  messages.forEach(m => {
    if (!Array.isArray(m.readBy)) m.readBy = [];
    if (!m.readBy.includes(currentUser)) {
      m.readBy.push(currentUser);
    }
  });

  writeDB(db);
  res.json({ success: true, messages });
}

function sendMessage(req, res) {
  const db = readDB();
  initChatData(db);

  const { recipient, text, attachment, senderUser: bodySender } = req.body || {};
  const senderUser = bodySender && bodySender.username
    ? bodySender
    : (req.user || { username: 'admin', displayName: 'Imran (Director / Admin)', role: 'ADMIN' });

  if (!text && !attachment) {
    return res.status(400).json({ error: 'Message text or attachment is required.' });
  }

  const cleanSender = String(senderUser.username || 'admin').toLowerCase();

  const newMsg = {
    id: `msg-${Date.now()}`,
    sender: cleanSender,
    senderName: senderUser.displayName || cleanSender,
    senderRole: (senderUser.role || 'ADMIN').toUpperCase(),
    recipient: (recipient || 'all').toLowerCase(),
    text: String(text || '').trim(),
    attachment: attachment || null,
    createdAt: new Date().toISOString(),
    readBy: [cleanSender]
  };

  db.chatMessages.push(newMsg);
  writeDB(db);

  res.status(201).json({ success: true, message: newMsg });
}

function getUnread(req, res) {
  const db = readDB();
  initChatData(db);

  const currentUser = String(req.query.user || req.user?.username || 'admin').toLowerCase();
  const userList = Array.isArray(db.users) && db.users.length ? db.users : DEFAULT_STAFF_USERS;
  const activeUserObj = userList.find(u => (u.username || '').toLowerCase() === currentUser);
  const activeRole = String(req.query.role || req.user?.role || activeUserObj?.role || '').toUpperCase();
  const messages = db.chatMessages || [];

  const unreadBySender = {};
  let totalUnread = 0;

  messages.forEach(m => {
    const rec = (m.recipient || 'all').toLowerCase();
    const isChannelTarget = rec.startsWith('channel-') && (activeRole === 'ADMIN' || rec === `channel-${activeRole.toLowerCase()}`);
    const isTarget = (rec === 'all' || rec === currentUser || isChannelTarget) && (m.sender || '').toLowerCase() !== currentUser;
    const isUnread = !Array.isArray(m.readBy) || !m.readBy.map(x => String(x).toLowerCase()).includes(currentUser);

    if (isTarget && isUnread) {
      totalUnread++;
      const senderKey = (rec === 'all' || rec.startsWith('channel-')) ? rec : (m.sender || '').toLowerCase();
      unreadBySender[senderKey] = (unreadBySender[senderKey] || 0) + 1;
    }
  });

  res.json({ success: true, unreadCount: totalUnread, unreadBySender });
}

module.exports = { getMessages, sendMessage, getUnread };
