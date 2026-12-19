'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';

interface StaffAccount {
  username: string;
  displayName: string;
  role: string;
}

export default function RolesPage() {
  const [users, setUsers] = useState<StaffAccount[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('OPERATIONS');

  const load = () => {
    apiFetch<{ success: boolean; users: StaffAccount[] }>('/api/admin/roles')
      .then((d) => {
        if (d.success) setUsers(d.users || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateUser = async () => {
    if (!username.trim() || !password.trim() || !displayName.trim()) return;
    try {
      await apiFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ username, password, displayName, role })
      });
      setModalOpen(false);
      setUsername('');
      setDisplayName('');
      setPassword('');
      load();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Accounts &amp; Roles</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage department staff logins and role permissions</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold cursor-pointer"
        >
          + Add Staff User
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Display Name</th>
              <th className="py-3 px-4">Username</th>
              <th className="py-3 px-4">Assigned Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.username} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-900">{u.displayName}</td>
                <td className="py-3 px-4 font-mono text-[#c68a00] font-bold">{u.username}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                    {u.role}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title="Create Staff Account"
        subtitle="New staff members automatically appear in Internal Staff Chat."
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateUser}
        submitLabel="Create User"
      >
        <div className="space-y-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Display Name *</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Kasa" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Username *</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. kasa" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Password *</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Department Role *</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="ADMIN">ADMIN</option>
              <option value="RECEPTION">RECEPTION</option>
              <option value="OPERATIONS">OPERATIONS</option>
              <option value="HR">HR</option>
              <option value="FINANCE">FINANCE</option>
              <option value="TRANSPORT">TRANSPORT</option>
              <option value="DJIBOUTI">DJIBOUTI</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
