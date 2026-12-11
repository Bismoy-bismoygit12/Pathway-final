import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  FileText,
  User,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Eye,
  Plus,
  Trash2,
  Video
} from 'lucide-react';
import { api, getApiBaseUrl, getAuthToken } from '../services/api';
import { FieldError } from '../components/common/FieldError';
import { doctorProfileSchema, validateForm, type FieldErrors } from '../lib/validation';

const DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

export const DoctorDashboard: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialTab = (searchParams.get('tab') as any) || 'appointments';
  const [activeTab, setActiveTab] = useState<'appointments' | 'availability' | 'profile'>(initialTab);

  const [profile, setProfile] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [availability, setAvailability] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Patient detail drawer
  const [selectedPatientData, setSelectedPatientData] = useState<any>(null);

  // Availability form state
  const [slotsDraft, setSlotsDraft] = useState<any[]>([]);
  // Profile edit state
  const [bioDraft, setBioDraft] = useState('');
  const [hospitalDraft, setHospitalDraft] = useState('');
  const [feeDraft, setFeeDraft] = useState('1500');
  const [cityDraft, setCityDraft] = useState('');
  const [docUploadTitle, setDocUploadTitle] = useState('');
  const [docUploadFile, setDocUploadFile] = useState<File | null>(null);

  const loadDoctorPortal = async () => {
    setLoading(true);
    const profRes = await api.get('/doctor/me/profile');
    if (profRes.success && profRes.data?.profile) {
      const p = profRes.data.profile;
      setProfile(p);
      setDocuments(profRes.data.documents || []);
      setAvailability(profRes.data.availability || []);
      setSlotsDraft(profRes.data.availability || []);
      setBioDraft(p.bio || '');
      setHospitalDraft(p.hospital || '');
      setFeeDraft(String(p.consultation_fee || 1500));
      setCityDraft(p.city || '');

      if (p.approval_status === 'approved') {
        const aptRes = await api.get('/doctor/me/appointments');
        if (aptRes.success && Array.isArray(aptRes.data?.appointments)) {
          setAppointments(aptRes.data.appointments);
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDoctorPortal();
  }, []);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleAppointmentAction = async (aptId: number, status: string, note?: string) => {
    setErrorMsg('');
    const res = await api.patch(`/doctor/me/appointments/${aptId}/status`, {
      status,
      doctor_note: note,
    });
    if (res.success) {
      showToast(`Appointment updated to ${status}.`);
      loadDoctorPortal();
    } else {
      setErrorMsg(res.error || 'Failed to update appointment.');
    }
  };

  const handleOpenPatientRecord = async (patientId: number) => {
    setErrorMsg('');
    const res = await api.get(`/doctor/me/patients/${patientId}`);
    if (res.success) {
      setSelectedPatientData(res.data);
    } else {
      setErrorMsg(res.error || 'Not authorized to view patient.');
    }
  };

  const handleSaveAvailability = async () => {
    setErrorMsg('');
    const res = await api.put('/doctor/me/availability', { slots: slotsDraft });
    if (res.success) {
      showToast('Availability schedule saved to database.');
      loadDoctorPortal();
    } else {
      setErrorMsg(res.error || 'Failed to save availability.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const check = validateForm(doctorProfileSchema, { city: cityDraft, hospital: hospitalDraft, bio: bioDraft, fee: feeDraft });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setErrorMsg(check.firstError);
      return;
    }
    setFieldErrors({});
    const res = await api.patch('/doctor/me/profile', {
      bio: bioDraft,
      hospital: hospitalDraft,
      consultation_fee: Number(feeDraft),
      city: cityDraft,
    });
    if (res.success) {
      showToast('Professional profile updated.');
      loadDoctorPortal();
    } else {
      setErrorMsg(res.error || 'Failed to update profile.');
    }
  };

  const handleUploadCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docUploadFile) return;
    const fd = new FormData();
    fd.append('title', docUploadTitle || docUploadFile.name);
    fd.append('document_type', 'other');
    fd.append('file', docUploadFile);
    const res = await api.post('/doctor/me/documents', fd);
    if (res.success) {
      setDocUploadTitle('');
      setDocUploadFile(null);
      showToast('Credential uploaded privately.');
      loadDoctorPortal();
    } else {
      setErrorMsg(res.error || 'Upload failed.');
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-500">Loading Doctor Dashboard...</div>;
  }

  if (!profile) {
    return <div className="py-20 text-center text-xs text-rose-600">Doctor profile not found.</div>;
  }

  const isApproved = profile.approval_status === 'approved';
  const token = getAuthToken();

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Approval Status Banner */}
      <div
        className={`rounded-3xl p-6 border ${
          isApproved
            ? 'bg-blue-700 text-white border-blue-800'
            : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 text-amber-900 dark:text-amber-200'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
              Account Status: {profile.approval_status}
            </span>
            <h1 className="text-2xl font-extrabold mt-1">{profile.full_name}</h1>
            <p className="text-xs opacity-90 mt-1">
              {profile.qualifications} &bull; {profile.license_number} &bull; {profile.hospital}
            </p>
            {!isApproved && (
              <p className="text-xs mt-2 font-medium">
                {profile.approval_status === 'pending'
                  ? 'Your medical credentials are awaiting Super Admin verification. Public listing and patient appointments activate upon approval.'
                  : `Your account is currently ${profile.approval_status}. ${profile.review_notes || ''}`}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-semibold w-fit">
        <button
          onClick={() => setActiveTab('appointments')}
          className={`px-4 py-2 rounded-xl flex items-center gap-1.5 ${
            activeTab === 'appointments' ? 'bg-white dark:bg-slate-800 text-blue-700 shadow-xs' : 'text-slate-500'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Appointments ({appointments.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('availability')}
          className={`px-4 py-2 rounded-xl flex items-center gap-1.5 ${
            activeTab === 'availability' ? 'bg-white dark:bg-slate-800 text-blue-700 shadow-xs' : 'text-slate-500'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Availability ({availability.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 rounded-xl flex items-center gap-1.5 ${
            activeTab === 'profile' ? 'bg-white dark:bg-slate-800 text-blue-700 shadow-xs' : 'text-slate-500'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Profile & Credentials</span>
        </button>
      </div>

      {/* TAB 1: Appointments */}
      {activeTab === 'appointments' && (
        <div className="space-y-4">
          {!isApproved ? (
            <div className="bg-white dark:bg-slate-900 border rounded-3xl p-8 text-center text-xs text-slate-500">
              Assigned patient appointments will appear here once your professional verification is approved.
            </div>
          ) : appointments.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border rounded-3xl p-8 text-center text-xs text-slate-500">
              No appointments scheduled with you yet.
            </div>
          ) : (
            appointments.map((apt) => (
              <div
                key={apt.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{apt.patientName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold uppercase text-[10px]">
                      {apt.status}
                    </span>
                  </div>
                  <div className="text-slate-500">
                    {new Date(apt.scheduled_at).toLocaleString()} &bull; {apt.consultation_mode} &bull; ৳{apt.feeBDT}
                  </div>
                  {apt.concerns && <p className="text-slate-600 dark:text-slate-300">Concerns: {apt.concerns}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleOpenPatientRecord(apt.patient_id)}
                    className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 font-semibold flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Authorized Patient Record</span>
                  </button>
                  {(apt.status === 'requested' || apt.status === 'pending') && (
                    <>
                      <button
                        onClick={() => handleAppointmentAction(apt.id, 'confirmed')}
                        className="px-3 py-1.5 rounded-xl bg-blue-700 text-white font-semibold"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => handleAppointmentAction(apt.id, 'rejected')}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-semibold"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {apt.consultation_mode === 'online' &&
                    ['requested', 'pending', 'confirmed'].includes(apt.status) && (
                      <button
                        onClick={() => navigate(`/video-call/apt-${apt.id}`)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-semibold flex items-center gap-1"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Join video call</span>
                      </button>
                    )}
                  {apt.status === 'confirmed' && (
                    <button
                      onClick={() => handleAppointmentAction(apt.id, 'completed')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: Availability */}
      {activeTab === 'availability' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base">Weekly Consultation Availability</h2>
              <p className="text-slate-500">Changes persist directly in MySQL for patient booking.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSlotsDraft((prev) => [
                  ...prev,
                  { day_of_week: 'monday', start_time: '17:00', end_time: '20:00', slot_duration_minutes: 30, consultation_mode: 'both', is_available: 1 },
                ])
              }
              className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Slot</span>
            </button>
          </div>

          <div className="space-y-3">
            {slotsDraft.map((slot, idx) => (
              <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
                <select
                  value={slot.day_of_week}
                  onChange={(e) => {
                    const next = [...slotsDraft];
                    next[idx] = { ...slot, day_of_week: e.target.value };
                    setSlotsDraft(next);
                  }}
                  className="p-2 rounded-xl border"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <input
                  type="time"
                  value={slot.start_time}
                  onChange={(e) => {
                    const next = [...slotsDraft];
                    next[idx] = { ...slot, start_time: e.target.value };
                    setSlotsDraft(next);
                  }}
                  className="p-2 rounded-xl border"
                />
                <input
                  type="time"
                  value={slot.end_time}
                  onChange={(e) => {
                    const next = [...slotsDraft];
                    next[idx] = { ...slot, end_time: e.target.value };
                    setSlotsDraft(next);
                  }}
                  className="p-2 rounded-xl border"
                />
                <select
                  value={slot.consultation_mode}
                  onChange={(e) => {
                    const next = [...slotsDraft];
                    next[idx] = { ...slot, consultation_mode: e.target.value };
                    setSlotsDraft(next);
                  }}
                  className="p-2 rounded-xl border"
                >
                  <option value="both">Both</option>
                  <option value="online">Online</option>
                  <option value="in_person">In Person</option>
                </select>
                <input
                  type="number"
                  min={15}
                  max={120}
                  value={slot.slot_duration_minutes}
                  onChange={(e) => {
                    const next = [...slotsDraft];
                    next[idx] = { ...slot, slot_duration_minutes: Number(e.target.value) };
                    setSlotsDraft(next);
                  }}
                  className="p-2 rounded-xl border"
                  placeholder="Mins"
                />
                <button
                  type="button"
                  onClick={() => setSlotsDraft((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl justify-self-end"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={!isApproved}
            onClick={handleSaveAvailability}
            className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold disabled:opacity-40"
          >
            Save Availability Schedule
          </button>
        </div>
      )}

      {/* TAB 3: Profile & Credentials */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4">
            <h2 className="font-bold text-base">Update Professional Profile</h2>
            <div>
              <label className="font-semibold block mb-1">Hospital / Clinic</label>
              <input aria-invalid={!!fieldErrors.hospital} type="text" value={hospitalDraft} onChange={(e) => setHospitalDraft(e.target.value)} className="w-full p-2.5 rounded-xl border" />
              <FieldError message={fieldErrors.hospital} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">City</label>
                <input aria-invalid={!!fieldErrors.city} type="text" value={cityDraft} onChange={(e) => setCityDraft(e.target.value)} className="w-full p-2.5 rounded-xl border" />
                <FieldError message={fieldErrors.city} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Consultation Fee (BDT)</label>
                <input aria-invalid={!!fieldErrors.fee} type="number" min={0} value={feeDraft} onChange={(e) => setFeeDraft(e.target.value)} className="w-full p-2.5 rounded-xl border" />
                <FieldError message={fieldErrors.fee} />
              </div>
            </div>
            <div>
              <label className="font-semibold block mb-1">Biography</label>
              <textarea aria-invalid={!!fieldErrors.bio} rows={4} value={bioDraft} onChange={(e) => setBioDraft(e.target.value)} className="w-full p-2.5 rounded-xl border" />
              <FieldError message={fieldErrors.bio} />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
              Save Profile Changes
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4">
            <h2 className="font-bold text-base">Submitted Verification Documents ({documents.length})</h2>
            <div className="space-y-2">
              {documents.map((d) => (
                <div key={d.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{d.title}</div>
                    <div className="text-[11px] text-slate-400">{d.document_type}</div>
                  </div>
                  <FileText className="w-4 h-4 text-blue-600" />
                </div>
              ))}
            </div>

            <form onSubmit={handleUploadCredential} className="pt-3 border-t space-y-3">
              <div className="font-semibold">Upload Additional Supporting Document</div>
              <input
                type="text"
                placeholder="Document title"
                value={docUploadTitle}
                onChange={(e) => setDocUploadTitle(e.target.value)}
                className="w-full p-2.5 rounded-xl border"
              />
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setDocUploadFile(e.target.files?.[0] || null)} className="w-full p-2 rounded-xl border" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Privately</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Authorized Patient Detail Modal */}
      {selectedPatientData && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 space-y-4 border max-h-[85vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base">Authorized Patient Record: {selectedPatientData.patient?.full_name}</h3>
              <button onClick={() => setSelectedPatientData(null)} className="font-semibold text-slate-500">Close</button>
            </div>
            <div>
              <h4 className="font-bold uppercase text-[11px] text-slate-400 mb-2">Shared Medical Reports</h4>
              {(selectedPatientData.sharedReports || []).length === 0 ? (
                <p className="text-slate-500">This patient has not shared any medical reports with you.</p>
              ) : (
                <div className="space-y-2">
                  {selectedPatientData.sharedReports.map((rep: any) => (
                    <div key={rep.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{rep.report_title}</div>
                        <div className="text-[11px] text-slate-400">{rep.file_name}</div>
                      </div>
                      <a
                        href={`${getApiBaseUrl()}/doctor/me/reports/${rep.id}/file${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
                      >
                        View
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {selectedPatientData.progressSummary ? (
              <div>
                <h4 className="font-bold uppercase text-[11px] text-slate-400 mb-2">Consented Progress Summary</h4>
                <p>Goals Completed: {selectedPatientData.progressSummary.goalsCompleted} / {selectedPatientData.progressSummary.goalsAssigned}</p>
              </div>
            ) : (
              <p className="text-slate-400">Patient did not consent to share daily progress metrics.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
