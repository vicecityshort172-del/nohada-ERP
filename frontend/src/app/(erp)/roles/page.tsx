'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldPlus, UserPlus } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface StaffAccount {
  username: string;
  displayName: string;
  role: string;
}

interface RoleItem {
  code: string;
  name: string;
  isSystem?: boolean;
  permissions?: string[];
}

const ALL_NAV_PERMISSIONS = [
  { id: 'nav-dashboard', label: 'Dashboard' },
  { id: 'nav-rec-overview', label: 'Reception Desk' },
  { id: 'nav-jobs', label: 'Job Files Registry' },
  { id: 'nav-newjob', label: 'New Job File' },
  { id: 'nav-shipment', label: 'Shipment & Cargo' },
  { id: 'nav-dj', label: 'Djibouti Cost Sheet' },
  { id: 'nav-tax', label: 'Customs Tax Estimator' },
  { id: 'nav-cockpit', label: 'Master Cockpit' },
  { id: 'nav-hr-overview', label: 'HR Suite' },
  { id: 'nav-finance-overview', label: 'Finance & Payroll' },
  { id: 'nav-transport', label: 'Inland Transport' },
  { id: 'nav-chat', label: 'Internal Staff Chat' },
  { id: 'nav-reports', label: 'Reports & Analytics' }
];

export default function RolesPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<StaffAccount[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);

  const [userModal, setUserModal] = useState(false);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('OPERATIONS');

  const [roleModal, setRoleModal] = useState(false);
  const [roleCode, setRoleCode] = useState('');
  const [roleName, setRoleName] = useState('');
  const [perms, setPerms] = useState<string[]>(['nav-dashboard', 'nav-chat']);

  const [resetUser, setResetUser] = useState<StaffAccount | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  const load = () => {
    apiFetch<{ success: boolean; users: StaffAccount[]; roles: RoleItem[] }>('/api/admin/roles')
      .then((d) => {
        if (d.success) {
          setUsers(d.users || []);
          setRoles(d.roles || []);
        }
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
      setUserModal(false);
      setUsername('');
      setDisplayName('');
      setPassword('');
      showToast('Staff user created & added to Staff Chat!', 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleCreateRole = async () => {
    if (!roleCode.trim() || !roleName.trim()) return;
    try {
      await apiFetch('/api/admin/roles', {
        method: 'POST',
        body: JSON.stringify({ code: roleCode, name: roleName, permissions: perms })
      });
      setRoleModal(false);
      setRoleCode('');
      setRoleName('');
      showToast('Custom role saved!', 'success');
      load();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleResetPassword = async () => {
    if (!resetUser || !resetPassword.trim()) return;
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(resetUser.username)}/password`, {
        method: 'PUT',
        body: JSON.stringify({ newPassword: resetPassword })
      });
      setResetUser(null);
      setResetPassword('');
      showToast('Staff password updated!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Accounts &amp; Roles</h1>
          <p className="text-xs text-slate-500 mt-0.5">Create custom roles, staff logins &amp; reset passwords (all users appear in Staff Chat)</p>
        </div>
        <div className="flex gap-2 text-xs">
          <button type="button" onClick={() => setRoleModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-bold cursor-pointer">
            <ShieldPlus className="w-4 h-4 text-[#c68a00]" /> + Custom Role
          </button>
          <button type="button" onClick={() => setUserModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white font-bold cursor-pointer">
            <UserPlus className="w-4 h-4" /> + Add Staff User
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-4">Display Name</th>
              <th className="py-3 px-4">Username</th>
              <th className="py-3 px-4">Assigned Role</th>
              <th className="py-3 px-4 text-right">Actions</th>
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
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setResetUser(u);
                      setResetPassword('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-semibold cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3 text-[#c68a00]" /> Reset Password
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={userModal} title="Create Staff Account" subtitle="New staff members automatically appear in Internal Staff Chat." onClose={() => setUserModal(false)} onSubmit={handleCreateUser} submitLabel="Create User">
        <div className="space-y-3">
          <div><label className="block font-bold mb-1">Display Name *</label><input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Kasa" className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Username *</label><input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. kasa" className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div><label className="block font-bold mb-1">Password *</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <div>
            <label className="block font-bold mb-1">Department / Custom Role *</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              {roles.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code} — {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

      <Modal open={roleModal} title="Create Custom Role" subtitle="Select pages accessible to this role." onClose={() => setRoleModal(false)} onSubmit={handleCreateRole} submitLabel="Save Role">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-bold mb-1">Role Code *</label><input value={roleCode} onChange={(e) => setRoleCode(e.target.value)} placeholder="e.g. CUSTOM_OPS" className="w-full border border-slate-300 rounded-lg px-3 py-2 uppercase" /></div>
            <div><label className="block font-bold mb-1">Role Name *</label><input value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="e.g. Clearing Assistant" className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t">
            {ALL_NAV_PERMISSIONS.map((p) => (
              <label key={p.id} className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={perms.includes(p.id)}
                  onChange={(e) => setPerms(e.target.checked ? [...perms, p.id] : perms.filter((x) => x !== p.id))}
                />
                <span>{p.label}</span>
              </label>
            ))}
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(resetUser)} title={`Reset Password — ${resetUser?.displayName || ''}`} onClose={() => setResetUser(null)} onSubmit={handleResetPassword} submitLabel="Update Password">
        <div>
          <label className="block font-bold mb-1">New Password *</label>
          <input type="text" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="Enter new password..." className="w-full border border-slate-300 rounded-lg px-3 py-2" />
        </div>
      </Modal>
    </div>
  );
}
