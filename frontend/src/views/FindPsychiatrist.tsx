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
  ArrowUpRight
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc, index) => {
            const online = doc.consultationModes?.includes('online');
            const inPerson = doc.consultationModes?.includes('in_person');
            const modeLabel = online && inPerson
              ? isBn ? 'অনলাইন ও চেম্বার' : 'Online & clinic'
              : inPerson
              ? isBn ? 'চেম্বারে' : 'In clinic'
              : isBn ? 'অনলাইন' : 'Online';
            return (
              <article key={doc.id} className="doc-card group flex flex-col">
                <div className={`doc-cover doc-cover-${index % 3}`}>
                  <svg viewBox="0 0 320 120" preserveAspectRatio="none" fill="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
                    <path d="M-10 110 C 60 70, 110 120, 170 70 S 250 10, 330 30" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                    <path d="M-10 126 C 70 90, 120 136, 190 92 S 270 40, 330 58" stroke="rgba(255,255,255,0.25)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <span className="doc-chip">
                    {online ? <Video className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                    {modeLabel}
                  </span>
                </div>

                <div className="relative flex flex-1 flex-col px-5 pb-5">
                  <img src={resolveMediaUrl(doc.photo)} alt={doc.name} className="doc-avatar" />

                  <div className="flex items-start justify-between gap-3 pt-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-xl font-semibold text-slate-900 dark:text-white">
                        {isBn ? doc.nameBn || doc.name : doc.name}
                      </h3>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400">{isBn ? doc.titleBn || doc.title : doc.title}</p>
                    </div>
                    <Link
                      to={`/doctors/${doc.id}`}
                      aria-label={`${t('doctors.viewProfile')}: ${doc.name}`}
                      className="doc-round"
                    >
                      <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:rotate-45" />
                    </Link>
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    <Building2 className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <span className="truncate">{isBn ? doc.hospitalBn || doc.hospital : doc.hospital}</span>
                  </p>

                  <dl className="mt-5 grid grid-cols-3 gap-2">
                    <div className="flex items-start gap-2">
                      <Award className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" weight="fill" />
                      <div className="min-w-0">
                        <dd className="text-sm font-semibold text-slate-900 dark:text-white">{doc.experienceYears} {isBn ? 'বছর' : 'yrs'}</dd>
                        <dt className="text-xs text-slate-500 dark:text-slate-400">{isBn ? 'অভিজ্ঞতা' : 'Experience'}</dt>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" weight="fill" />
                      <div className="min-w-0">
                        <dd className="text-sm font-semibold text-slate-900 dark:text-white">৳{doc.feeBDT}</dd>
                        <dt className="text-xs text-slate-500 dark:text-slate-400">{t('doctors.fee')}</dt>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" weight="fill" />
                      <div className="min-w-0">
                        <dd className="truncate text-sm font-semibold text-slate-900 dark:text-white">{isBn ? doc.cityBn || doc.city : doc.city}</dd>
                        <dt className="text-xs text-slate-500 dark:text-slate-400">{isBn ? 'শহর' : 'City'}</dt>
                      </div>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(isBn && doc.specialtiesBn?.length ? doc.specialtiesBn : doc.specialties).slice(0, 3).map((s, idx) => (
                      <span key={idx} className="rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {s}
                      </span>
                    ))}
                  </div>

                  <p className="mt-4 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      {t('doctors.nextSlot')}
                    </span>
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-100">{isBn ? doc.nextFreeSlotBn || doc.nextFreeSlot : doc.nextFreeSlot}</span>
                  </p>

                  <Link
                    to={isAuthenticated ? `/book/${doc.id}` : '/login'}
                    className="mt-5 flex w-full items-center justify-center rounded-full bg-blue-600 py-3.5 text-sm font-semibold text-white"
                  >
                    {t('doctors.bookVisit')}
                  </Link>
                </div>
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
