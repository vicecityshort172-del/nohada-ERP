'use client';

import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, Search, RefreshCw, Paperclip, X } from 'lucide-react';
import { apiFetch, getStoredUser } from '@/lib/api';

interface ChatUser {
  username: string;
  displayName: string;
  role: string;
}

interface ChatAttachment {
  name: string;
  type: string;
  url: string;
}

interface ChatMessage {
  id: string;
  sender: string;
  senderName: string;
  senderRole: string;
  recipient: string;
  text: string;
  attachment?: ChatAttachment | null;
  createdAt: string;
}

const DEPT_CHANNELS = [
  { id: 'all', name: '#general-office', role: 'Office Channel', allowedRole: null },
  { id: 'channel-operations', name: '#operations-team', role: 'OPERATIONS', allowedRole: 'OPERATIONS' },
  { id: 'channel-finance', name: '#finance-team', role: 'FINANCE', allowedRole: 'FINANCE' },
  { id: 'channel-hr', name: '#hr-team', role: 'HR', allowedRole: 'HR' },
  { id: 'channel-transport', name: '#transport-team', role: 'TRANSPORT', allowedRole: 'TRANSPORT' },
  { id: 'channel-reception', name: '#reception-team', role: 'RECEPTION', allowedRole: 'RECEPTION' }
];

export default function ChatPage() {
  const [me, setMe] = useState({ username: 'admin', displayName: 'Admin', role: 'ADMIN' });
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [recipient, setRecipient] = useState('all');
  const [recipientLabel, setRecipientLabel] = useState('#general-office');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) setMe(stored);
  }, []);

  const loadDirectoryAndUnread = async (activeUser = me) => {
    try {
      const rolesRes = await apiFetch<{ success: boolean; users: ChatUser[] }>('/api/admin/roles');
      if (rolesRes.success) setUsers(rolesRes.users || []);
      const unreadRes = await apiFetch<{ success: boolean; unreadBySender: Record<string, number> }>(
        `/api/chat/unread?user=${encodeURIComponent(activeUser.username)}&role=${encodeURIComponent(activeUser.role)}`
      );
      if (unreadRes.success) setUnreadMap(unreadRes.unreadBySender || {});
    } catch {
      // ignore
    }
  };

  const loadMessages = async (target = recipient, activeUser = me) => {
    try {
      const res = await apiFetch<{ success: boolean; messages: ChatMessage[] }>(
        `/api/chat/messages?recipient=${encodeURIComponent(target)}&user=${encodeURIComponent(activeUser.username)}`
      );
      if (res.success) setMessages(res.messages || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadDirectoryAndUnread(me);
    loadMessages(recipient, me);
    const timer = setInterval(() => {
      loadDirectoryAndUnread(me);
      loadMessages(recipient, me);
    }, 3000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipient, me.username]);

  const handleFileSelect = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setAttachment({ name: file.name, type: file.type, url: String(e.target?.result || '') });
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    try {
      await apiFetch('/api/chat/send', {
        method: 'POST',
        body: JSON.stringify({ recipient, text: text.trim(), attachment, senderUser: me })
      });
      setText('');
      setAttachment(null);
      await loadMessages(recipient, me);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const myRole = (me.role || 'ADMIN').toUpperCase();
  const visibleChannels = DEPT_CHANNELS.filter((c) => myRole === 'ADMIN' || c.allowedRole === null || c.allowedRole === myRole);
  const filteredUsers = users.filter(
    (u) =>
      u.username.toLowerCase() !== me.username.toLowerCase() &&
      (!search.trim() ||
        u.displayName.toLowerCase().includes(search.toLowerCase()) ||
        u.username.toLowerCase().includes(search.toLowerCase()) ||
        u.role.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#c68a00]" />
            <span>Inter-Office Internal Staff Messenger</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Direct messaging across all staff accounts &amp; custom roles</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-220px)] min-h-[520px]">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col min-h-0 bg-slate-50/60">
          <div className="p-3 border-b border-slate-200 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff member or role..."
                className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase px-2 pt-1">Department Channels</div>
            {visibleChannels.map((ch) => {
              const unread = Number(unreadMap[ch.id] || 0);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setRecipient(ch.id);
                    setRecipientLabel(ch.name);
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between text-xs font-bold cursor-pointer ${
                    recipient === ch.id ? 'bg-[#0F2C59] text-white border-[#0F2C59]' : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <span>{ch.name}</span>
                  {unread > 0 && <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px]">{unread}</span>}
                </button>
              );
            })}

            <div className="text-[10px] font-bold text-slate-400 uppercase px-2 pt-2">Direct Messages (All Staff)</div>
            {filteredUsers.map((u) => {
              const active = recipient.toLowerCase() === u.username.toLowerCase();
              const unread = Number(unreadMap[u.username.toLowerCase()] || 0);
              return (
                <button
                  key={u.username}
                  type="button"
                  onClick={() => {
                    setRecipient(u.username);
                    setRecipientLabel(u.displayName || u.username);
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between text-xs cursor-pointer ${
                    active ? 'bg-[#0F2C59] text-white border-[#0F2C59]' : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{u.displayName || u.username}</div>
                    <div className="text-[10px] opacity-75">{u.role}</div>
                  </div>
                  {unread > 0 && <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-black text-[10px]">{unread}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col min-h-0 h-full bg-white">
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0">
            <div className="font-bold text-sm text-slate-900">{recipientLabel}</div>
            <button type="button" onClick={() => loadMessages(recipient, me)} className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 text-xs bg-slate-50/30">
            {messages.map((m) => {
              const isMe = m.sender.toLowerCase() === me.username.toLowerCase();
              return (
                <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1`}>
                  <div className="text-[10px] text-slate-400 font-semibold">
                    {m.senderName} ({m.senderRole})
                  </div>
                  <div className={`max-w-[75%] p-3 rounded-2xl font-medium leading-relaxed ${isMe ? 'bg-[#c68a00] text-white' : 'bg-white text-slate-900 border border-slate-200'}`}>
                    {m.text}
                    {m.attachment && (
                      <div className="mt-2 text-[11px] font-bold">
                        📎 {m.attachment.name}
                        {m.attachment.type?.startsWith('image/') && m.attachment.url && (
                          <img src={m.attachment.url} alt={m.attachment.name} className="max-h-40 rounded mt-1 border" />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 border-t border-slate-200 bg-white space-y-2 shrink-0">
            {attachment && (
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 text-xs">
                <span className="font-bold text-amber-900 truncate">Attached: {attachment.name}</span>
                <button type="button" onClick={() => setAttachment(null)} className="text-rose-600 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
            )}
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <label className="p-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer shrink-0">
                <Paperclip className="w-4 h-4" />
                <input type="file" accept="image/*,.pdf,.doc,.docx" className="hidden" onChange={(e) => handleFileSelect(e.target.files?.[0])} />
              </label>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type direct message or mention Job Ref..."
                className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900"
              />
              <button type="submit" className="h-10 px-5 rounded-xl bg-[#c68a00] hover:bg-[#a87400] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0">
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
