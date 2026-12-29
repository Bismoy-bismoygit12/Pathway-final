'use client';

import React, { useEffect, useState } from 'react';
import { Upload, User } from '@/lib/icons';
import { api, resolveMediaUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FieldError, errorRing } from '../common/FieldError';
import { doctorProfileSchema, sanitizePhoneInput, validateForm, type FieldErrors } from '../../lib/validation';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_MB = 10;

interface DoctorProfileFormProps {
  /** Row returned by GET /doctor/me/profile. */
  profile: any;
  onSaved: (message: string) => void;
  onPhotoChanged: (url: string) => void;
}

export const DoctorProfileForm: React.FC<DoctorProfileFormProps> = ({ profile, onSaved, onPhotoChanged }) => {
  const { updateCurrentUser } = useAuth();
  const [form, setForm] = useState({
    fullName: profile.full_name || '',
    phone: profile.phone || '',
    hospital: profile.hospital || '',
    designation: profile.designation || '',
    subSpecialization: profile.sub_specialization || '',
    city: profile.city || '',
    address: profile.address || '',
    languages: profile.languages || '',
    experienceYears: String(profile.experience_years ?? 0),
    fee: String(profile.consultation_fee ?? 0),
    bio: profile.bio || '',
  });
  const [consultationType, setConsultationType] = useState<string>(profile.consultation_type || 'both');
  const [specialties, setSpecialties] = useState<string[]>(profile.specialties || []);
  const [specialtyOptions, setSpecialtyOptions] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoSaved, setPhotoSaved] = useState(false);

  useEffect(() => {
    api.get('/doctors/specialties').then((res) => {
      if (res.success && Array.isArray(res.data?.specialties)) {
        setSpecialtyOptions(res.data.specialties.map((s: { name: string }) => s.name));
      }
    });
  }, []);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoSaved(false);
    setPhotoError('');
    if (!PHOTO_TYPES.includes(file.type)) {
      setPhotoError('Please choose a JPG, PNG or WebP photo.');
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoError(`Photo must be smaller than ${MAX_PHOTO_MB} MB.`);
      return;
    }
    const fd = new FormData();
    fd.append('photo', file);
    setUploadingPhoto(true);
    const res = await api.post('/doctor/me/photo', fd, { timeoutMs: 60000 });
    setUploadingPhoto(false);
    if (res.success && res.data?.profile_image) {
      onPhotoChanged(res.data.profile_image);
      updateCurrentUser({ customAvatarUrl: res.data.profile_image });
      setPhotoSaved(true);
    } else {
      setPhotoError(res.error || 'Failed to upload photo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    const check = validateForm(doctorProfileSchema, form);
    if (!check.ok) {
      setErrors(check.errors);
      setSaveError(check.firstError);
      return;
    }
    setErrors({});
    const d = check.data;
    setSaving(true);
    const res = await api.patch('/doctor/me/profile', {
      full_name: d.fullName,
      phone: d.phone,
      hospital: d.hospital,
      designation: d.designation,
      sub_specialization: d.subSpecialization,
      city: d.city,
      address: d.address,
      languages: d.languages,
      experience_years: d.experienceYears,
      consultation_fee: d.fee,
      consultation_type: consultationType,
      specialties,
      bio: d.bio,
    });
    setSaving(false);
    if (res.success) {
      updateCurrentUser({ fullName: d.fullName, name: d.fullName, phone: d.phone || undefined, city: d.city || undefined });
      onSaved('Professional profile updated.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setSaveError(res.error || 'Failed to update profile.');
    }
  };

  const input = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`doctor-${key}`} className="font-semibold block mb-1">{label}</label>
      <input
        id={`doctor-${key}`}
        type="text"
        value={form[key]}
        onChange={(e) =>
          setForm((prev) => ({ ...prev, [key]: key === 'phone' ? sanitizePhoneInput(e.target.value) : e.target.value }))
        }
        aria-invalid={!!errors[key]}
        className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!errors[key])}`}
        {...props}
      />
      <FieldError message={errors[key]} />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4">
      <h2 className="font-bold text-base">Update Professional Profile</h2>

      <div className="flex items-center gap-4">
        {profile.profile_image ? (
          <img
            src={resolveMediaUrl(profile.profile_image)}
            alt="Your profile photo"
            className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">
            <User className="w-8 h-8" />
          </div>
        )}
        <div className="space-y-1.5">
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white font-semibold cursor-pointer focus-within:ring-2 focus-within:ring-blue-400">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingPhoto ? 'Uploading...' : profile.profile_image ? 'Change Photo' : 'Upload Photo'}</span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              disabled={uploadingPhoto}
              onChange={handlePhotoChange}
              className="sr-only"
            />
          </label>
          <p className="text-[11px] text-slate-500">JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB. Patients see this photo.</p>
          {photoSaved && <p role="status" className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Profile photo updated.</p>}
          <FieldError message={photoError} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {input('fullName', 'Full Name', { required: true, maxLength: 100 })}
        {input('phone', 'Phone Number', { type: 'tel', inputMode: 'numeric', maxLength: 11, placeholder: '01XXXXXXXXX' })}
        {input('hospital', 'Hospital / Clinic', { required: true, maxLength: 190 })}
        {input('designation', 'Designation', { maxLength: 150 })}
        {input('subSpecialization', 'Sub-Specialization', { maxLength: 150 })}
        {input('languages', 'Languages', { maxLength: 255 })}
        {input('city', 'City', { maxLength: 100 })}
        {input('address', 'Chamber Address', { maxLength: 255 })}
        {input('experienceYears', 'Experience (Years)', { type: 'number', min: 0, max: 70 })}
        {input('fee', 'Consultation Fee (BDT)', { type: 'number', min: 0 })}
        <div>
          <label htmlFor="doctor-consultationType" className="font-semibold block mb-1">Consultation Modes</label>
          <select
            id="doctor-consultationType"
            value={consultationType}
            onChange={(e) => setConsultationType(e.target.value)}
            className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="both">Both Online & In-Person</option>
            <option value="online">Online Only</option>
            <option value="in_person">In-Person Only</option>
          </select>
        </div>
      </div>

      {specialtyOptions.length > 0 && (
        <div>
          <span className="font-semibold block mb-1.5">Specializations</span>
          <div className="flex flex-wrap gap-2">
            {specialtyOptions.map((name) => {
              const active = specialties.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSpecialties((prev) => (active ? prev.filter((s) => s !== name) : [...prev, name]))}
                  className={`px-3 py-1.5 rounded-full font-medium transition ${
                    active ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="doctor-bio" className="font-semibold block mb-1">Biography</label>
        <textarea
          id="doctor-bio"
          rows={4}
          maxLength={3000}
          value={form.bio}
          onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
          aria-invalid={!!errors.bio}
          className={`w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900${errorRing(!!errors.bio)}`}
        />
        <FieldError message={errors.bio} />
      </div>

      <p className="text-[11px] text-slate-500">
        Your registration number and medical degree are verified by our admin team. Contact support to change them.
      </p>
      <FieldError message={saveError} />
      <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold disabled:opacity-60">
        {saving ? 'Saving...' : 'Save Profile Changes'}
      </button>
    </form>
  );
};
