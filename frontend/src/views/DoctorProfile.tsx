'use client';

import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from '@/lib/router';
import {
  Calendar,
  Building2,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Stethoscope,
  Heart,
  Lock,
  ArrowRight,
  ArrowLeft,
  Globe,
  Video,
  Star
} from '@/lib/icons';
import { fetchDoctorByIdFromBackend, fetchDoctorReviews, fetchDoctorSlotsFromBackend } from '../services/doctors';
import { resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Doctor, DoctorReview, DoctorSlot } from '../types';
import { PageLoader } from '../components/common/PageLoader';

export const DoctorProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { language, t, toBanglaDigits } = useLanguage();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const isBn = language === 'bn';

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<{ count: number; average: number | null; reviews: DoctorReview[] }>({ count: 0, average: null, reviews: [] });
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
    fetchDoctorReviews(id).then(setReviews);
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

  const bn = (v: number | string) => (isBn ? toBanglaDigits(v) : String(v));
  const openSlots = slots.filter((s) => !s.isBooked).length;
  const online = doctor.consultationModes?.includes('online');
  const inPerson = doctor.consultationModes?.includes('in_person');
  const name = isBn ? doctor.nameBn || doctor.name : doctor.name;
  const languages = (isBn && doctor.languagesBn?.length ? doctor.languagesBn : doctor.languages) || [];

  const nameParts = name.trim().split(/\s+/);
  const nameTop = nameParts.length > 2 ? nameParts.slice(0, 2).join(' ') : name;
  const nameRest = nameParts.length > 2 ? nameParts.slice(2).join(' ') : '';
  const specialties = (isBn && doctor.specialtiesBn?.length ? doctor.specialtiesBn : doctor.specialties) || [];

  const facts = [
    { value: `${doctor.experienceYears}`, unit: isBn ? 'বছর' : 'yrs', label: isBn ? 'অভিজ্ঞতা' : 'Experience', dot: '#5b8def' },
    { value: `${openSlots}`, unit: '', label: isBn ? 'খালি সময়' : 'Open slots', dot: '#e879c9' },
    { value: `৳${doctor.feeBDT}`, unit: '', label: isBn ? 'ফি' : 'Fee', dot: '#34d399', hot: true },
    { value: `${languages.length || 1}`, unit: '', label: isBn ? 'ভাষা' : languages.length === 1 ? 'Language' : 'Languages', dot: '#f87171' },
  ];

  const rows = [
    {
      icon: Stethoscope,
      title: isBn ? 'বিশেষত্ব' : 'Specialties',
      sub: isBn ? doctor.titleBn || doctor.title : doctor.title,
      detail: specialties.join(', '),
    },
    {
      icon: Globe,
      title: isBn ? 'ভাষা' : 'Languages',
      sub: isBn ? 'যে ভাষায় কথা বলা যাবে' : 'Spoken in consultation',
      detail: languages.join(', '),
    },
    {
      icon: Heart,
      title: isBn ? 'কী আশা করবেন' : 'What to expect',
      sub: isBn ? 'পরামর্শের সময়' : 'During the visit',
      detail: isBn ? 'শান্ত, বিচারহীন একটি পরামর্শ।' : 'A calm, non-judgmental clinical consultation.',
    },
    {
      icon: Lock,
      title: isBn ? 'গোপনীয়তা' : 'Your privacy',
      sub: isBn ? 'আপনার রেকর্ড' : 'Your records',
      detail: isBn ? 'আপনি যা শেয়ার করবেন, ডাক্তার শুধু সেটুকুই দেখবেন।' : 'Only records you explicitly share are visible to the doctor.',
    },
  ].filter((r) => r.detail);

  return (
    <div className="dark glass-shell no-reveal max-w-6xl mx-auto">
      <div className="min-w-0 flex-1 space-y-4 sm:space-y-5">
        <header className="flex items-center justify-between gap-4 px-1 pt-1">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/doctors" aria-label={isBn ? 'সব ডাক্তার' : 'All psychiatrists'} className="glass-icon">
              <ArrowLeft weight="bold" className="w-4 h-4" />
            </Link>
            <p className="glass-title truncate">{isBn ? 'ডাক্তারের প্রোফাইল' : 'Doctor Profile'}</p>
          </div>
          <div className="flex items-center gap-4 text-white/90">
            <a href="#book" aria-label={isBn ? 'বুকিং' : 'Booking'} className="hover:text-white"><Calendar weight="regular" className="w-5 h-5" /></a>
            <a href="#clinic" aria-label={isBn ? 'চেম্বার' : 'Clinic'} className="hover:text-white"><MapPin weight="regular" className="w-5 h-5" /></a>
            <img src={resolveMediaUrl(doctor.photo)} alt="" className="h-9 w-9 rounded-full object-cover ring-2 ring-black/40" />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] gap-4 sm:gap-5 items-start">
          <div className="space-y-4 sm:space-y-5 min-w-0">
            {/* Hero */}
            <section id="profile" className="glass-panel glass-hero scroll-mt-24">
              <img src={resolveMediaUrl(doctor.photo)} alt={name} className="glass-hero-photo" />
              <div className="relative z-10 px-6 pt-8 sm:px-8 sm:pt-11 max-w-[62%] sm:max-w-[55%]">
                <p className="flex items-center gap-1.5 text-[0.7rem] text-white/85">
                  <ShieldCheck weight="fill" className="w-3.5 h-3.5 text-emerald-300" />
                  {isBn ? 'যাচাইকৃত সাইকিয়াট্রিস্ট' : 'Verified psychiatrist'}
                </p>
                {doctor.licenseNumber && (
                  <p className="mt-1 text-[0.66rem] text-white/65">
                    {isBn ? `নিবন্ধন নম্বর ${doctor.licenseNumber} · পাথওয়ে কাগজপত্র যাচাই করেছে` : `Registration no. ${doctor.licenseNumber} · documents checked by Pathway`}
                  </p>
                )}
                <h1 className="glass-headline mt-2.5">
                  {nameTop}
                  {nameRest && <><br />{nameRest}</>}
                </h1>
                <p className="mt-3 text-[0.8rem] text-white/75">
                  {isBn ? doctor.titleBn || doctor.title : doctor.title}
                  {doctor.qualifications ? ` (${doctor.qualifications})` : ''}
                </p>
                {reviews.count > 0 && reviews.average !== null && (
                  <a href="#reviews" className="mt-3 flex w-fit items-center gap-1.5 text-[0.8rem] text-white/90 hover:text-white">
                    <Star weight="fill" className="w-4 h-4 text-[#f5c842]" />
                    <strong>{bn(reviews.average.toFixed(1))}</strong>
                    <span className="text-white/70">
                      {isBn ? `(${bn(reviews.count)}টি রিভিউ)` : `(${reviews.count} ${reviews.count === 1 ? 'review' : 'reviews'})`}
                    </span>
                  </a>
                )}
                <a href="#book" className="glass-white-btn mt-6">
                  {t('doctors.bookVisit')}
                </a>
              </div>

              <dl className="glass-strip">
                {facts.map((fact) => (
                  <div key={fact.label} className={fact.hot ? 'glass-hot' : 'px-1'}>
                    <dd className="glass-stat">
                      {fact.value}
                      {fact.unit && <span className="ml-1 text-sm">{fact.unit}</span>}
                    </dd>
                    <dt className="mt-1 flex items-center gap-1.5 text-[0.66rem] text-white/75">
                      <i className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: fact.dot }} />
                      {fact.label}
                    </dt>
                  </div>
                ))}
                <a href="#book" aria-label={t('doctors.bookVisit')} className="glass-go">
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </a>
              </dl>
            </section>

            {/* About */}
            <section id="about" className="glass-panel scroll-mt-24 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 px-1.5">
                <h2 className="font-sans text-[0.95rem] font-normal tracking-normal text-white">{isBn ? 'ডাক্তার সম্পর্কে' : 'About the doctor'}</h2>
                {doctor.qualifications && <span className="glass-pill">{doctor.qualifications}</span>}
              </div>
              <p className="mt-3 px-1.5 text-[0.82rem] leading-relaxed text-white/80">{isBn ? doctor.aboutBn || doctor.about : doctor.about}</p>
              <div className="mt-4 hidden sm:grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 border-b border-white/25 px-1.5 pb-2.5 text-[0.7rem] text-white/75">
                <span>{isBn ? 'বিষয়' : 'Topic'}</span>
                <span>{isBn ? 'বিস্তারিত' : 'Details'}</span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {rows.map((row) => (
                  <li key={row.title} className="glass-row">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="glass-thumb"><row.icon weight="regular" className="w-5 h-5" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-[0.82rem] font-medium text-white">{row.title}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[0.68rem] text-white/65">
                          <i className="inline-block h-2 w-2 rounded-full bg-[#f5c842]" />
                          {row.sub}
                        </p>
                      </div>
                    </div>
                    <p className="text-[0.78rem] leading-snug text-white/85">{row.detail}</p>
                  </li>
                ))}
              </ul>
            </section>

            {/* Reviews */}
            <section id="reviews" className="glass-panel no-reveal scroll-mt-24 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 px-1.5">
                <h2 className="font-sans text-[0.95rem] font-normal tracking-normal text-white">{isBn ? 'রোগীদের রিভিউ' : 'Patient reviews'}</h2>
                {reviews.count > 0 && reviews.average !== null && (
                  <span className="glass-pill">
                    <Star weight="fill" className="w-3.5 h-3.5 text-[#f5c842]" />
                    {bn(reviews.average.toFixed(1))} / {bn(5)}
                  </span>
                )}
              </div>
              <p className="mt-1.5 px-1.5 text-[0.7rem] text-white/65">
                {isBn
                  ? 'শুধু যাঁরা এই ডাক্তারের সঙ্গে সেশন শেষ করেছেন, তাঁরাই রিভিউ দিতে পারেন। কারও নাম দেখানো হয় না।'
                  : 'Only patients who completed a session with this doctor can leave a review. Names are never shown.'}
              </p>
              {reviews.reviews.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-white/25 px-4 py-6 text-center text-[0.8rem] text-white/70">
                  {isBn ? 'এখনো কোনো রিভিউ নেই।' : 'No reviews yet.'}
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {reviews.reviews.map((review) => (
                    <li key={review.id} className="rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-0.5" aria-label={isBn ? `৫-এর মধ্যে ${bn(review.rating)}` : `${review.rating} out of 5`}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} weight="fill" className={`w-3.5 h-3.5 ${star <= review.rating ? 'text-[#f5c842]' : 'text-white/20'}`} />
                          ))}
                        </span>
                        <span className="text-[0.66rem] text-white/60">
                          {isBn ? 'যাচাইকৃত রোগী' : 'Verified patient'} · {bn(review.month)}
                        </span>
                      </div>
                      {review.comment && <p className="mt-2 text-[0.8rem] leading-relaxed text-white/85">{review.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="space-y-4 sm:space-y-5 min-w-0">
            {/* Booking */}
            <section id="book" className="glass-panel scroll-mt-24 p-4 sm:p-5 space-y-4">
              <div>
                <h2 className="font-sans text-[0.95rem] font-normal tracking-normal text-white">{isBn ? 'তারিখ ও সময় বেছে নিন' : 'Choose date and time'}</h2>
                <p className="mt-0.5 text-[0.7rem] text-white/65">{isBn ? 'ডাক্তারের সময়সূচি থেকে সরাসরি' : 'Live availability from doctor schedule'}</p>
              </div>

              {uniqueDates.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/25 px-4 py-6 text-center text-[0.8rem] text-white/70">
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
                        className={`glass-choice ${selectedDate === d ? 'glass-choice-on' : ''}`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {slotsForSelectedDate.length === 0 ? (
                      <p className="col-span-2 text-[0.8rem] text-white/60 text-center py-3">{isBn ? 'এই তারিখে কোনো সময় খালি নেই।' : 'No slots available on this date.'}</p>
                    ) : (
                      slotsForSelectedDate.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={s.isBooked}
                          onClick={() => setSelectedSlotTime(s.time)}
                          className={`glass-choice justify-between ${s.isBooked ? 'line-through opacity-40 cursor-not-allowed' : ''} ${selectedSlotTime === s.time ? 'glass-choice-on' : ''}`}
                        >
                          <span>{s.time}</span>
                          <span className="text-[0.66rem] font-normal opacity-70">
                            {s.isBooked ? (isBn ? 'বুকড' : 'Booked') : s.mode === 'online' ? (isBn ? 'অনলাইন' : 'Online') : isBn ? 'চেম্বার' : 'Clinic'}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </>
              )}

              <button onClick={handleBook} disabled={!selectedSlotTime} className="glass-white-btn w-full disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer">
                {t('doctors.bookVisit')}
              </button>
              {!selectedSlotTime && uniqueDates.length > 0 && (
                <p className="text-center text-[0.7rem] text-white/60">{isBn ? 'বুক করতে একটি সময় বেছে নিন।' : 'Pick a time to book.'}</p>
              )}
            </section>

            {/* Clinic */}
            <section id="clinic" className="glass-panel scroll-mt-24 p-4 sm:p-5">
              <h2 className="font-sans text-[0.95rem] font-normal tracking-normal text-white">{isBn ? 'চেম্বার ও ঠিকানা' : 'Clinic and location'}</h2>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-stretch">
                <div className="min-w-0 space-y-2">
                  <p className="glass-money">৳{doctor.feeBDT}</p>
                  <p className="text-[0.7rem] text-white/65">{isBn ? 'প্রতি পরামর্শ' : 'Per consultation'}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {online && <span className="glass-pill"><Video weight="regular" className="w-3.5 h-3.5" />{isBn ? 'অনলাইন' : 'Online video'}</span>}
                    {inPerson && <span className="glass-pill"><Building2 weight="regular" className="w-3.5 h-3.5" />{isBn ? 'চেম্বারে' : 'In person'}</span>}
                  </div>
                </div>
                <div className="glass-tile max-w-[11rem]">
                  <Building2 weight="duotone" className="w-9 h-9 text-white/90" />
                  <p className="mt-2 text-[0.74rem] font-medium leading-snug text-white">{isBn ? doctor.hospitalBn || doctor.hospital : doctor.hospital}</p>
                  <p className="mt-1 text-[0.66rem] leading-snug text-white/65">
                    {[isBn ? doctor.clinicAddressBn || doctor.clinicAddress : doctor.clinicAddress, isBn ? doctor.cityBn || doctor.city : doctor.city].filter(Boolean).join(', ')}
                  </p>
                </div>
              </div>
            </section>

            {/* Not for emergencies */}
            <section className="glass-panel p-4 sm:p-5 space-y-3">
              <p className="flex items-start gap-2.5 text-[0.78rem] leading-snug text-white/85">
                <AlertCircle weight="regular" className="w-4 h-4 mt-0.5 text-[#f5c842] shrink-0" />
                <span>
                  {isBn
                    ? 'অ্যাপয়েন্টমেন্ট বুকিং কোনো জরুরি চিকিৎসার জন্য নয়।'
                    : 'Booking is not for emergencies. If you are experiencing acute distress right now, tap Get Help Now.'}
                </span>
              </p>
              <Link to="/emergency" className="glass-pill hover:bg-white/25">
                {t('app.getHelpNow')}
              </Link>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
