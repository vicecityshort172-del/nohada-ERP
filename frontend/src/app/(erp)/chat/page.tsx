'use client';

import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, Search, RefreshCw } from 'lucide-react';
import { apiFetch, getStoredUser } from '@/lib/api';

interface ChatUser {
  username: string;
  displayName: string;
  role: string;
}

interface ChatMessage {
  id: string;
  sender: string;
  senderName: string;
  senderRole: string;
  recipient: string;
  text: string;
  createdAt: string;
}

export default function ChatPage() {
  const [me, setMe] = useState({ username: 'admin', displayName: 'Admin', role: 'ADMIN' });
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [recipient, setRecipient] = useState('all');
  const [recipientLabel, setRecipientLabel] = useState('#general-office');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [text, setText] = useState('');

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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await apiFetch('/api/chat/send', {
        method: 'POST',
        body: JSON.stringify({ recipient, text: text.trim(), senderUser: me })
      });
      setText('');
      await loadMessages(recipient, me);
    } catch (err) {
      alert((err as Error).message);
    }
  };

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
            <button
              type="button"
              onClick={() => {
                setRecipient('all');
                setRecipientLabel('#general-office');
              }}
              className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between text-xs font-bold cursor-pointer ${
                recipient === 'all' ? 'bg-[#0F2C59] text-white border-[#0F2C59]' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <span>#general-office</span>
              {Number(unreadMap['all'] || 0) > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px]">{unreadMap['all']}</span>
              )}
            </button>

            <div className="text-[10px] font-bold text-slate-400 uppercase px-2 pt-2">All Staff Members</div>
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
                  {unread > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-black text-[10px]">{unread}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col min-h-0 h-full bg-white">
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0">
            <div className="font-bold text-sm text-slate-900">{recipientLabel}</div>
            <button
              type="button"
              onClick={() => loadMessages(recipient)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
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
                  <div
                    className={`max-w-[75%] p-3 rounded-2xl font-medium leading-relaxed ${
                      isMe ? 'bg-[#c68a00] text-white' : 'bg-white text-slate-900 border border-slate-200'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type direct message or mention Job Ref..."
              className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#c68a00] hover:bg-[#a87400] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>Send</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
