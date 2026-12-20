'use client';

import { useEffect, useState, useCallback } from 'react';
import { UsersRound, Plus, Trash2, KeyRound } from 'lucide-react';
import { api } from '../../../../lib/api';
import { useToast } from '../../../../context/ToastContext';

export default function StaffRolesPage() {
  const { showToast } = useToast();
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [roleForm, setRoleForm] = useState({ code: '', name: '' });
  const [userForm, setUserForm] = useState({ username: '', password: '', displayName: '', role: 'OPERATIONS' });

  const loadData = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/roles');
      setRoles(Array.isArray(res?.roles) ? res.roles : []);
      setUsers(Array.isArray(res?.users) ? res.users : []);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSaveRole = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/roles', { ...roleForm, permissions: [] });
      showToast('Role saved', 'success');
      setRoleForm({ code: '', name: '' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save role', 'error');
    }
  };

  const handleDeleteRole = async (code) => {
    if (!confirm(`Delete role "${code}"?`)) return;
    try {
      await api.del(`/api/admin/roles/${encodeURIComponent(code)}`);
      showToast('Role deleted', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/users', userForm);
      showToast('Staff user created', 'success');
      setUserForm({ username: '', password: '', displayName: '', role: 'OPERATIONS' });
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to create user', 'error');
    }
  };

  const handleResetPassword = async (username) => {
    const newPassword = prompt(`Enter new password for "${username}":`);
    if (!newPassword) return;
    try {
      await api.put(`/api/admin/users/${encodeURIComponent(username)}/password`, { newPassword });
      showToast(`Password reset for ${username}`, 'success');
    } catch (err) {
      showToast(err.message || 'Reset failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <UsersRound className="w-6 h-6 text-[#c28b00]" />
          <span>Staff Accounts &amp; Roles</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Manage custom RBAC roles, staff logins &amp; password resets (all staff can chat individually).</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Staff User */}
        <form onSubmit={handleCreateUser} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
          <div className="font-extrabold text-sm text-slate-900">Create Staff Account</div>
          <div className="grid grid-cols-2 gap-3">
            <input required value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} placeholder="Username (e.g. kasa)" className="h-10 px-3 rounded-lg border border-slate-300 font-mono" />
            <input required value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} placeholder="Password" className="h-10 px-3 rounded-lg border border-slate-300" />
            <input required value={userForm.displayName} onChange={(e) => setUserForm({ ...userForm, displayName: e.target.value })} placeholder="Display Name" className="h-10 px-3 rounded-lg border border-slate-300" />
            <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 font-bold">
              {roles.map((r) => <option key={r.code} value={r.code}>{r.name} ({r.code})</option>)}
            </select>
          </div>
          <button type="submit" className="h-10 px-4 rounded-lg bg-[#c28b00] hover:bg-[#a67600] text-white font-bold inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            <span>Create User</span>
          </button>
        </form>

        {/* Create Custom Role */}
        <form onSubmit={handleSaveRole} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
          <div className="font-extrabold text-sm text-slate-900">Create Custom Role</div>
          <div className="grid grid-cols-2 gap-3">
            <input required value={roleForm.code} onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value })} placeholder="Code (e.g. AUDITOR)" className="h-10 px-3 rounded-lg border border-slate-300 font-mono uppercase" />
            <input required value={roleForm.name} onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} placeholder="Display Name" className="h-10 px-3 rounded-lg border border-slate-300" />
          </div>
          <button type="submit" className="h-10 px-4 rounded-lg bg-[#1e3a5f] hover:bg-[#0F2C59] text-white font-bold inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            <span>Save Role</span>
          </button>
        </form>
      </div>

      {/* Staff Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 font-extrabold text-sm text-slate-900">Staff Users ({users.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Display Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.username}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{u.username}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{u.displayName}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">{u.role}</span></td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleResetPassword(u.username)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[10px] font-bold text-slate-700">
                      <KeyRound className="w-3 h-3" />
                      <span>Reset Password</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Roles Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 font-extrabold text-sm text-slate-900">System &amp; Custom Roles ({roles.length})</div>
        <div className="divide-y divide-slate-100">
          {roles.map((r) => (
            <div key={r.code} className="px-5 py-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-mono font-bold text-slate-900 mr-2">{r.code}</span>
                <span className="font-semibold text-slate-600">{r.name}</span>
              </div>
              {r.isSystem ? (
                <span className="text-[10px] font-bold text-slate-400 uppercase">System Role</span>
              ) : (
                <button type="button" onClick={() => handleDeleteRole(r.code)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
