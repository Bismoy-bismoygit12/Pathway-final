import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, User, Lock, Sun, Moon, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { FieldError, errorRing } from '../components/common/FieldError';
import { changePasswordSchema, profileSchema, sanitizePhoneInput, validateForm, type FieldErrors } from '../lib/validation';

export const Profile: React.FC = () => {
  const { currentUser, refreshUser, updateCurrentUser } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [fullName, setFullName] = useState(currentUser?.fullName || currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [city, setCity] = useState(currentUser?.city || '');

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || currentUser.name || '');
      setPhone(currentUser.phone || '');
      setCity(currentUser.city || '');
    }
  }, [currentUser]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [profileErrors, setProfileErrors] = useState<FieldErrors>({});
  const [pwErrors, setPwErrors] = useState<FieldErrors>({});

  if (!currentUser) {
    return (
      <div className="py-20 text-center space-y-4">
        <h2 className="text-xl font-bold">Please log in to view your profile</h2>
        <Link to="/login" className="px-5 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold">
          Log In
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setToast('');
    const check = validateForm(profileSchema, { fullName, phone: phone.trim(), city });
    if (!check.ok) {
      setProfileErrors(check.errors);
      setError(check.firstError);
      return;
    }
    setProfileErrors({});
    const { fullName: trimmedName, phone: cleanPhone, city: cleanCity } = check.data;

    setSavingProfile(true);
    const res = await api.patch('/users/profile', {
      full_name: trimmedName,
      phone: cleanPhone,
      city: cleanCity,
    });
    setSavingProfile(false);
    if (res.success) {
      updateCurrentUser({
        fullName: trimmedName,
        name: trimmedName,
        nickname: trimmedName.split(' ')[0] || 'Member',
        phone: cleanPhone || undefined,
        city: cleanCity || undefined,
      });
      await refreshUser();
      setToast('Profile updated in database.');
    } else {
      if (res.fieldErrors) setProfileErrors({ fullName: res.fieldErrors.full_name, phone: res.fieldErrors.phone, city: res.fieldErrors.city });
      setError(res.error || 'Failed to update profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setToast('');
    const check = validateForm(changePasswordSchema, { currentPassword, password: newPassword, confirmPassword });
    if (!check.ok) {
      setPwErrors(check.errors);
      setError(check.firstError);
      return;
    }
    setPwErrors({});
    setSavingPw(true);
    const res = await api.patch('/users/password', {
      currentPassword,
      newPassword,
    });
    setSavingPw(false);
    if (res.success) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setToast('Password changed successfully.');
    } else {
      setError(res.error || 'Failed to change password.');
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-4xl mx-auto text-xs">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{t('profile.title')}</h1>
        <p className="text-stone-500 mt-1">
          {currentUser.email} &bull; {currentUser.emailVerified ? 'Verified Account' : 'Email Unverified'}
        </p>
      </div>

      {toast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            <span>Personal Details</span>
          </h2>
          <div>
            <label className="font-semibold block mb-1">Full Name</label>
            <input type="text" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} aria-invalid={!!profileErrors.fullName} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!profileErrors.fullName)}`} />
            <FieldError message={profileErrors.fullName} />
          </div>
          <div>
            <label className="font-semibold block mb-1">Phone Number</label>
            <input type="tel" inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))} aria-invalid={!!profileErrors.phone} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!profileErrors.phone)}`} />
            <FieldError message={profileErrors.phone} />
          </div>
          <div>
            <label className="font-semibold block mb-1">City</label>
            <input type="text" maxLength={100} value={city} onChange={(e) => setCity(e.target.value)} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!profileErrors.city)}`} />
            <FieldError message={profileErrors.city} />
          </div>
          <button type="submit" disabled={savingProfile} className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-600" />
            <span>Security & Password</span>
          </h2>
          <div>
            <label className="font-semibold block mb-1">Current Password</label>
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            <FieldError message={pwErrors.currentPassword} />
          </div>
          <div>
            <label className="font-semibold block mb-1">New Password (min 8 chars)</label>
            <input type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!pwErrors.password)}`} />
            <FieldError message={pwErrors.password} />
          </div>
          <div>
            <label className="font-semibold block mb-1">Confirm New Password</label>
            <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!pwErrors.confirmPassword)}`} />
            <FieldError message={pwErrors.confirmPassword} />
          </div>
          <button type="submit" disabled={savingPw} className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
            {savingPw ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      </div>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Globe className="w-4 h-4 text-blue-600" />
          <span className="font-semibold">Language:</span>
          <button type="button" onClick={() => setLanguage('en')} className={`px-3 py-1.5 rounded-xl border ${language === 'en' ? 'bg-blue-700 text-white' : ''}`}>English</button>
          <button type="button" onClick={() => setLanguage('bn')} className={`px-3 py-1.5 rounded-xl border ${language === 'bn' ? 'bg-blue-700 text-white' : ''}`}>বাংলা</button>
        </div>

        <button type="button" onClick={toggleTheme} className="px-4 py-2 rounded-xl border flex items-center gap-2 font-semibold">
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
          <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
        </button>
      </div>
    </div>
  );
};
