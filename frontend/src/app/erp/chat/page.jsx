'use client';

import { useEffect, useState, useCallback } from 'react';
import { Send, Users, MessageSquare } from 'lucide-react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';

export default function InternalChatPage() {
  const { user, refreshUnread } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [recipient, setRecipient] = useState('all');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/roles');
      if (Array.isArray(res?.users)) setUsers(res.users);
    } catch {}
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const me = user?.username || 'admin';
      const res = await api.get(`/api/chat/messages?user=${encodeURIComponent(me)}&recipient=${encodeURIComponent(recipient)}`);
      if (Array.isArray(res?.messages)) setMessages(res.messages);
      refreshUnread();
    } catch {}
  }, [user, recipient, refreshUnread]);

  useEffect(() => { loadUsers(); }, [loadUsers]);
  useEffect(() => {
    loadMessages();
    const t = setInterval(loadMessages, 5000);
    return () => clearInterval(t);
  }, [loadMessages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await api.post('/api/chat/send', {
        recipient,
        text: text.trim(),
        senderUser: user || { username: 'admin', displayName: 'Imran (Director / Admin)', role: 'ADMIN' }
      });
      setText('');
      await loadMessages();
    } catch (err) {
      showToast(err.message || 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  const targets = [
    { id: 'all', name: 'All Staff (General)', role: 'CHANNEL' },
    ...users.filter((u) => (u.username || '').toLowerCase() !== (user?.username || '').toLowerCase()).map((u) => ({
      id: u.username,
      name: u.displayName || u.username,
      role: u.role
    }))
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[68vh]">
      <div className="md:col-span-4 border-r border-slate-200 bg-slate-50/70 flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-2 font-bold text-sm text-slate-800">
          <Users className="w-4 h-4 text-[#c28b00]" />
          <span>Staff &amp; Channels</span>
        </div>
        <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
          {targets.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRecipient(t.id)}
              className={`w-full px-4 py-3 text-left flex items-center justify-between gap-2 transition ${
                recipient === t.id ? 'bg-[#1e3a5f] text-white' : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <span className="text-xs font-bold truncate">{t.name}</span>
              <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase ${
                recipient === t.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
              }`}>{t.role}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="md:col-span-8 flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2 font-bold text-sm text-slate-800">
          <MessageSquare className="w-4 h-4 text-[#c28b00]" />
          <span>{targets.find((x) => x.id === recipient)?.name || recipient}</span>
        </div>

        <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[52vh] bg-slate-50/40">
          {messages.length === 0 ? (
            <div className="text-center text-xs text-slate-400 py-12">No messages yet. Start the conversation!</div>
          ) : messages.map((m) => {
            const mine = (m.sender || '').toLowerCase() === (user?.username || 'admin').toLowerCase();
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] font-bold text-slate-400 mb-1">{m.senderName || m.sender}</span>
                <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs font-medium shadow-xs ${
                  mine ? 'bg-[#1e3a5f] text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                }`}>
                  {m.text}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSend} className="p-3.5 border-t border-slate-200 bg-white flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            className="flex-1 h-10 px-4 rounded-xl border border-slate-300 focus:border-[#c28b00] outline-none text-xs font-medium"
          />
          <button
            type="submit"
            disabled={sending}
            className="h-10 px-4 rounded-xl bg-[#c28b00] hover:bg-[#a67600] text-white font-bold text-xs inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
