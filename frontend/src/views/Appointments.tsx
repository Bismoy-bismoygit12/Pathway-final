'use client';

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from '@/lib/router';
import { Calendar, Video, Building2, Download, Plus, Star } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  fetchAppointmentsFromBackend,
  cancelAppointment,
  downloadAppointmentIcs
} from '../services/appointments';
import { Appointment } from '../types';

export const Appointments: React.FC = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [appointmentsList, setAppointmentsList] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const loadAppointments = async () => {
    setLoading(true);
    const list = await fetchAppointmentsFromBackend();
    setAppointmentsList(list);
    setLoading(false);
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  const upcomingList = appointmentsList.filter(
    (a) => a.status === 'requested' || a.status === 'pending' || a.status === 'confirmed'
  );
  const pastList = appointmentsList.filter((a) => a.status === 'completed');
  const cancelledList = appointmentsList.filter((a) => a.status === 'cancelled' || a.status === 'rejected');

  const activeList =
    activeTab === 'upcoming' ? upcomingList : activeTab === 'past' ? pastList : cancelledList;

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    await cancelAppointment(cancelTarget.id, cancelReason);
    setCancelTarget(null);
    setCancelReason('');
    loadAppointments();
  };

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100">
            {t('nav.appointments')}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Manage your consultations and visit status in real time.
          </p>
        </div>

        <Link
          to="/doctors"
          className="px-4 py-2.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Book a New Visit</span>
        </Link>
      </div>

      <div className="flex items-center gap-2 p-1.5 bg-stone-100 dark:bg-slate-900 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs font-semibold max-w-md">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`flex-1 py-2 rounded-xl ${activeTab === 'upcoming' ? 'bg-white dark:bg-stone-800 text-blue-800 shadow-xs' : 'text-stone-500'}`}
        >
          Upcoming ({upcomingList.length})
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`flex-1 py-2 rounded-xl ${activeTab === 'past' ? 'bg-white dark:bg-stone-800 text-blue-800 shadow-xs' : 'text-stone-500'}`}
        >
          Completed ({pastList.length})
        </button>
        <button
          onClick={() => setActiveTab('cancelled')}
          className={`flex-1 py-2 rounded-xl ${activeTab === 'cancelled' ? 'bg-white dark:bg-stone-800 text-blue-800 shadow-xs' : 'text-stone-500'}`}
        >
          Cancelled/Rejected ({cancelledList.length})
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading appointments...</div>
      ) : activeList.length === 0 ? (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-12 text-center space-y-3">
          <Calendar className="w-10 h-10 text-stone-400 mx-auto" />
          <h3 className="font-bold text-base">No appointments in this tab</h3>
          <Link to="/doctors" className="inline-block px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
            Browse Doctor Directory
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((apt) => (
            <div
              key={apt.id}
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base">{apt.doctorName}</h3>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-blue-100 text-blue-800">
                    {apt.status}
                  </span>
                </div>
                <p className="text-xs text-stone-500">{apt.doctorHospital}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600 dark:text-stone-300">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <strong>{apt.date}</strong> at <strong>{apt.time}</strong>
                  </span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1 capitalize">
                    {apt.mode === 'online' ? <Video className="w-3.5 h-3.5 text-blue-600" /> : <Building2 className="w-3.5 h-3.5" />}
                    <span>{apt.mode === 'online' ? 'Online Consultation' : 'In Person Clinic'}</span>
                  </span>
                  <span>&bull;</span>
                  <span>
                    ৳{apt.feeBDT} (
                    {apt.paymentStatus === 'paid'
                      ? 'paid'
                      : apt.paymentStatus === 'pending'
                        ? 'payment being verified'
                        : apt.paymentStatus === 'failed'
                          ? 'payment not verified'
                          : 'unpaid'}
                    )
                  </span>
                </div>
                {apt.doctorNote && (
                  <div className="mt-2 p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/20 text-xs text-blue-900 dark:text-blue-200">
                    <strong>Doctor Note:</strong> {apt.doctorNote}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeTab === 'past' && currentUser?.role === 'patient' && (
                  <Link
                    to={`/post-visit/${apt.id}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 rounded-xl border border-amber-300 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                  >
                    <Star className={`w-4 h-4 ${apt.rating ? 'fill-amber-400 text-amber-400' : ''}`} />
                    {apt.rating
                      ? language === 'bn' ? 'আমার রিভিউ বদলান' : 'Edit my review'
                      : language === 'bn' ? 'ডাক্তারকে রেটিং দিন' : 'Rate this visit'}
                  </Link>
                )}
                {activeTab === 'upcoming' && (
                  <>
                    {(apt.paymentStatus === 'unpaid' || apt.paymentStatus === 'failed') && (
                      <button
                        onClick={() =>
                          navigate(`/payment-gateway?type=appointment&appointmentId=${encodeURIComponent(apt.id)}`)
                        }
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white"
                      >
                        Pay now
                      </button>
                    )}
                    <button
                      onClick={() => downloadAppointmentIcs(apt)}
                      className="p-2 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-600"
                      title="Download .ics"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCancelTarget(apt)}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {cancelTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 max-w-md w-full space-y-4 border border-stone-200">
            <h3 className="font-bold text-lg">Cancel Appointment</h3>
            <input
              type="text"
              placeholder="Optional reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full p-2.5 rounded-xl border text-xs"
            />
            <div className="flex gap-3">
              <button onClick={() => setCancelTarget(null)} className="flex-1 py-2.5 rounded-xl border text-xs font-medium">
                Keep Visit
              </button>
              <button onClick={handleConfirmCancel} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-semibold text-xs">
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
