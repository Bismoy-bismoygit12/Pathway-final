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
  X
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
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            {isBn ? 'যাচাইকৃত সাইকিয়াট্রিস্ট ডিরেক্টরি' : 'Verified Psychiatrist Directory'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            {t('doctors.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            {t('doctors.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/register/doctor"
            className="px-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Join as a Doctor
          </Link>
          <button
            onClick={() => {
              setIsQuizOpen(true);
              setRecommendedList(null);
            }}
            className="px-4 py-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 font-semibold text-xs sm:text-sm hover:bg-blue-100/60 transition flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>{t('doctors.helpMeChoose')}</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'নাম, হাসপাতাল বা লক্ষণ দিয়ে খুঁজুন...' : 'Search doctor name, hospital, city, or specialty...'}
            className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Specialty</label>
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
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
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Mode</label>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value as any)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">All Modes</option>
              <option value="online">Online Video/Audio</option>
              <option value="in_person">In Person (Clinic)</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Gender</label>
            <select
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value as any)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">Any Gender</option>
              <option value="female">Female Doctors</option>
              <option value="male">Male Doctors</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Language</label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">All Languages</option>
              <option value="Bangla">Bangla</option>
              <option value="Bengali">Bengali</option>
              <option value="English">English</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
            >
              <option value="earliest">Default Order</option>
              <option value="lowestFee">Lowest Fee First</option>
              <option value="experience">Most Experience First</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center text-xs text-slate-500">
          Loading verified doctors...
        </div>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5 hover:border-blue-400 transition"
            >
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <img
                    src={resolveMediaUrl(doc.photo)}
                    alt={doc.name}
                    className="w-16 h-16 rounded-2xl object-cover bg-slate-100 shrink-0 border border-slate-200"
                  />
                  <div className="space-y-1">
                    <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100">
                      {doc.name}
                    </h3>
                    <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">{doc.title}</p>
                    <p className="text-[11px] text-slate-500">{doc.qualifications}</p>
                    <div className="flex items-center gap-2 pt-1 text-[11px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {doc.experienceYears} yrs experience
                      </span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {doc.city}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">{doc.hospital}</span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">{doc.about}</p>

                <div className="flex flex-wrap gap-1.5">
                  {doc.specialties.map((s, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>{t('doctors.nextSlot')}:</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{doc.nextFreeSlot}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                    {t('doctors.fee')}
                  </span>
                  <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100">৳{doc.feeBDT}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/doctors/${doc.id}`}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                  >
                    {t('doctors.viewProfile')}
                  </Link>
                  <Link
                    to={isAuthenticated ? `/book/${doc.id}` : '/login'}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    {t('doctors.bookVisit')}
                  </Link>
                </div>
              </div>
            </div>
          ))}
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
