'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Link } from '@/lib/router';
import {
  Search,
  Stethoscope,
  Building2,
  Clock,
  MapPin,
  Sparkles,
  X,
  Video,
  Award,
  Wallet,
  ArrowUpRight,
  ShieldCheck,
  Star
} from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  fetchDoctorsFromBackend,
  filterAndSortDoctorsList,
  recommendDoctorsFromList
} from '../services/doctors';
import { resolveMediaUrl } from '../services/api';
import { Doctor } from '../types';
import { PageLoader } from '../components/common/PageLoader';

export const FindPsychiatrist: React.FC = () => {
  const { language, t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const isBn = language === 'bn';

  const [allDoctors, setAllDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('all');
  const [selectedMode, setSelectedMode] = useState<'all' | 'online' | 'in_person'>('all');
  const [selectedGender, setSelectedGender] = useState<'all' | 'female' | 'male'>('all');
  const [sortBy, setSortBy] = useState<'earliest' | 'lowestFee' | 'experience'>('earliest');

  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [quizConcern, setQuizConcern] = useState('cravings');
  const [quizMode, setQuizMode] = useState<'online' | 'in_person' | 'any'>('online');
  const [quizGender, setQuizGender] = useState<'female' | 'male' | 'any'>('any');
  const [recommendedList, setRecommendedList] = useState<Doctor[] | null>(null);

  useEffect(() => {
    fetchDoctorsFromBackend().then((docs) => {
      setAllDoctors(docs);
      setLoading(false);
    });
  }, []);

  const doctors = useMemo(() => {
    return filterAndSortDoctorsList(allDoctors, {
      searchQuery,
      specialty: selectedSpecialty,
      language: selectedLanguage,
      mode: selectedMode,
      gender: selectedGender,
      sortBy,
    });
  }, [allDoctors, searchQuery, selectedSpecialty, selectedLanguage, selectedMode, selectedGender, sortBy]);

  const handleRunQuiz = () => {
    setRecommendedList(
      recommendDoctorsFromList(allDoctors, {
        concern: quizConcern,
        mode: quizMode,
        genderPref: quizGender,
      })
    );
  };

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-3 pt-2 sm:pt-6">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white">
            {t('doctors.title')}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl">
            {t('doctors.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/register/doctor"
            className="px-5 py-3 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-orange-400/60 transition whitespace-nowrap"
          >
            Join as a Doctor
          </Link>
          <button
            onClick={() => {
              setIsQuizOpen(true);
              setRecommendedList(null);
            }}
            className="px-5 py-3 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm shadow-lg shadow-black/20 hover:-translate-y-0.5 transition flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-5 h-5 text-orange-400 dark:text-orange-500" weight="fill" />
            <span>{t('doctors.helpMeChoose')}</span>
          </button>
        </div>
      </div>

      <div className="lux-card p-5 sm:p-6 space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'নাম, হাসপাতাল বা লক্ষণ দিয়ে খুঁজুন...' : 'Search doctor name, hospital, city, or specialty...'}
            className="w-full pl-12 pr-4 py-3 rounded-full border border-slate-300 dark:border-white/10 bg-white dark:bg-white/[0.04] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Specialty</label>
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#14110f]"
            >
              <option value="all">All Specialties</option>
              <option value="Substance & Alcohol Recovery">Substance & Alcohol Recovery</option>
              <option value="Sleep & Insomnia">Sleep & Insomnia</option>
              <option value="Depression & Mood Care">Depression & Mood Care</option>
              <option value="Anxiety & Panic">Anxiety & Panic</option>
              <option value="Relapse Prevention">Relapse Prevention</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Mode</label>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#14110f]"
            >
              <option value="all">All Modes</option>
              <option value="online">Online Video/Audio</option>
              <option value="in_person">In Person (Clinic)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Gender</label>
            <select
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#14110f]"
            >
              <option value="all">Any Gender</option>
              <option value="female">Female Doctors</option>
              <option value="male">Male Doctors</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Language</label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#14110f]"
            >
              <option value="all">All Languages</option>
              <option value="Bangla">Bangla</option>
              <option value="Bengali">Bengali</option>
              <option value="English">English</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#14110f] font-semibold"
            >
              <option value="earliest">Default Order</option>
              <option value="lowestFee">Lowest Fee First</option>
              <option value="experience">Most Experience First</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <PageLoader label={isBn ? 'ডাক্তারদের তালিকা আসছে...' : 'Loading verified doctors...'} />
      ) : doctors.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center space-y-3">
          <Stethoscope className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="font-bold text-base text-slate-800 dark:text-slate-200">
            No approved doctors match your filters
          </h3>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedSpecialty('all');
              setSelectedLanguage('all');
              setSelectedMode('all');
              setSelectedGender('all');
            }}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 justify-items-center">
          {doctors.map((doc, index) => {
            const online = doc.consultationModes?.includes('online');
            const inPerson = doc.consultationModes?.includes('in_person');
            const modeLabel = online && inPerson
              ? isBn ? 'অনলাইন ও চেম্বার' : 'Online & clinic'
              : inPerson
              ? isBn ? 'চেম্বারে' : 'In clinic'
              : isBn ? 'অনলাইন' : 'Online';
            return (
              <article key={doc.id} className="doc-card group flex w-full max-w-[20rem] flex-col">
                <div className="relative">
                  <div className={`doc-cover doc-cover-${index % 3}`} />
                  <img src={resolveMediaUrl(doc.photo)} alt={doc.name} className="doc-avatar" />
                  <span className="doc-chip">
                    {online ? <Video weight="fill" className="h-4 w-4 text-[#4f8df7]" /> : <Building2 weight="fill" className="h-4 w-4 text-[#f59e0b]" />}
                    {modeLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col px-2 pt-10">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-sans text-[1.08rem] font-medium tracking-normal text-neutral-900 dark:text-white">
                        {isBn ? doc.nameBn || doc.name : doc.name}
                      </h3>
                      <p className="mt-0.5 truncate text-[0.82rem] text-neutral-400 dark:text-neutral-500">{isBn ? doc.titleBn || doc.title : doc.title}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.74rem] font-semibold">
                        {doc.verified !== false && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                            <ShieldCheck weight="fill" className="h-3.5 w-3.5" />
                            {isBn ? 'যাচাইকৃত' : 'Verified'}
                          </span>
                        )}
                        {!!doc.reviewCount && doc.ratingAverage != null && (
                          <span className="inline-flex items-center gap-1 text-neutral-700 dark:text-neutral-200">
                            <Star weight="fill" className="h-3.5 w-3.5 text-[#f5b82e]" />
                            {doc.ratingAverage.toFixed(1)}
                            <span className="font-medium text-neutral-400">({doc.reviewCount})</span>
                          </span>
                        )}
                      </p>
                    </div>
                    <Link to={`/doctors/${doc.id}`} aria-label={`${t('doctors.viewProfile')}: ${doc.name}`} className="doc-round">
                      <ArrowUpRight weight="bold" className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
                    </Link>
                  </div>

                  <dl className="mt-5 grid grid-cols-3 gap-1.5">
                    <div className="flex items-start gap-2">
                      <Award className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#f5b82e]" weight="fill" />
                      <div className="min-w-0">
                        <dd className="text-[0.8rem] font-bold text-neutral-900 dark:text-white">{doc.experienceYears} {isBn ? 'বছর' : 'yrs'}</dd>
                        <dt className="mt-0.5 text-[0.72rem] font-medium text-neutral-400 dark:text-neutral-400">{isBn ? 'অভিজ্ঞতা' : 'Experience'}</dt>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Wallet className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#4f8df7]" weight="fill" />
                      <div className="min-w-0">
                        <dd className="text-[0.8rem] font-bold text-neutral-900 dark:text-white">৳{doc.feeBDT}</dd>
                        <dt className="mt-0.5 text-[0.72rem] font-medium text-neutral-400 dark:text-neutral-400">{t('doctors.fee')}</dt>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#b780f0]" weight="fill" />
                      <div className="min-w-0">
                        <dd className="truncate text-[0.8rem] font-bold text-neutral-900 dark:text-white">{isBn ? doc.cityBn || doc.city : doc.city}</dd>
                        <dt className="mt-0.5 text-[0.72rem] font-medium text-neutral-400 dark:text-neutral-400">{isBn ? 'শহর' : 'City'}</dt>
                      </div>
                    </div>
                  </dl>
                </div>

                <Link to={isAuthenticated ? `/book/${doc.id}` : '/login'} className="doc-btn mt-5">
                  {t('doctors.bookVisit')}
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {isQuizOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 space-y-5 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Help Me Choose a Psychiatrist</h3>
              <button onClick={() => setIsQuizOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Primary Focus</label>
                <select value={quizConcern} onChange={(e) => setQuizConcern(e.target.value)} className="w-full p-2.5 rounded-xl border">
                  <option value="cravings">Substance & Alcohol Recovery</option>
                  <option value="sleep">Sleep & Insomnia</option>
                  <option value="depression">Depression & Mood Care</option>
                  <option value="family">Family & Caregiver Support</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Consultation Mode</label>
                <select value={quizMode} onChange={(e) => setQuizMode(e.target.value as any)} className="w-full p-2.5 rounded-xl border">
                  <option value="online">Online Video/Audio</option>
                  <option value="in_person">In Person</option>
                  <option value="any">Any</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Doctor Gender Preference</label>
                <select value={quizGender} onChange={(e) => setQuizGender(e.target.value as any)} className="w-full p-2.5 rounded-xl border">
                  <option value="any">No preference</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
              <button onClick={handleRunQuiz} className="w-full py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
                Find Matches
              </button>
            </div>

            {recommendedList && (
              <div className="space-y-2 pt-2 border-t">
                <h4 className="text-xs font-bold uppercase text-slate-500">Recommended Specialists</h4>
                {recommendedList.map((d) => (
                  <Link
                    key={d.id}
                    to={`/doctors/${d.id}`}
                    onClick={() => setIsQuizOpen(false)}
                    className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 text-xs"
                  >
                    <div className="font-bold">{d.name}</div>
                    <div className="text-slate-500">{d.hospital} • ৳{d.feeBDT}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
