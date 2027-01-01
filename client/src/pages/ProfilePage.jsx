import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiHome, FiSave } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials } from '../utils/formatters';

export default function ProfilePage() {
  const { user, isHost, updateProfile, becomeHost } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    avatar: user?.avatar || '',
  });
  const [saving, setSaving] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        bio: user.bio || '',
        avatar: user.avatar || '',
      });
      setAvatarFailed(false);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      showToast('Profile updated successfully!');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEnableHost = async () => {
    try {
      await becomeHost();
      showToast('Host capabilities unlocked!');
      navigate('/host/dashboard');
    } catch (err) {
      showToast(err.friendlyMessage || 'Action failed', 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex items-center gap-4">
          {user?.avatar && !avatarFailed ? (
            <img
              src={user.avatar}
              alt={user.name}
              onError={() => setAvatarFailed(true)}
              className="w-16 h-16 rounded-full object-cover border border-neutral-200"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-neutral-900 text-white text-xl font-bold flex items-center justify-center">
              {getInitials(user?.name)}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">{user?.name}</h1>
            <p className="text-sm text-neutral-500">{user?.email}</p>
            <span className="inline-block mt-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700">
              {user?.role}
            </span>
          </div>
        </div>

        {!isHost ? (
          <button
            type="button"
            onClick={handleEnableHost}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition"
          >
            <FiHome className="w-4 h-4" /> Switch to Host Mode
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/host/dashboard')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition"
          >
            <FiHome className="w-4 h-4" /> Host Dashboard
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 sm:p-8 rounded-3xl border border-neutral-200 bg-white shadow-sm space-y-5"
      >
        <h2 className="text-lg font-bold text-neutral-900">Personal Details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Full name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Phone number
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 (555) 123-4567"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Avatar Image URL (optional)
          </label>
          <input
            type="url"
            value={form.avatar}
            onChange={(e) => setForm({ ...form, avatar: e.target.value })}
            placeholder="https://images.unsplash.com/..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Bio</label>
          <textarea
            rows={3}
            maxLength={500}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Tell hosts or guests a bit about yourself..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition disabled:opacity-50"
        >
          <FiSave className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </div>
  );
}
