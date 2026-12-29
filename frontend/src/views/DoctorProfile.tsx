'use client';

import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from '@/lib/router';
import {
  Calendar,
  Building2,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from '@/lib/icons';
import { fetchDoctorByIdFromBackend, fetchDoctorSlotsFromBackend } from '../services/doctors';
import { resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Doctor, DoctorSlot } from '../types';

export const DoctorProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { language, t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const isBn = language === 'bn';

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlotTime, setSelectedSlotTime] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([fetchDoctorByIdFromBackend(id), fetchDoctorSlotsFromBackend(id)]).then(([docRes, slotRes]) => {
      setDoctor(docRes.doctor);
      setSlots(slotRes);
      if (slotRes.length > 0) setSelectedDate(slotRes[0].date);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-500">Loading doctor profile...</div>;
  }

  if (!doctor) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <h2 className="text-xl font-bold">Doctor not found</h2>
        <Link to="/doctors" className="text-sm text-blue-700 underline">
          Return to directory
        </Link>
      </div>
    );
  }

  const uniqueDates = Array.from(new Set(slots.map((s) => s.date)));
  const slotsForSelectedDate = slots.filter((s) => s.date === selectedDate);

  const handleBook = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate(`/book/${doctor.id}?date=${selectedDate}&time=${encodeURIComponent(selectedSlotTime || '')}`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            {isBn
              ? 'অ্যাপয়েন্টমেন্ট বুকিং কোনো জরুরি চিকিৎসার জন্য নয়।'
              : 'Booking is not for emergencies. If you are experiencing acute distress right now, tap Get Help Now.'}
          </span>
        </div>
        <Link to="/emergency" className="font-bold underline shrink-0">
          {t('app.getHelpNow')}
        </Link>
      </div>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-5">
          <img
            src={resolveMediaUrl(doctor.photo)}
            alt={doctor.name}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl object-cover bg-stone-100 shrink-0"
          />
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">{doctor.name}</h1>
            <p className="text-xs sm:text-sm text-stone-500 font-medium">{doctor.title}</p>
            <p className="text-xs text-stone-400">{doctor.qualifications}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-semibold text-blue-700">{doctor.experienceYears} Years Experience</span>
              <span className="text-stone-300">&bull;</span>
              <span className="text-stone-600 dark:text-stone-300">{doctor.hospital}</span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[10px] text-stone-400 block">{t('doctors.fee')}</span>
          <span className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">৳{doctor.feeBDT}</span>
          <span className="text-[10px] text-stone-400 block">per consultation</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold">About the Doctor</h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{doctor.about}</p>
            <div className="pt-3 flex flex-wrap gap-2">
              {doctor.specialties.map((s, idx) => (
                <span key={idx} className="px-3 py-1 rounded-full text-xs bg-stone-100 dark:bg-stone-800 font-medium">
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 rounded-3xl p-6 space-y-3">
            <h3 className="font-bold text-sm text-blue-900 dark:text-blue-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>What to Expect</span>
            </h3>
            <ul className="text-xs text-stone-700 dark:text-stone-300 space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                <span>A calm, non-judgmental clinical consultation.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                <span>Only records you explicitly share are visible to the doctor.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-2">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Clinic & Location</span>
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              <span>{doctor.clinicAddress}, {doctor.city}</span>
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-xs space-y-5 h-fit">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Choose Date & Time</span>
            </h3>
            <p className="text-xs text-stone-400">Live availability from doctor schedule</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {uniqueDates.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setSelectedDate(d);
                  setSelectedSlotTime(null);
                }}
                className={`p-2 rounded-xl border text-xs font-semibold ${
                  selectedDate === d ? 'bg-blue-700 text-white border-blue-700' : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {slotsForSelectedDate.length === 0 ? (
              <p className="col-span-2 text-xs text-stone-400 text-center py-3">No slots available on this date.</p>
            ) : (
              slotsForSelectedDate.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={s.isBooked}
                  onClick={() => setSelectedSlotTime(s.time)}
                  className={`p-2 rounded-xl border text-xs font-medium flex items-center justify-between ${
                    s.isBooked
                      ? 'bg-stone-100 text-stone-400 line-through cursor-not-allowed'
                      : selectedSlotTime === s.time
                      ? 'bg-blue-50 border-blue-600 text-blue-800 font-bold'
                      : 'border-stone-200 dark:border-stone-700'
                  }`}
                >
                  <span>{s.time}</span>
                  <span className="text-[9px] uppercase">{s.isBooked ? 'Booked' : s.mode}</span>
                </button>
              ))
            )}
          </div>

          <button
            onClick={handleBook}
            disabled={!selectedSlotTime}
            className="w-full py-3.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <span>{t('doctors.bookVisit')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
