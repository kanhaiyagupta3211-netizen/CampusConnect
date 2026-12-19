import { useState } from 'react';
import { User, Lock, ShieldCheck, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';
import { DEPARTMENTS } from '../utils/constants';
import { formatDate, getInitials } from '../utils/formatters';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    department: user?.department || 'CSE Data Science',
    rollNumber: user?.rollNumber || '',
    profileImage: user?.profileImage || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (profileForm.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await authService.updateProfile(profileForm);
      updateUser(data.user);
      toast.success(data.message || 'Profile updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword || !pwForm.newPassword) {
      toast.error('Please fill in both password fields.');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPw(true);
    try {
      const { data } = await authService.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(data.message || 'Password updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to change password.'));
    } finally {
      setSavingPw(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500';

  return (
    <DashboardLayout
      title="Profile & Settings"
      subtitle="Manage your personal information and account security"
    >
      {/* Profile header card */}
      <div className="bg-navy-900 text-white rounded-2xl p-6 flex flex-wrap items-center gap-5 shadow-md">
        {user?.profileImage ? (
          <img
            src={user.profileImage}
            alt={user.name}
            className="w-16 h-16 rounded-2xl object-cover ring-2 ring-electric-400/50"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-electric-500/30 border border-electric-400/40 flex items-center justify-center text-xl font-extrabold">
            {getInitials(user?.name)}
          </div>
        )}
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{user?.name}</h2>
          <p className="text-sm text-slate-300">{user?.email}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-electric-500/25 border border-electric-400/30 text-electric-100 font-semibold capitalize">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user?.role}
            </span>
            <span className="text-slate-400">Member since {formatDate(user?.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Edit Profile */}
        <form
          onSubmit={handleProfileSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <User className="w-4 h-4 text-electric-500" />
            <h3 className="text-base font-bold text-navy-900">Account Details</h3>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">Full name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">Email (read-only)</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className={`${inputClass} opacity-60 cursor-not-allowed`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-navy-900">Department</label>
              <select
                value={profileForm.department}
                onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                className={inputClass}
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-navy-900">Roll Number / ID</label>
              <input
                type="text"
                value={profileForm.rollNumber}
                onChange={(e) => setProfileForm({ ...profileForm, rollNumber: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">
              Profile Image URL (optional)
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={profileForm.profileImage}
              onChange={(e) => setProfileForm({ ...profileForm, profileImage: e.target.value })}
              className={inputClass}
            />
          </div>

          <Button type="submit" disabled={savingProfile} size="md">
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Lock className="w-4 h-4 text-electric-500" />
            <h3 className="text-base font-bold text-navy-900">Change Password</h3>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">Current password</label>
            <input
              type="password"
              autoComplete="current-password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">New password</label>
            <input
              type="password"
              autoComplete="new-password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              placeholder="At least 6 characters"
              className={inputClass}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">Confirm new password</label>
            <input
              type="password"
              autoComplete="new-password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          <Button type="submit" variant="navy" disabled={savingPw} size="md">
            <Lock className="w-4 h-4" />
            {savingPw ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>
    </DashboardLayout>
  );
}
