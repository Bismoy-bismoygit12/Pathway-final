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
  ArrowRight,
  ArrowLeft,
  Globe,
  Video
} from '@/lib/icons';
import { fetchDoctorByIdFromBackend, fetchDoctorSlotsFromBackend } from '../services/doctors';
import { resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Doctor, DoctorSlot } from '../types';
import { PageLoader } from '../components/common/PageLoader';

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
    return <PageLoader label={isBn ? 'প্রোফাইল আসছে...' : 'Loading doctor profile...'} />;
  }

  if (!doctor) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold">{isBn ? 'এই ডাক্তারকে পাওয়া যায়নি' : 'Doctor not found'}</h2>
        <Link to="/doctors" className="text-sm font-semibold text-blue-700 dark:text-blue-400 underline">
          {isBn ? 'সব ডাক্তার দেখুন' : 'Return to directory'}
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

  const openSlots = slots.filter((s) => !s.isBooked).length;
  const online = doctor.consultationModes?.includes('online');
  const inPerson = doctor.consultationModes?.includes('in_person');
  const name = isBn ? doctor.nameBn || doctor.name : doctor.name;
  const languages = (isBn && doctor.languagesBn?.length ? doctor.languagesBn : doctor.languages) || [];

  const facts = [
    { value: `${doctor.experienceYears}`, unit: isBn ? 'বছর' : 'yrs', label: isBn ? 'অভিজ্ঞতা' : 'Experience' },
    { value: `৳${doctor.feeBDT}`, unit: '', label: isBn ? 'প্রতি পরামর্শ' : 'Per consultation' },
    { value: `${openSlots}`, unit: '', label: isBn ? 'খালি সময়' : 'Open slots' },
    { value: `${languages.length || 1}`, unit: '', label: isBn ? 'ভাষা' : languages.length === 1 ? 'Language' : 'Languages' },
  ];

  return (
    <div className="frost-stage max-w-6xl mx-auto px-0 sm:px-4 lg:px-6 py-4 sm:py-8 space-y-5">
      <Link to="/doctors" className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition">
        <ArrowLeft className="w-4 h-4" />
        {isBn ? 'সব ডাক্তার' : 'All psychiatrists'}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Hero */}
        <section className="frost no-reveal doc-hero relative overflow-hidden lg:col-span-2 min-h-[26rem] sm:min-h-[30rem] flex flex-col">
          <div aria-hidden="true" className="doc-hero-sun" />
          <img src={resolveMediaUrl(doctor.photo)} alt={name} className="doc-hero-photo" />

          <div className="relative z-10 flex-1 p-6 sm:p-9 max-w-[65%] sm:max-w-md space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 dark:bg-white/10 px-3 py-1 text-xs font-semibold text-stone-800 dark:text-white backdrop-blur">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" weight="fill" />
              {isBn ? 'যাচাইকৃত সাইকিয়াট্রিস্ট' : 'Verified psychiatrist'}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold leading-[1.05] text-stone-900 dark:text-white">{name}</h1>
            <p className="text-sm sm:text-base font-medium text-stone-700 dark:text-stone-200">{isBn ? doctor.titleBn || doctor.title : doctor.title}</p>
            <p className="text-sm text-stone-600 dark:text-stone-300">{doctor.qualifications}</p>
            <div className="pt-3">
              <a
                href="#book"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-stone-900 shadow-xl shadow-black/25 transition hover:-translate-y-0.5"
              >
                {t('doctors.bookVisit')}
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <dl className="frost-strip relative z-10 m-3 sm:m-4 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 px-5 py-4 sm:px-7 sm:py-5">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dd className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 dark:text-white">
                  {fact.value}
                  {fact.unit && <span className="ml-1 text-sm font-medium text-stone-600 dark:text-white/70">{fact.unit}</span>}
                </dd>
                <dt className="mt-0.5 text-xs text-stone-600 dark:text-white/70">{fact.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        {/* Booking */}
        <section id="book" className="frost no-reveal scroll-mt-24 p-6 space-y-5 h-fit">
          <div>
            <h2 className="font-semibold text-xl flex items-center gap-2 text-stone-900 dark:text-white">
              <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>{isBn ? 'তারিখ ও সময় বেছে নিন' : 'Choose Date & Time'}</span>
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400">{isBn ? 'ডাক্তারের সময়সূচি থেকে সরাসরি' : 'Live availability from doctor schedule'}</p>
          </div>

          {uniqueDates.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-stone-300 dark:border-white/15 px-4 py-6 text-center text-sm text-stone-500 dark:text-stone-400">
              {isBn ? 'এই মুহূর্তে কোনো খালি সময় নেই। পরে আবার দেখুন।' : 'No open times right now. Please check again later.'}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {uniqueDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setSelectedDate(d);
                      setSelectedSlotTime(null);
                    }}
                    className={`px-2 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer transition ${
                      selectedDate === d
                        ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-600/30'
                        : 'border-stone-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] text-stone-700 dark:text-stone-200 hover:border-orange-400/60'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {slotsForSelectedDate.length === 0 ? (
                  <p className="col-span-2 text-sm text-stone-400 text-center py-3">{isBn ? 'এই তারিখে কোনো সময় খালি নেই।' : 'No slots available on this date.'}</p>
                ) : (
                  slotsForSelectedDate.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={s.isBooked}
                      onClick={() => setSelectedSlotTime(s.time)}
                      className={`px-3 py-2.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-2 transition ${
                        s.isBooked
                          ? 'border-transparent bg-stone-100 dark:bg-white/[0.03] text-stone-400 line-through cursor-not-allowed'
                          : selectedSlotTime === s.time
                          ? 'bg-orange-100 dark:bg-orange-500/20 border-orange-500 text-orange-900 dark:text-white font-semibold cursor-pointer'
                          : 'border-stone-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] text-stone-700 dark:text-stone-200 hover:border-orange-400/60 cursor-pointer'
                      }`}
                    >
                      <span>{s.time}</span>
                      <span className="text-[11px] text-stone-500 dark:text-stone-400">
                        {s.isBooked ? (isBn ? 'বুকড' : 'Booked') : s.mode === 'online' ? (isBn ? 'অনলাইন' : 'Online') : isBn ? 'চেম্বার' : 'Clinic'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </>
          )}

          <button
            onClick={handleBook}
            disabled={!selectedSlotTime}
            className="w-full py-4 rounded-full bg-blue-700 text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <span>{t('doctors.bookVisit')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          {!selectedSlotTime && uniqueDates.length > 0 && (
            <p className="text-center text-xs text-stone-500 dark:text-stone-400">{isBn ? 'বুক করতে একটি সময় বেছে নিন।' : 'Pick a time to book.'}</p>
          )}
        </section>

        {/* About */}
        <section className="frost p-6 sm:p-7 space-y-4 lg:col-span-2">
          <h2 className="text-xl font-semibold text-stone-900 dark:text-white">{isBn ? 'ডাক্তার সম্পর্কে' : 'About the Doctor'}</h2>
          <p className="text-sm sm:text-base text-stone-700 dark:text-stone-200 leading-relaxed">{isBn ? doctor.aboutBn || doctor.about : doctor.about}</p>
          <div className="flex flex-wrap gap-2">
            {(isBn && doctor.specialtiesBn?.length ? doctor.specialtiesBn : doctor.specialties).map((s, idx) => (
              <span key={idx} className="px-3 py-1.5 rounded-full text-sm bg-white/70 dark:bg-white/[0.07] border border-stone-200 dark:border-white/10 font-medium text-stone-800 dark:text-stone-100">
                {s}
              </span>
            ))}
          </div>
          {languages.length > 0 && (
            <p className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
              <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              {languages.join(', ')}
            </p>
          )}
        </section>

        {/* Clinic */}
        <section className="frost p-6 space-y-4">
          <h2 className="font-semibold text-xl flex items-center gap-2 text-stone-900 dark:text-white">
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>{isBn ? 'চেম্বার ও ঠিকানা' : 'Clinic & Location'}</span>
          </h2>
          <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">{isBn ? doctor.hospitalBn || doctor.hospital : doctor.hospital}</p>
          <p className="text-sm text-stone-600 dark:text-stone-300 flex items-start gap-2">
            <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{[isBn ? doctor.clinicAddressBn || doctor.clinicAddress : doctor.clinicAddress, isBn ? doctor.cityBn || doctor.city : doctor.city].filter(Boolean).join(', ')}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {online && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 dark:bg-white/[0.07] border border-stone-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-stone-800 dark:text-stone-100">
                <Video className="w-4 h-4" /> {isBn ? 'অনলাইন ভিডিও' : 'Online video'}
              </span>
            )}
            {inPerson && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 dark:bg-white/[0.07] border border-stone-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-stone-800 dark:text-stone-100">
                <Building2 className="w-4 h-4" /> {isBn ? 'চেম্বারে সরাসরি' : 'In person'}
              </span>
            )}
          </div>
        </section>

        {/* What to expect */}
        <section className="frost p-6 sm:p-7 space-y-3 lg:col-span-2">
          <h2 className="font-semibold text-xl text-stone-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>{isBn ? 'কী আশা করবেন' : 'What to Expect'}</span>
          </h2>
          <ul className="text-sm text-stone-700 dark:text-stone-200 space-y-2.5">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>{isBn ? 'শান্ত, বিচারহীন একটি পরামর্শ।' : 'A calm, non-judgmental clinical consultation.'}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>{isBn ? 'আপনি যা শেয়ার করবেন, ডাক্তার শুধু সেটুকুই দেখবেন।' : 'Only records you explicitly share are visible to the doctor.'}</span>
            </li>
          </ul>
        </section>

        {/* Not for emergencies */}
        <section className="frost p-6 space-y-3 border-amber-300/60 dark:border-amber-400/25">
          <p className="flex items-start gap-2.5 text-sm text-stone-700 dark:text-stone-200">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <span>
              {isBn
                ? 'অ্যাপয়েন্টমেন্ট বুকিং কোনো জরুরি চিকিৎসার জন্য নয়।'
                : 'Booking is not for emergencies. If you are experiencing acute distress right now, tap Get Help Now.'}
            </span>
          </p>
          <Link to="/emergency" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition">
            {t('app.getHelpNow')}
          </Link>
        </section>
      </div>
    </div>
  );
};
