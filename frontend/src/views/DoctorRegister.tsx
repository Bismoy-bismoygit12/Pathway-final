'use client';

import React, { useState, useEffect } from 'react';
import { Link } from '@/lib/router';
import { Stethoscope, Upload, AlertCircle, MailCheck, ArrowRight } from '@/lib/icons';
import { registerDoctorAccount, fetchEmailVerificationConfig } from '../services/auth';
import { api } from '../services/api';
import { FieldError } from '../components/common/FieldError';
import { doctorRegisterSchema, sanitizePhoneInput, validateForm, type FieldErrors } from '../lib/validation';

export const DoctorRegister: React.FC = () => {
  const [specialtiesList, setSpecialtiesList] = useState<{ id: number; name: string }[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('male');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [licenseNumber, setLicenseNumber] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [subSpec, setSubSpec] = useState('');
  const [hospital, setHospital] = useState('');
  const [designation, setDesignation] = useState('Consultant Psychiatrist');
  const [experienceYears, setExperienceYears] = useState('5');
  const [fee, setFee] = useState('1500');
  const [consultType, setConsultType] = useState('both');
  const [languages, setLanguages] = useState('English, Bengali');
  const [bio, setBio] = useState('');

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [regCertFile, setRegCertFile] = useState<File | null>(null);
  const [degreeFile, setDegreeFile] = useState<File | null>(null);
  const [otherDocFile, setOtherDocFile] = useState<File | null>(null);

  const [emailVerificationRequired, setEmailVerificationRequired] = useState(true);
  const [submittedRequiresVerification, setSubmittedRequiresVerification] = useState(true);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    api.get('/doctors/specialties').then((res) => {
      if (res.success && Array.isArray(res.data?.specialties)) {
        setSpecialtiesList(res.data.specialties);
      }
    });
    fetchEmailVerificationConfig().then((required) => {
      setEmailVerificationRequired(required);
    });
  }, []);

  const toggleSpecialty = (name: string) => {
    setSelectedSpecialties((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const check = validateForm(doctorRegisterSchema, {
      fullName, email, phone, password, confirmPassword, licenseNumber, qualifications,
      hospital, designation, city, bio, experienceYears, fee,
    });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setErrorMsg(check.firstError);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setFieldErrors({});
    if (!regCertFile || !degreeFile) {
      setErrorMsg('Please upload both your Medical Registration Certificate and Medical Degree Certificate.');
      return;
    }

    const fd = new FormData();
    fd.append('full_name', fullName.trim());
    fd.append('email', email.trim().toLowerCase());
    fd.append('phone', check.data.phone);
    fd.append('date_of_birth', dob);
    fd.append('gender', gender);
    fd.append('address', address.trim());
    fd.append('city', city.trim());
    fd.append('password', password);
    fd.append('password_confirm', confirmPassword);
    fd.append('license_number', licenseNumber.trim());
    fd.append('qualifications', qualifications.trim());
    fd.append('sub_specialization', subSpec.trim());
    fd.append('hospital', hospital.trim());
    fd.append('designation', designation.trim());
    fd.append('experience_years', experienceYears);
    fd.append('consultation_fee', fee);
    fd.append('consultation_type', consultType);
    fd.append('languages', languages.trim());
    fd.append('bio', bio.trim());
    fd.append('specialties', JSON.stringify(selectedSpecialties));

    if (photoFile) fd.append('profile_photo', photoFile);
    fd.append('registration_certificate', regCertFile);
    fd.append('degree_certificate', degreeFile);
    if (otherDocFile) fd.append('other_documents', otherDocFile);

    setLoading(true);
    const res = await registerDoctorAccount(fd);
    setLoading(false);

    if (res.success) {
      const reqVerify = res.data?.requiresEmailVerification !== false && emailVerificationRequired;
      setSubmittedRequiresVerification(reqVerify);
      setSubmittedEmail(String(res.data?.email || fd.get('email') || '').toLowerCase());
      setSubmittedMsg(
        res.data?.message ||
          (reqVerify
            ? 'Doctor application submitted! Please verify your email address, and wait for Super Admin approval.'
            : 'Doctor application submitted! Your account is awaiting Super Admin review and approval.')
      );
    } else {
      setErrorMsg(res.error || 'Doctor registration failed.');
    }
  };

  if (submittedMsg) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-8 text-center space-y-5 shadow-lg">
          <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 mx-auto flex items-center justify-center">
            <MailCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold">Application Submitted</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{submittedMsg}</p>
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 text-xs text-amber-900 dark:text-amber-200 text-left">
            <strong>{submittedRequiresVerification ? 'Two-Step Verification:' : 'Next Step — Admin Approval:'}</strong>
            <ol className="list-decimal pl-5 mt-1 space-y-1">
              {submittedRequiresVerification && (
                <li>Enter the 6-digit verification code sent to your email.</li>
              )}
              <li>Wait for Super Admin review of your BMDC registration and medical degree certificates.</li>
            </ol>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {submittedRequiresVerification && (
              <Link
                to={`/verify-email?email=${encodeURIComponent(submittedEmail)}`}
                className="inline-block px-6 py-3 rounded-2xl bg-blue-700 text-white text-xs font-semibold"
              >
                Enter Verification Code
              </Link>
            )}
            <Link
              to="/login"
              className={submittedRequiresVerification
                ? 'inline-block px-6 py-3 rounded-2xl border border-slate-300 text-xs font-semibold'
                : 'inline-block px-6 py-3 rounded-2xl bg-blue-700 text-white text-xs font-semibold'}
            >
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-9 shadow-lg space-y-6">
        <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider">
            <Stethoscope className="w-4 h-4" />
            <span>Medical Professional Onboarding</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Doctor Registration & Verification Application
          </h1>
          <p className="text-xs text-slate-500">
            All supporting certificates are stored privately for Super Admin review and are never exposed publicly.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">1. Basic Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold block mb-1">Full Name *</label>
                <input aria-invalid={!!fieldErrors.fullName} required type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Dr. Full Name" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.fullName} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Email Address *</label>
                <input aria-invalid={!!fieldErrors.email} required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="doctor@hospital.org" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.email} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Phone Number *</label>
                <input aria-invalid={!!fieldErrors.phone} inputMode="numeric" maxLength={11} required type="tel" value={phone} onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))} placeholder="017XXXXXXXX" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.phone} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Date of Birth</label>
                <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Gender</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">City *</label>
                <input aria-invalid={!!fieldErrors.city} required type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.city} />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold block mb-1">Clinic / Chamber Address</label>
                <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Chamber address" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Profile Photograph (JPG/PNG/WebP)</label>
                <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} className="w-full p-2 rounded-xl border dark:border-slate-700" />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">2. Professional Credentials</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold block mb-1">BMDC / Medical Registration Number *</label>
                <input aria-invalid={!!fieldErrors.licenseNumber} required type="text" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="e.g. BMDC-A-54321" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.licenseNumber} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Medical Degree & Qualifications *</label>
                <input aria-invalid={!!fieldErrors.qualifications} required type="text" value={qualifications} onChange={(e) => setQualifications(e.target.value)} placeholder="e.g. MBBS, FCPS (Psychiatry)" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.qualifications} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Hospital / Clinic Affiliation *</label>
                <input aria-invalid={!!fieldErrors.hospital} required type="text" value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder="Hospital or Clinic name" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.hospital} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Designation</label>
                <input aria-invalid={!!fieldErrors.designation} type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.designation} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Sub-Specialization</label>
                <input type="text" value={subSpec} onChange={(e) => setSubSpec(e.target.value)} placeholder="e.g. Addiction Psychiatry" className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Languages</label>
                <input type="text" value={languages} onChange={(e) => setLanguages(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Experience (Years)</label>
                <input aria-invalid={!!fieldErrors.experienceYears} type="number" min={0} value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.experienceYears} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Consultation Fee (BDT)</label>
                <input aria-invalid={!!fieldErrors.fee} type="number" min={0} value={fee} onChange={(e) => setFee(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.fee} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Consultation Modes</label>
                <select value={consultType} onChange={(e) => setConsultType(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                  <option value="both">Both Online & In-Person</option>
                  <option value="online">Online Only</option>
                  <option value="in_person">In-Person Only</option>
                </select>
              </div>
            </div>

            {specialtiesList.length > 0 && (
              <div>
                <label className="font-semibold block mb-1.5">Specializations</label>
                <div className="flex flex-wrap gap-2">
                  {specialtiesList.map((s) => {
                    const active = selectedSpecialties.includes(s.name);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleSpecialty(s.name)}
                        className={`px-3 py-1.5 rounded-full font-medium transition ${
                          active ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="font-semibold block mb-1">Professional Biography</label>
              <textarea aria-invalid={!!fieldErrors.bio} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Describe your clinical background and recovery approach..." className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              <FieldError message={fieldErrors.bio} />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>3. Supporting Documents (Private, PDF/JPG/PNG max 10MB)</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold block mb-1">BMDC / Medical Registration Certificate *</label>
                <input required type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setRegCertFile(e.target.files?.[0] || null)} className="w-full p-2 rounded-xl border dark:border-slate-700" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Medical Degree Certificate *</label>
                <input required type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setDegreeFile(e.target.files?.[0] || null)} className="w-full p-2 rounded-xl border dark:border-slate-700" />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold block mb-1">Additional Professional Certificate (Optional)</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setOtherDocFile(e.target.files?.[0] || null)} className="w-full p-2 rounded-xl border dark:border-slate-700" />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">4. Account Password</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold block mb-1">Password (min 8 chars) *</label>
                <input aria-invalid={!!fieldErrors.password} required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.password} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Confirm Password *</label>
                <input aria-invalid={!!fieldErrors.confirmPassword} required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <FieldError message={fieldErrors.confirmPassword} />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <span>{loading ? 'Submitting Application...' : 'Submit Doctor Application'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
