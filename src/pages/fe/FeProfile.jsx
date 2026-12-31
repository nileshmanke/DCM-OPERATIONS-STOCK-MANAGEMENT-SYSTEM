import React, { useState } from 'react';
import { Building2, KeyRound, Loader2, Mail, Phone, Save, ShieldCheck, UserCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

export function FeProfile() {
  const { currentUser, currentFe } = useAuth();
  const { dcms, fcMap, updateUserProfile } = useAppData();

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const assignedCount = dcms.filter((d) => d.feId === currentFe?.id && d.status === 'Active').length;
  const fcName = currentFe?.fcId ? fcMap.get(currentFe.fcId)?.name : '—';

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    if (!fullName.trim()) {
      toast.error('Full name cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateUserProfile(currentUser.id, { fullName, email, phone });
      if (res.ok) toast.success('Profile details updated.');
      else toast.error(res.error || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (savingPwd) return;
    if (!currentPassword) {
      toast.error('Enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await updateUserProfile(currentUser.id, {
        currentPassword,
        newPassword,
      });
      if (!res.ok) {
        toast.error(res.error || 'Unable to update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage your account details and password."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Identity Summary */}
        <div className="erp-card p-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-navy-700 text-2xl font-extrabold text-white shadow-md">
              {getInitials(currentUser?.fullName)}
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">{currentUser?.fullName}</h3>
            <p className="font-mono text-xs text-slate-500">@{currentUser?.username}</p>
            <div className="mt-2">
              <StatusBadge status={currentUser?.status || 'Active'} />
            </div>
          </div>
          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Role
              </span>
              <span className="font-semibold text-slate-900">Field Executive (FE)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-500">
                <Building2 className="h-4 w-4 text-blue-600" /> Assigned DCMs
              </span>
              <span className="font-semibold text-slate-900">{assignedCount} Active</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-500">
                <UserCircle2 className="h-4 w-4 text-slate-500" /> Reporting FC
              </span>
              <span className="font-semibold text-slate-900">{fcName}</span>
            </div>
          </div>
        </div>

        {/* Contact Details & Password */}
        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={handleSaveProfile} className="erp-card p-6">
            <h3 className="text-sm font-bold text-slate-900">Personal Details</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Full Name</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="erp-input" />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Mail className="h-3.5 w-3.5 text-slate-400" /> Email
                </label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="erp-input" placeholder="fe@example.com" />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Phone className="h-3.5 w-3.5 text-slate-400" /> Phone
                </label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="erp-input" placeholder="+91 ..." />
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={savingProfile} className="erp-btn-primary">
                {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {savingProfile ? 'Saving...' : 'Save Details'}
              </button>
            </div>
          </form>

          <form onSubmit={handleChangePassword} className="erp-card p-6">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <KeyRound className="h-4 w-4 text-emerald-600" />
              Change Password
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Current Password</label>
                <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="erp-input" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">New Password</label>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="erp-input" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Confirm Password</label>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="erp-input" />
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={savingPwd} className="erp-btn-navy">
                {savingPwd && <Loader2 className="h-4 w-4 animate-spin" />}
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
