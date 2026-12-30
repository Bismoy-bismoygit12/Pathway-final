'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link } from '@/lib/router';
import { ArrowLeft, CheckCircle2, ClipboardList, Clock, Lock, Stethoscope, TrendingUp, WifiOff } from '@/lib/icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useVaultStatus } from '../services/patientVault';
import { AssessmentResult, loadResults, saveResult } from '../services/assessments';
import { localDateKey } from '../services/goals';
import {
  BandTone,
  INSTRUMENTS,
  INSTRUMENT_ORDER,
  InstrumentId,
  PHQ9_SELF_HARM_INDEX,
  bandFor,
  nextQuestionIndex,
  optionsFor,
  previousQuestionIndex,
  totalScore
} from '../data/assessments';
import { SupportNow } from '../components/assessments/SupportNow';
import { PageLoader } from '../components/common/PageLoader';

const TONE: Record<BandTone, string> = {
  calm: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200',
  watch: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200',
  care: 'bg-orange-100 text-orange-900 dark:bg-orange-500/15 dark:text-orange-200',
  urgent: 'bg-rose-100 text-rose-900 dark:bg-rose-500/15 dark:text-rose-200'
};

const CARD = 'bg-white dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.08] rounded-3xl p-5 sm:p-6';

function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const next = new Date(y, m - 1, d + days);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
}

type Stage =
  | { kind: 'home' }
  | { kind: 'questions'; id: InstrumentId; index: number; answers: (number | undefined)[]; support: boolean }
  | { kind: 'result'; id: InstrumentId; score: number; selfHarm: boolean; saved: boolean | null };

