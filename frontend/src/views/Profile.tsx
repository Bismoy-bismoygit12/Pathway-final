'use client';

import React, { useEffect, useState } from 'react';
import { Link } from '@/lib/router';
import { CheckCircle2, AlertCircle, User, Lock, Sun, Moon, Globe, HeartHandshake, Trash2, Plus } from '@/lib/icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { FieldError, errorRing } from '../components/common/FieldError';
import { changePasswordSchema, profileSchema, sanitizePhoneInput, trustedContactSchema, validateForm, type FieldErrors } from '../lib/validation';
import { addTrustedContact, fetchTrustedContacts, removeTrustedContact } from '../services/trustedContacts';
import type { TrustedContact } from '../types';
import { MyDataCard } from '../components/common/MyDataCard';

const MAX_TRUSTED_CONTACTS = 3;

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

  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [contactsLoaded, setContactsLoaded] = useState(false);
  const [tcName, setTcName] = useState('');
  const [tcRelationship, setTcRelationship] = useState('');
  const [tcPhone, setTcPhone] = useState('');
  const [tcErrors, setTcErrors] = useState<FieldErrors>({});
  const [savingContact, setSavingContact] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const isPatient = currentUser?.role === 'patient';

  useEffect(() => {
    if (!currentUser || !isPatient) return;
    let cancelled = false;
    fetchTrustedContacts().then((res) => {
      if (cancelled) return;
      if (res.success) {
        setContacts(res.contacts);
        updateCurrentUser({ trustedContacts: res.contacts });
      }
      setContactsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, isPatient]);

  useEffect(() => {
    if (contactsLoaded && window.location.hash === '#trusted-contacts') {
      document.getElementById('trusted-contacts')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [contactsLoaded]);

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

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setToast('');
    const check = validateForm(trustedContactSchema, { name: tcName, relationship: tcRelationship, phone: tcPhone.trim() });
    if (!check.ok) {
      setTcErrors(check.errors);
      setError(check.firstError);
      return;
    }
    setTcErrors({});
    setSavingContact(true);
    const res = await addTrustedContact({
      name: check.data.name,
      relationship: check.data.relationship || undefined,
      phone: check.data.phone,
    });
    setSavingContact(false);
    if (res.success && res.contact) {
      const next = [...contacts, res.contact];
      setContacts(next);
      updateCurrentUser({ trustedContacts: next });
      setTcName('');
      setTcRelationship('');
      setTcPhone('');
      setToast('Trusted contact saved.');
    } else {
      if (res.fieldErrors) setTcErrors({ name: res.fieldErrors.name, relationship: res.fieldErrors.relationship, phone: res.fieldErrors.phone });
      setError(res.error || 'Failed to save trusted contact.');
    }
  };

  const handleRemoveContact = async (id: string) => {
    setError('');
    setToast('');
    setRemovingId(id);
    const res = await removeTrustedContact(id);
    setRemovingId(null);
    if (res.success) {
      const next = contacts.filter((c) => c.id !== id);
      setContacts(next);
      updateCurrentUser({ trustedContacts: next });
      setToast('Trusted contact removed.');
    } else {
      setError(res.error || 'Failed to remove trusted contact.');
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

      {isPatient && (
        <div id="trusted-contacts" className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4 scroll-mt-24">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-blue-600" />
              <span>{t('profile.addTrustedPerson')}</span>
            </h2>
            <p className="text-stone-500 mt-1">{t('profile.trustedPersonExplainer')}</p>
          </div>

          {!contactsLoaded ? (
            <p className="text-stone-500">Loading...</p>
          ) : contacts.length === 0 ? (
            <p className="text-stone-500">You have not added a trusted contact yet.</p>
          ) : (
            <ul className="space-y-2">
              {contacts.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50">
                  <div>
                    <p className="font-semibold text-sm">
                      {c.name}
                      {c.relationship && <span className="text-stone-500 font-normal"> ({c.relationship})</span>}
                    </p>
                    <p className="text-stone-500">{c.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveContact(c.id)}
                    disabled={removingId === c.id}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50"
                    aria-label={`Remove ${c.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {contactsLoaded && contacts.length < MAX_TRUSTED_CONTACTS && (
            <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
              <div>
                <label className="font-semibold block mb-1">Name</label>
                <input type="text" required maxLength={100} value={tcName} onChange={(e) => setTcName(e.target.value)} aria-invalid={!!tcErrors.name} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!tcErrors.name)}`} />
                <FieldError message={tcErrors.name} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Relationship (optional)</label>
                <input type="text" maxLength={60} placeholder="Brother, friend..." value={tcRelationship} onChange={(e) => setTcRelationship(e.target.value)} aria-invalid={!!tcErrors.relationship} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!tcErrors.relationship)}`} />
                <FieldError message={tcErrors.relationship} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Phone Number</label>
                <input type="tel" required inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" value={tcPhone} onChange={(e) => setTcPhone(sanitizePhoneInput(e.target.value))} aria-invalid={!!tcErrors.phone} className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!tcErrors.phone)}`} />
                <FieldError message={tcErrors.phone} />
              </div>
              <div className="sm:col-span-3">
                <button type="submit" disabled={savingContact} className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  <span>{savingContact ? 'Saving...' : 'Add Trusted Contact'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <MyDataCard />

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
