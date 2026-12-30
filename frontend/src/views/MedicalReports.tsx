'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Upload,
  Trash2,
  Share2,
  Eye,
  AlertCircle,
  CheckCircle2
} from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchReportsFromBackend,
  uploadMedicalReport,
  deleteMedicalReport,
  toggleDoctorReportShare,
  getAuthorizedReportFileUrl
} from '../services/reports';
import { fetchDoctorsFromBackend } from '../services/doctors';
import { Doctor, MedicalReport } from '../types';
import { FieldError } from '../components/common/FieldError';
import { reportSchema, validateForm, type FieldErrors } from '../lib/validation';

export const MedicalReports: React.FC = () => {
  const { t } = useLanguage();
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [reportType, setReportType] = useState('Lab Investigation');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    setLoading(true);
    const [reps, docs] = await Promise.all([fetchReportsFromBackend(), fetchDoctorsFromBackend()]);
    setReports(reps);
    setDoctors(docs);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const check = validateForm(reportSchema, { title, reportType, notes });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setErrorMsg(check.firstError);
      return;
    }
    setFieldErrors({});
    if (!selectedFile) {
      setErrorMsg('Please select a PDF, JPG, or PNG file.');
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setErrorMsg('File size exceeds 10MB limit.');
      return;
    }

    const fd = new FormData();
    fd.append('title', title.trim() || selectedFile.name.replace(/\.[^/.]+$/, ''));
    fd.append('reportType', reportType);
    fd.append('notes', notes.trim());
    fd.append('file', selectedFile);

    setIsUploading(true);
    const res = await uploadMedicalReport(fd);
    setIsUploading(false);

    if (res.success && res.report) {
      setReports((prev) => [res.report!, ...prev]);
      setTitle('');
      setNotes('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSuccessMsg('Medical report uploaded securely.');
    } else {
      setErrorMsg(res.error || 'Failed to upload medical report.');
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await deleteMedicalReport(id);
    if (ok) {
      setReports((prev) => prev.filter((r) => r.id !== id));
    }
    setDeleteConfirmId(null);
  };

  const handleToggleDoctorShare = async (reportId: string, doctorId: string) => {
    const res = await toggleDoctorReportShare(reportId, doctorId);
    if (res.success) {
      setReports((prev) =>
        prev.map((r) => {
          if (r.id !== reportId) return r;
          const current = r.sharedWithDoctorIds || [];
          const updated = res.shared
            ? Array.from(new Set([...current, doctorId]))
            : current.filter((d) => d !== doctorId);
          return { ...r, sharedWithDoctorIds: updated };
        })
      );
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100">
          {t('nav.reports')}
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 max-w-2xl">
          Medical reports are stored privately outside public directories. Only you and doctors you explicitly authorize can view them.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleUploadSubmit}
        className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4 text-xs"
      >
        <h2 className="font-bold text-base">Upload a Medical Report</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold block mb-1">Report Title *</label>
            <input aria-invalid={!!fieldErrors.title}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Liver Function Panel"
              className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
            <FieldError message={fieldErrors.title} />
          </div>
          <div>
            <label className="font-semibold block mb-1">Category</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="Lab Investigation">Lab Investigation</option>
              <option value="Prescription / Discharge">Prescription / Discharge</option>
              <option value="Imaging / ECG">Imaging / ECG</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">Notes (Optional)</label>
            <input aria-invalid={!!fieldErrors.notes}
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes for yourself or your doctor"
              className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
            <FieldError message={fieldErrors.notes} />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">File (PDF, JPG, PNG up to 10MB) *</label>
            <input
              ref={fileInputRef}
              type="file"
              required
              accept=".pdf,image/png,image/jpeg,image/jpg"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full p-2 rounded-xl border dark:border-slate-700"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isUploading}
          className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          <span>{isUploading ? 'Uploading...' : 'Upload Report Securely'}</span>
        </button>
      </form>

      <div className="space-y-4">
        <h2 className="text-base font-bold">Your Stored Reports ({reports.length})</h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading reports...</div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl space-y-2 text-stone-400">
            <FileText className="w-8 h-8 mx-auto" />
            <p className="text-xs">No medical reports uploaded yet.</p>
          </div>
        ) : (
          reports.map((rep) => (
            <div
              key={rep.id}
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base">{rep.title}</h3>
                    <p className="text-xs text-stone-500">
                      {rep.fileName} &bull; {rep.fileSize} &bull; Uploaded {rep.uploadedAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getAuthorizedReportFileUrl(rep.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-semibold hover:bg-stone-50 flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>Open File</span>
                  </a>

                  <button
                    onClick={() => setDeleteConfirmId(rep.id)}
                    className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    title="Delete permanently"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {doctors.length > 0 && (
                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-stone-400 flex items-center gap-1">
                    <Share2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Share with doctor:</span>
                  </span>
                  {doctors.map((doc) => {
                    const isShared = (rep.sharedWithDoctorIds || []).includes(String(doc.id));
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => handleToggleDoctorShare(rep.id, String(doc.id))}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                          isShared
                            ? 'bg-blue-700 text-white'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {doc.name} {isShared ? '✓ Shared' : '+ Share'}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {deleteConfirmId && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-xl border border-stone-200">
            <h3 className="font-bold text-base">Permanently Delete Report?</h3>
            <p className="text-xs text-stone-500">This action cannot be undone.</p>
            <div className="flex items-center gap-3 pt-2">
              <button onClick={() => setDeleteConfirmId(null)} className="flex-1 py-2 rounded-xl border text-xs font-semibold">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirmId)} className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">
                Delete File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