export const WellbeingCheck: React.FC = () => {
  const { currentUser } = useAuth();
  const { language, toBanglaDigits, formatLocalizedDate } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const n = (v: number | string) => (isBn ? toBanglaDigits(v) : String(v));
  const userId = currentUser?.id;
  const vaultStatus = useVaultStatus();

  const [results, setResults] = useState<AssessmentResult[]>([]);
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState<Stage>({ kind: 'home' });
  const [chartId, setChartId] = useState<InstrumentId>('phq9');

  // Wait for the private data on this device to open, so its copy can be joined with the server's.
  const vaultSettled = vaultStatus === 'ready' || vaultStatus === 'unavailable';
  useEffect(() => {
    if (!userId || !vaultSettled) return;
    let active = true;
    loadResults(userId).then((loaded) => {
      if (!active) return;
      setResults(loaded.results);
      setOnline(loaded.online);
      setLoading(false);
      const firstWithData = INSTRUMENT_ORDER.find((id) => loaded.results.some((r) => r.instrument === id));
      if (firstWithData) setChartId(firstWithData);
    });
    return () => {
      active = false;
    };
  }, [userId, vaultSettled]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [stage.kind]);

  const byInstrument = useMemo(() => {
    const map: Record<InstrumentId, AssessmentResult[]> = { phq9: [], gad7: [], audit: [] };
    results.forEach((r) => map[r.instrument]?.push(r));
    return map;
  }, [results]);

  const start = (id: InstrumentId) => setStage({ kind: 'questions', id, index: 0, answers: [], support: false });

  const finish = async (id: InstrumentId, answers: (number | undefined)[]) => {
    const score = totalScore(id, answers);
    const selfHarm = id === 'phq9' && (answers[PHQ9_SELF_HARM_INDEX] || 0) > 0;
    // The answers stop here. Only the total goes any further.
    setStage({ kind: 'result', id, score, selfHarm, saved: null });
    const saved = await saveResult(userId, id, score);
    setResults(saved.all);
    setChartId(id);
    setStage((s) => (s.kind === 'result' && s.id === id ? { ...s, saved: saved.result.synced === true } : s));
  };

  const answer = (value: number) => {
    if (stage.kind !== 'questions') return;
    const answers = [...stage.answers];
    answers[stage.index] = value;
    if (stage.id === 'phq9' && stage.index === PHQ9_SELF_HARM_INDEX && value > 0) {
      setStage({ ...stage, answers, support: true });
      return;
    }
    const next = nextQuestionIndex(stage.id, stage.index, answers);
    if (next >= INSTRUMENTS[stage.id].questions.length) finish(stage.id, answers);
    else setStage({ ...stage, answers, index: next });
  };

  if (loading) return <PageLoader label={L('Loading...', 'লোড হচ্ছে...')} />;

  // ------------------------------------------------------------ Questions
  if (stage.kind === 'questions') {
    const instrument = INSTRUMENTS[stage.id];
    const total = instrument.questions.length;
    const question = instrument.questions[stage.index];

    if (stage.support) {
      return (
        <div className="max-w-2xl mx-auto pb-16">
          <SupportNow
            onContinue={() => finish(stage.id, stage.answers)}
            continueLabel={L('See my result', 'আমার ফলাফল দেখুন')}
          />
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto pb-16 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              const prev = previousQuestionIndex(stage.id, stage.index, stage.answers);
              if (prev < 0) setStage({ kind: 'home' });
              else setStage({ ...stage, index: prev });
            }}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-stone-600 dark:text-stone-300"
          >
            <ArrowLeft className="w-4 h-4" />
            {L('Back', 'পেছনে')}
          </button>
          <button
            type="button"
            onClick={() => setStage({ kind: 'home' })}
            className="min-h-[44px] text-sm font-semibold text-stone-500 dark:text-stone-400"
          >
            {L('Stop for now', 'এখন থাক')}
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
            <span>{isBn ? instrument.name.bn : instrument.name.en}</span>
            <span>{L(`Question ${stage.index + 1} of ${total}`, `প্রশ্ন ${n(stage.index + 1)} / ${n(total)}`)}</span>
          </div>
          <div
            className="mt-2 h-2 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={stage.index}
          >
            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${(stage.index / total) * 100}%` }} />
          </div>
        </div>

        <div className={`${CARD} space-y-5`}>
          <div className="space-y-2">
            <p className="text-sm text-stone-500 dark:text-stone-400">{isBn ? instrument.stem.bn : instrument.stem.en}</p>
            <h1 className="text-xl sm:text-2xl font-extrabold leading-snug text-stone-900 dark:text-stone-50">
              {isBn ? question.text.bn : question.text.en}
            </h1>
          </div>
          <div className="grid gap-2.5">
            {optionsFor(instrument, stage.index).map((option) => {
              const chosen = stage.answers[stage.index] === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => answer(option.value)}
                  aria-pressed={chosen}
                  className={`min-h-[52px] rounded-2xl border px-4 py-3 text-left text-base font-semibold transition ${
                    chosen
                      ? 'border-blue-600 bg-blue-50 text-blue-950 dark:bg-blue-500/15 dark:text-white'
                      : 'border-stone-200 dark:border-white/10 text-stone-800 dark:text-stone-100 hover:border-blue-400 hover:bg-blue-50/60 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {isBn ? option.label.bn : option.label.en}
                </button>
              );
            })}
          </div>
        </div>

        <p className="flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400">
          <Lock className="w-4 h-4 shrink-0" />
          {L(
            'Your answers to each question are not saved anywhere. Only your total score is saved to your account.',
            'প্রতিটি প্রশ্নের উত্তর কোথাও জমা থাকে না। শুধু আপনার মোট স্কোর আপনার অ্যাকাউন্টে জমা হয়।'
          )}
        </p>
      </div>
    );
  }

  // ------------------------------------------------------------ Result
  if (stage.kind === 'result') {
    const instrument = INSTRUMENTS[stage.id];
    const band = bandFor(instrument, stage.score);
    const history = byInstrument[stage.id];
    const previous = history.length >= 2 ? history[history.length - 2] : null;
    const change = previous ? stage.score - previous.score : null;

    return (
      <div className="max-w-2xl mx-auto pb-16 space-y-5">
        {stage.selfHarm && <SupportNow />}

        <div className={`${CARD} space-y-4 text-center`}>
          <p className="text-sm font-semibold text-stone-500 dark:text-stone-400">{isBn ? instrument.name.bn : instrument.name.en}</p>
          <div>
            <span className="text-5xl font-extrabold text-stone-900 dark:text-white">{n(stage.score)}</span>
            <span className="text-lg font-semibold text-stone-400"> / {n(instrument.maxScore)}</span>
          </div>
          <span className={`inline-block rounded-full px-4 py-1.5 text-sm font-bold ${TONE[band.tone]}`}>
            {isBn ? band.label.bn : band.label.en}
          </span>
          <p className="text-base text-stone-700 dark:text-stone-200">{isBn ? band.note.bn : band.note.en}</p>
          {change !== null && previous && (
            <p className="text-sm text-stone-600 dark:text-stone-300">
              {change < 0
                ? L(
                    `Last time it was ${previous.score}. It has come down by ${-change}. Lower is better.`,
                    `গতবার ছিল ${n(previous.score)}। এবার ${n(-change)} কমেছে। কম মানেই ভালো।`
                  )
                : change > 0
                  ? L(
                      `Last time it was ${previous.score}. Scores go up and down. One result does not undo your effort.`,
                      `গতবার ছিল ${n(previous.score)}। স্কোর ওঠানামা করে। একটা ফলাফল আপনার চেষ্টাকে মুছে দেয় না।`
                    )
                  : L(`Last time it was also ${previous.score}.`, `গতবারও ছিল ${n(previous.score)}।`)}
            </p>
          )}
          <p className="rounded-2xl bg-stone-100 dark:bg-white/[0.06] px-4 py-3 text-sm text-stone-600 dark:text-stone-300">
            {L(
              'This is a screening result, not a diagnosis. Only a doctor can tell you what it means for you.',
              'এটি একটি প্রাথমিক যাচাইয়ের ফলাফল, রোগ নির্ণয় নয়। আপনার ক্ষেত্রে এর অর্থ কী, তা শুধু একজন ডাক্তারই বলতে পারেন।'
            )}
          </p>
          <p className="flex items-center justify-center gap-2 text-xs text-stone-500 dark:text-stone-400" aria-live="polite">
            {stage.saved === null ? (
              L('Saving...', 'জমা হচ্ছে...')
            ) : stage.saved ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {L('Your total score was saved.', 'আপনার মোট স্কোর জমা হয়েছে।')}
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4" />
                {L(
                  'Saved on this device. It will be sent to your account when the connection is back.',
                  'এই ডিভাইসে জমা হয়েছে। সংযোগ ফিরলে আপনার অ্যাকাউন্টে যাবে।'
                )}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {stage.score >= instrument.talkToDoctorFrom && (
            <Link
              to="/doctors"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-blue-700 hover:bg-blue-800 px-6 text-sm font-bold text-white"
            >
              <Stethoscope className="w-4 h-4" />
              {L('Talk to a doctor', 'ডাক্তারের সঙ্গে কথা বলুন')}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setStage({ kind: 'home' })}
            className="inline-flex min-h-[48px] items-center rounded-full border border-stone-300 dark:border-white/15 px-6 text-sm font-bold text-stone-800 dark:text-stone-100"
          >
            {L('See my progress', 'আমার উন্নতি দেখুন')}
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------ Home
  const chartInstrument = INSTRUMENTS[chartId];
  const chartRows = byInstrument[chartId].map((r) => ({ ...r, label: formatLocalizedDate(r.takenOn) }));
  const first = chartRows[0];
  const latest = chartRows[chartRows.length - 1];
  const today = localDateKey();

  return (
    <div className="max-w-5xl mx-auto pb-16 space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100">{L('Wellbeing check', 'সুস্থতা যাচাই')}</h1>
        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-2xl">
          {L(
            'Short questionnaires that doctors around the world use. Take one every couple of weeks to see how you are doing over time.',
            'সারা পৃথিবীর ডাক্তাররা এই ছোট প্রশ্নমালাগুলো ব্যবহার করেন। কয়েক সপ্তাহ পরপর একটি করে দিলে সময়ের সঙ্গে আপনার অবস্থা বোঝা যাবে।'
          )}
        </p>
      </header>

      {!online && (
        <p className="flex items-start gap-2 rounded-2xl border border-amber-200 dark:border-amber-400/20 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          <WifiOff className="w-4 h-4 mt-0.5 shrink-0" />
          {L(
            'We could not reach your account just now. You can still take a check: it is kept on this device and sent later.',
            'এই মুহূর্তে আপনার অ্যাকাউন্টে পৌঁছানো যাচ্ছে না। তবু যাচাই করতে পারবেন: এটি এই ডিভাইসে থাকবে এবং পরে পাঠানো হবে।'
          )}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {INSTRUMENT_ORDER.map((id) => {
          const instrument = INSTRUMENTS[id];
          const history = byInstrument[id];
          const last = history[history.length - 1];
          const band = last ? bandFor(instrument, last.score) : null;
          const nextOn = last ? addDays(last.takenOn, instrument.repeatDays) : null;
          return (
            <section key={id} className={`${CARD} flex flex-col gap-4`}>
              <div className="space-y-1.5">
                <h2 className="flex items-center gap-2 font-extrabold text-lg text-stone-900 dark:text-stone-50">
                  <ClipboardList className="w-5 h-5 text-blue-600" />
                  {isBn ? instrument.name.bn : instrument.name.en}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-400">{isBn ? instrument.about.bn : instrument.about.en}</p>
                <p className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                  <Clock className="w-3.5 h-3.5" />
                  {L(`About ${instrument.minutes} minutes`, `প্রায় ${n(instrument.minutes)} মিনিট`)}
                </p>
              </div>

              {last && band ? (
                <div className="rounded-2xl bg-stone-50 dark:bg-white/[0.04] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-stone-600 dark:text-stone-300">{L('Last score', 'শেষ স্কোর')}</span>
                    <span className="text-lg font-extrabold text-stone-900 dark:text-white">
                      {n(last.score)} <span className="text-xs font-semibold text-stone-400">/ {n(instrument.maxScore)}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[band.tone]}`}>{isBn ? band.label.bn : band.label.en}</span>
                    <span className="text-xs text-stone-500 dark:text-stone-400">{formatLocalizedDate(last.takenOn)}</span>
                  </div>
                  {nextOn && nextOn > today && (
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {L(`Next one suggested from ${formatLocalizedDate(nextOn)}`, `পরেরটি দেওয়ার পরামর্শ: ${formatLocalizedDate(nextOn)} থেকে`)}
                    </p>
                  )}
                </div>
              ) : (
                <p className="rounded-2xl bg-stone-50 dark:bg-white/[0.04] p-3 text-sm text-stone-500 dark:text-stone-400">
                  {L('Not taken yet.', 'এখনো দেওয়া হয়নি।')}
                </p>
              )}

              <button
                type="button"
                onClick={() => start(id)}
                className="mt-auto min-h-[48px] rounded-full bg-blue-700 hover:bg-blue-800 px-5 text-sm font-bold text-white"
              >
                {last ? L('Take it again', 'আবার দিন') : L('Start', 'শুরু করুন')}
              </button>
            </section>
          );
        })}
      </div>

      <section className={`${CARD} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-extrabold text-lg text-stone-900 dark:text-stone-50">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            {L('Your progress over time', 'সময়ের সঙ্গে আপনার উন্নতি')}
          </h2>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={L('Choose a questionnaire', 'প্রশ্নমালা বেছে নিন')}>
            {INSTRUMENT_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={chartId === id}
                onClick={() => setChartId(id)}
                className={`min-h-[40px] rounded-full px-4 text-sm font-semibold transition ${
                  chartId === id
                    ? 'bg-blue-700 text-white'
                    : 'border border-stone-300 dark:border-white/15 text-stone-700 dark:text-stone-200'
                }`}
              >
                {(isBn ? INSTRUMENTS[id].name.bn : INSTRUMENTS[id].name.en).replace(/\s*\(.*\)/, '')}
              </button>
            ))}
          </div>
        </div>

        {chartRows.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
            {L('Take this check once and your first point appears here.', 'একবার এই যাচাই দিলে আপনার প্রথম বিন্দু এখানে দেখা যাবে।')}
          </p>
        ) : (
          <>
            {chartRows.length >= 2 && first && latest && (
              <p className="text-sm sm:text-base text-stone-700 dark:text-stone-200">
                {latest.score < first.score
                  ? L(
                      `Your score has come down from ${first.score} to ${latest.score}. Lower is better.`,
                      `আপনার স্কোর ${n(first.score)} থেকে কমে ${n(latest.score)} হয়েছে। কম মানেই ভালো।`
                    )
                  : latest.score > first.score
                    ? L(
                        `Your score went from ${first.score} to ${latest.score}. Recovery is not a straight line. Talking to a doctor can help.`,
                        `আপনার স্কোর ${n(first.score)} থেকে ${n(latest.score)} হয়েছে। সেরে ওঠা সোজা পথে হয় না। ডাক্তারের সঙ্গে কথা বললে উপকার হতে পারে।`
                      )
                    : L(`Your score is steady at ${latest.score}.`, `আপনার স্কোর ${n(latest.score)}-এ স্থির আছে।`)}
              </p>
            )}
            {chartRows.length === 1 && (
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {L('This is your starting point. Take it again in a couple of weeks to see the change.', 'এটি আপনার শুরুর বিন্দু। কয়েক সপ্তাহ পর আবার দিলে পরিবর্তন দেখা যাবে।')}
              </p>
            )}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartRows} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
                  <CartesianGrid vertical={false} stroke="#a8a29e" strokeOpacity={0.25} />
                  <XAxis dataKey="label" stroke="#a8a29e" fontSize={11} tickMargin={8} />
                  <YAxis domain={[0, chartInstrument.maxScore]} stroke="#a8a29e" fontSize={11} allowDecimals={false} />
                  <ReferenceLine y={chartInstrument.talkToDoctorFrom} stroke="#f59e0b" strokeDasharray="4 4" />
                  <Tooltip
                    formatter={(value) => {
                      const band = bandFor(chartInstrument, Number(value));
                      return [`${n(Number(value))} · ${isBn ? band.label.bn : band.label.en}`, L('Score', 'স্কোর')];
                    }}
                  />
                  <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={3} dot={{ r: 5 }} activeDot={{ r: 7 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {L(
                `Lower is better. From the dashed line (${chartInstrument.talkToDoctorFrom}) up, talking to a doctor is a good idea.`,
                `কম মানেই ভালো। ড্যাশ দেওয়া রেখা (${n(chartInstrument.talkToDoctorFrom)}) বা তার ওপরে হলে ডাক্তারের সঙ্গে কথা বলা ভালো।`
              )}
            </p>
          </>
        )}
      </section>

      <p className="flex items-start gap-2 text-xs sm:text-sm text-stone-500 dark:text-stone-400">
        <Lock className="w-4 h-4 mt-0.5 shrink-0" />
        {L(
          'These are screening checks, not a diagnosis. Your answers to each question are never saved; only the total score is saved to your account. Pathway staff can see totals for all users together, never yours by name.',
          'এগুলো প্রাথমিক যাচাই, রোগ নির্ণয় নয়। প্রতিটি প্রশ্নের উত্তর কখনো জমা হয় না; শুধু মোট স্কোর আপনার অ্যাকাউন্টে জমা হয়। পাথওয়ের কর্মীরা সব ব্যবহারকারীর মিলিত হিসাব দেখতে পারেন, আপনার নাম দিয়ে কখনো নয়।'
        )}
      </p>
    </div>
  );
};
