'use client';

import React, { useState, useEffect } from 'react';
import { Printer, Plus, Smile } from '@/lib/icons';
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useVaultStatus } from '../services/patientVault';
import { getTotals, noteServerSummary, useRecoveryVersion } from '../services/recovery';
import { RecoveryPath } from '../components/recovery/RecoveryPath';
import { WeeklyReport } from '../components/recovery/WeeklyReport';

export const Progress: React.FC = () => {
  const { t, language } = useLanguage();
  const isBn = language === 'bn';
  const { currentUser } = useAuth();
  const vaultStatus = useVaultStatus();
  useRecoveryVersion();

  const [summary, setSummary] = useState({ activeDays: 0, totalPoints: 0, totalCompletedGoals: 0, totalCheckins: 0 });
  const [dailyHistory, setDailyHistory] = useState<any[]>([]);
  const [checkins, setCheckins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInMood, setCheckInMood] = useState('good');
  const [cravingLevel, setCravingLevel] = useState(2);
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProgress = async () => {
    setLoading(true);
    const res = await api.get('/progress');
    if (res.success && res.data) {
      setSummary(res.data.summary || { activeDays: 0, totalPoints: 0, totalCompletedGoals: 0, totalCheckins: 0 });
      setDailyHistory(res.data.dailyGoalHistory || []);
      setCheckins(res.data.checkins || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const handleSaveCheckIn = async () => {
    setSaving(true);
    const res = await api.post('/progress/checkins', {
      mood: checkInMood,
      cravingLevel,
      triggers: selectedTriggers,
      notes,
    });
    setSaving(false);
    if (res.success) {
      setShowCheckInModal(false);
      setNotes('');
      setSelectedTriggers([]);
      loadProgress();
    }
  };

  useEffect(() => {
    if (currentUser && vaultStatus === 'ready') noteServerSummary(currentUser.id, summary.activeDays, summary.totalCompletedGoals);
  }, [currentUser, vaultStatus, summary.activeDays, summary.totalCompletedGoals]);

  // Good days are counted in total and never reset, whatever happened in between.
  const totals = getTotals(vaultStatus === 'ready' ? currentUser?.id : null, summary.activeDays, summary.totalCompletedGoals);

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100">
            {t('nav.progress')}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Real database-backed history of your completed daily goals and mood check-ins.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowCheckInModal(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Daily Check-In</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      <RecoveryPath goodDays={totals.goodDays} />
      {vaultStatus === 'ready' && <WeeklyReport totals={totals} />}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4">
          <div className="text-xs text-stone-500">{isBn ? 'মোট ভালো দিন' : 'Good days in total'}</div>
          <div className="text-2xl font-extrabold mt-1">{totals.goodDays}</div>
        </div>
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4">
          <div className="text-xs text-stone-500">Goals Completed</div>
          <div className="text-2xl font-extrabold mt-1">{summary.totalCompletedGoals}</div>
        </div>
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4">
          <div className="text-xs text-stone-500">Earned Points</div>
          <div className="text-2xl font-extrabold mt-1">{summary.totalPoints}</div>
        </div>
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4">
          <div className="text-xs text-stone-500">Mood Check-Ins</div>
          <div className="text-2xl font-extrabold mt-1">{summary.totalCheckins}</div>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-stone-500">Loading your progress records...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4">
            <h3 className="font-bold text-sm">Daily Goals Completed (Last 30 Days)</h3>
            {dailyHistory.length === 0 ? (
              <p className="text-xs text-stone-400 py-12 text-center">
                No completed goals recorded yet. Complete a goal from Daily Goals to see your history here.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyHistory}>
                    <XAxis dataKey="date" stroke="#a8a29e" fontSize={10} />
                    <YAxis stroke="#a8a29e" fontSize={11} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="completedCount" name="Completed" fill="#ea580c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4">
            <h3 className="font-bold text-sm">Recent Mood & Craving Check-Ins</h3>
            {checkins.length === 0 ? (
              <p className="text-xs text-stone-400 py-12 text-center">
                No check-ins recorded yet. Tap "Daily Check-In" to log how you feel.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {checkins.map((c) => (
                  <div key={c.id} className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-stone-800 text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="capitalize">Mood: {c.mood}</span>
                      <span className="text-blue-700">Craving: {c.cravingLevel}/10</span>
                    </div>
                    {c.notes && <p className="text-stone-600 dark:text-stone-400">{c.notes}</p>}
                    <div className="text-[10px] text-stone-400">{new Date(c.createdAt).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showCheckInModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 max-w-md w-full space-y-4 border border-stone-200 dark:border-stone-800 text-xs">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Smile className="w-4 h-4 text-blue-600" />
              <span>Daily Wellness Check-In</span>
            </h3>
            <div>
              <label className="font-semibold block mb-1">Mood</label>
              <select value={checkInMood} onChange={(e) => setCheckInMood(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700">
                <option value="peaceful">Peaceful</option>
                <option value="good">Good</option>
                <option value="neutral">Neutral</option>
                <option value="struggling">Struggling</option>
                <option value="heavy">Heavy</option>
              </select>
            </div>
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Craving Intensity</span>
                <span>{cravingLevel} / 10</span>
              </div>
              <input type="range" min="0" max="10" value={cravingLevel} onChange={(e) => setCravingLevel(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Notes (Optional)</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-2.5 rounded-xl border dark:border-slate-700" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowCheckInModal(false)} className="flex-1 py-2.5 rounded-xl border font-semibold">Cancel</button>
              <button onClick={handleSaveCheckIn} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
                {saving ? 'Saving...' : 'Save Check-In'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
