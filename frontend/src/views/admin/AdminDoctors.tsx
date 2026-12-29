'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Eye, CheckCircle2, XCircle, PauseCircle, Trash2, Clock } from '@/lib/icons';
import { api, getApiBaseUrl, getAuthToken } from '../../services/api';
import { FieldError } from '../../components/common/FieldError';
import { adminDoctorSchema, sanitizePhoneInput, validateForm, type FieldErrors } from '../../lib/validation';

const DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

export const AdminDoctors: React.FC = () => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [docErrors, setDocErrors] = useState<FieldErrors>({});

  const [detailData, setDetailData] = useState<any>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [availSlots, setAvailSlots] = useState<any[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newDoc, setNewDoc] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    license_number: '',
    qualifications: 'MBBS, FCPS (Psychiatry)',
    hospital: '',
    city: 'Dhaka',
    experience_years: '5',
    consultation_fee: '1500',
    bio: '',
  });

  const loadDoctors = async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({ status: statusFilter, search });
    const res = await api.get(`/admin/doctors?${qs.toString()}`);
    if (res.success && Array.isArray(res.data?.doctors)) {
      setDoctors(res.data.doctors);
    } else {
      setError(res.error || 'Failed to load doctors.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDoctors();
  }, [statusFilter]);

  const openDetail = async (id: number) => {
    setError('');
    const res = await api.get(`/admin/doctors/${id}`);
    if (res.success) {
      setDetailData(res.data);
      setReviewNotes(res.data.doctor?.review_notes || '');
      setAvailSlots(res.data.availability || []);
    } else {
      setError(res.error || 'Failed to load doctor details.');
    }
  };

  const handleReview = async (id: number, approval_status: string) => {
    setError('');
    const res = await api.patch(`/admin/doctors/${id}/review`, {
      approval_status,
      review_notes: reviewNotes,
    });
    if (res.success) {
      setFeedback(`Doctor status updated to ${approval_status}.`);
      loadDoctors();
      openDetail(id);
    } else {
      setError(res.error || 'Failed to update status.');
    }
  };

  const handleSaveAvailability = async (id: number) => {
    setError('');
    for (const slot of availSlots) {
      if (!slot.start_time || !slot.end_time || String(slot.start_time).slice(0, 5) >= String(slot.end_time).slice(0, 5)) {
        setError('Each availability slot must have an end time later than the start time.');
        return;
      }
    }
    const res = await api.put(`/admin/doctors/${id}/availability`, { slots: availSlots });
    if (res.success) {
      setFeedback('Doctor availability saved in MySQL.');
      openDetail(id);
    } else {
      setError(res.error || 'Failed to save availability.');
    }
  };

  const handleDeleteOrArchive = async (id: number, name: string) => {
    if (!window.confirm(`Archive or remove "${name}"?`)) return;
    setError('');
    const res = await api.delete(`/admin/doctors/${id}`);
    if (res.success) {
      setFeedback(res.data?.message || 'Doctor updated.');
      setDetailData(null);
      loadDoctors();
    } else {
      setError(res.error || 'Failed to remove doctor.');
    }
  };

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const check = validateForm(adminDoctorSchema, {
      fullName: newDoc.full_name,
      email: newDoc.email,
      phone: newDoc.phone.trim(),
      password: newDoc.password,
      licenseNumber: newDoc.license_number,
      experienceYears: newDoc.experience_years,
      fee: newDoc.consultation_fee,
    });
    if (!check.ok) {
      setDocErrors(check.errors);
      return;
    }
    setDocErrors({});
    const res = await api.post('/admin/doctors', {
      ...newDoc,
      phone: check.data.phone,
      experience_years: Number(newDoc.experience_years),
      consultation_fee: Number(newDoc.consultation_fee),
    });
    if (res.success) {
      setShowCreateModal(false);
      setFeedback('Doctor created successfully.');
      setNewDoc({
        full_name: '', email: '', phone: '', password: '', license_number: '',
        qualifications: 'MBBS, FCPS (Psychiatry)', hospital: '', city: 'Dhaka',
        experience_years: '5', consultation_fee: '1500', bio: '',
      });
      loadDoctors();
    } else {
      setDocErrors({ _: res.error || 'Failed to create doctor.' });
      setError(res.error || 'Failed to create doctor.');
    }
  };

  const token = getAuthToken();

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Doctor Management & Verification</h1>
          <p className="text-slate-500">Review credentials, approve/reject/suspend accounts, and manage schedules.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 rounded-xl bg-blue-700 text-white font-semibold flex items-center gap-1.5 w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Create Doctor Account</span>
        </button>
      </div>

      {feedback && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">{feedback}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">{error}</div>}

      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadDoctors()}
          placeholder="Search name, email, BMDC license, hospital..."
          className="flex-1 min-w-[220px] p-2.5 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-800"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-800"
        >
          <option value="all">All Approval Statuses</option>
          <option value="pending">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
          <option value="archived">Archived (removed)</option>
        </select>
        <button onClick={loadDoctors} className="px-4 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
          Filter
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="rtable w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="p-3">Doctor</th>
              <th className="p-3">License & Qualifications</th>
              <th className="p-3">Email</th>
              <th className="p-3">Approval</th>
              <th className="p-3">Docs</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">Loading doctors...</td></tr>
            ) : doctors.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">No doctors found.</td></tr>
            ) : (
              doctors.map((d) => (
                <tr key={d.id}>
                  <td className="p-3">
                    <div className="font-bold">{d.full_name}</div>
                    <div className="text-slate-500">{d.hospital}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-semibold">{d.license_number}</div>
                    <div className="text-slate-500">{d.qualifications}</div>
                  </td>
                  <td className="p-3">{d.email_verified ? 'Verified' : 'Unverified'}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold uppercase text-[10px]">
                      {statusFilter === 'archived' ? 'archived' : d.approval_status}
                    </span>
                  </td>
                  <td className="p-3">{d.documentCount}</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => openDetail(d.id)}
                      className="px-3 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Review & Manage</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Doctor Detail & Verification Modal */}
      {detailData && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-6 space-y-5 border max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-lg">{detailData.doctor?.full_name}</h3>
                <p className="text-slate-500">
                  {detailData.doctor?.license_number} &bull; Status: <strong className="uppercase">{detailData.doctor?.approval_status}</strong>
                </p>
              </div>
              <button onClick={() => setDetailData(null)} className="font-semibold text-slate-500">Close</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
              <div><strong>Email:</strong> {detailData.doctor?.email} ({detailData.doctor?.email_verified ? 'Verified' : 'Unverified'})</div>
              <div><strong>Hospital:</strong> {detailData.doctor?.hospital}</div>
              <div><strong>Qualifications:</strong> {detailData.doctor?.qualifications}</div>
              <div><strong>Fee / Experience:</strong> ৳{detailData.doctor?.consultation_fee} / {detailData.doctor?.experience_years} yrs</div>
            </div>

            <div>
              <h4 className="font-bold uppercase text-[11px] text-slate-400 mb-2">Submitted Verification Documents</h4>
              {(detailData.documents || []).length === 0 ? (
                <p className="text-slate-500">No documents uploaded.</p>
              ) : (
                <div className="space-y-2">
                  {detailData.documents.map((doc: any) => (
                    <div key={doc.id} className="p-3 rounded-xl border flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{doc.title}</div>
                        <div className="text-slate-400">{doc.document_type}</div>
                      </div>
                      <a
                        href={`${getApiBaseUrl()}/admin/doctors/${detailData.doctor.id}/documents/${doc.id}/file${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
                      >
                        Inspect File
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t">
              <label className="font-bold block">Verification Decision & Review Notes</label>
              <textarea
                rows={2}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Notes recorded in audit log..."
                className="w-full p-2.5 rounded-xl border dark:border-slate-700"
              />
              <div className="flex flex-wrap gap-2">
                <button onClick={() => handleReview(detailData.doctor.id, 'approved')} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve</span>
                </button>
                <button onClick={() => handleReview(detailData.doctor.id, 'rejected')} className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-semibold inline-flex items-center gap-1">
                  <XCircle className="w-4 h-4" />
                  <span>Reject</span>
                </button>
                <button onClick={() => handleReview(detailData.doctor.id, 'suspended')} className="px-3.5 py-2 rounded-xl bg-amber-600 text-white font-semibold inline-flex items-center gap-1">
                  <PauseCircle className="w-4 h-4" />
                  <span>Suspend</span>
                </button>
                <button onClick={() => handleDeleteOrArchive(detailData.doctor.id, detailData.doctor.full_name)} className="px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 font-semibold inline-flex items-center gap-1 ml-auto">
                  <Trash2 className="w-4 h-4" />
                  <span>Archive / Delete</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <h4 className="font-bold flex items-center gap-1.5"><Clock className="w-4 h-4 text-blue-600" /><span>Weekly Availability</span></h4>
                <button
                  type="button"
                  onClick={() =>
                    setAvailSlots((prev) => [
                      ...prev,
                      { day_of_week: 'monday', start_time: '17:00', end_time: '20:00', slot_duration_minutes: 30, consultation_mode: 'both', is_available: 1 },
                    ])
                  }
                  className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                >
                  + Add Slot
                </button>
              </div>

              {availSlots.map((slot, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                  <select
                    value={slot.day_of_week}
                    onChange={(e) => {
                      const next = [...availSlots];
                      next[idx] = { ...slot, day_of_week: e.target.value };
                      setAvailSlots(next);
                    }}
                    className="p-2 rounded-lg border"
                  >
                    {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input type="time" value={slot.start_time} onChange={(e) => { const n = [...availSlots]; n[idx] = { ...slot, start_time: e.target.value }; setAvailSlots(n); }} className="p-2 rounded-lg border" />
                  <input type="time" value={slot.end_time} onChange={(e) => { const n = [...availSlots]; n[idx] = { ...slot, end_time: e.target.value }; setAvailSlots(n); }} className="p-2 rounded-lg border" />
                  <select value={slot.consultation_mode} onChange={(e) => { const n = [...availSlots]; n[idx] = { ...slot, consultation_mode: e.target.value }; setAvailSlots(n); }} className="p-2 rounded-lg border">
                    <option value="both">Both</option>
                    <option value="online">Online</option>
                    <option value="in_person">In Person</option>
                  </select>
                  <input type="number" min={15} value={slot.slot_duration_minutes} onChange={(e) => { const n = [...availSlots]; n[idx] = { ...slot, slot_duration_minutes: Number(e.target.value) }; setAvailSlots(n); }} className="p-2 rounded-lg border" />
                  <button type="button" onClick={() => setAvailSlots((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-600 font-semibold">Remove</button>
                </div>
              ))}
              <button onClick={() => handleSaveAvailability(detailData.doctor.id)} className="px-4 py-2 rounded-xl bg-blue-700 text-white font-semibold">
                Save Availability to MySQL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Doctor Modal */}
      {showCreateModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <form onSubmit={handleCreateDoctor} className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 space-y-3 border max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-base">Create Authorized Doctor</h3>
              <button type="button" onClick={() => setShowCreateModal(false)}>Close</button>
            </div>
            <input aria-invalid={!!docErrors.fullName} required placeholder="Full Name" value={newDoc.full_name} onChange={(e) => setNewDoc({ ...newDoc, full_name: e.target.value })} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={docErrors.fullName} />
            <input aria-invalid={!!docErrors.email} required type="email" placeholder="Email" value={newDoc.email} onChange={(e) => setNewDoc({ ...newDoc, email: e.target.value })} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={docErrors.email} />
            <input value={newDoc.phone} type="tel" inputMode="numeric" maxLength={11} placeholder="Phone (01XXXXXXXXX)" onChange={(e) => setNewDoc({ ...newDoc, phone: sanitizePhoneInput(e.target.value) })} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={docErrors.phone} />
            <input aria-invalid={!!docErrors.password} required type="password" placeholder="Initial Password (min 8 chars)" value={newDoc.password} onChange={(e) => setNewDoc({ ...newDoc, password: e.target.value })} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={docErrors.password} />
            <input aria-invalid={!!docErrors.licenseNumber} required placeholder="BMDC License Number" value={newDoc.license_number} onChange={(e) => setNewDoc({ ...newDoc, license_number: e.target.value })} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={docErrors.licenseNumber} />
            <input required placeholder="Qualifications" value={newDoc.qualifications} onChange={(e) => setNewDoc({ ...newDoc, qualifications: e.target.value })} className="w-full p-2.5 rounded-xl border" />
            <input required placeholder="Hospital / Clinic" value={newDoc.hospital} onChange={(e) => setNewDoc({ ...newDoc, hospital: e.target.value })} className="w-full p-2.5 rounded-xl border" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="City" value={newDoc.city} onChange={(e) => setNewDoc({ ...newDoc, city: e.target.value })} className="p-2.5 rounded-xl border" />
              <input aria-invalid={!!docErrors.fee} type="number" placeholder="Fee (BDT)" value={newDoc.consultation_fee} onChange={(e) => setNewDoc({ ...newDoc, consultation_fee: e.target.value })} className="p-2.5 rounded-xl border" />
              <FieldError message={docErrors.fee} />
            </div>
            <textarea rows={2} placeholder="Bio" value={newDoc.bio} onChange={(e) => setNewDoc({ ...newDoc, bio: e.target.value })} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={docErrors._} />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-700 text-white font-semibold">Create Doctor</button>
          </form>
        </div>
      )}
    </div>
  );
};
