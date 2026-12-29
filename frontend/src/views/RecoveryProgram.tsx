'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '@/lib/router';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Circle,
  ClipboardList,
  Info,
  Lightbulb,
  ListChecks,
  LifeBuoy,
  Save,
  Trash2
} from '@/lib/icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ALL_PROGRAM_ITEMS, CBT_MODULES, CBT_PROGRAM_SOURCES, CbtModule, Exercise, L, Lesson, findProgramItem } from '../data/cbtProgram';
import {
  CBT_PROGRESS_EVENT,
  ExerciseValues,
  FieldValue,
  addExerciseEntry,
  deleteExerciseEntry,
  getCbtProgress,
  getCurrentModule,
  getModuleProgress,
  getOverallProgress,
  markItemComplete,
  restoreCbtProgress,
  saveExerciseAnswers
} from '../services/cbtProgress';
import { completeProgramGoal } from '../services/goals';
import { flushVault } from '../services/patientVault';
import { Celebration } from '../components/common/Celebration';

const inputClass =
  'w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 p-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-violet-500';

export const RecoveryProgram: React.FC = () => {
  const { currentUser, updateCurrentUser } = useAuth();
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const tr = (x: L) => (isBn ? x.bn : x.en);
  const userId = currentUser?.id;

  const [params, setParams] = useSearchParams();
  const [progress, setProgress] = useState(() => getCbtProgress(userId));
  const [celebration, setCelebration] = useState({ show: false, title: '', subtitle: '', points: 0 });

  useEffect(() => {
    const refresh = () => setProgress(getCbtProgress(userId));
    refresh();
    window.addEventListener(CBT_PROGRESS_EVENT, refresh);
    return () => window.removeEventListener(CBT_PROGRESS_EVENT, refresh);
  }, [userId]);

  const itemId = params.get('item');
  const moduleId = params.get('module');
  const found = itemId ? findProgramItem(itemId) : null;
  const activeModule = found?.module || CBT_MODULES.find((m) => m.id === moduleId) || null;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [itemId, moduleId]);

  const go = (next: { item?: string; module?: string } | null) => {
    if (!next) setParams({});
    else if (next.item) setParams({ item: next.item });
    else if (next.module) setParams({ module: next.module });
  };

  const finishItem = (id: string) => {
    const already = Boolean(getCbtProgress(userId).completed[id]);
    // Complete today's matching goal first, so its points are awarded and synced.
    const res = already ? { success: false, pointsEarned: 0 } : completeProgramGoal(userId, id);
    markItemComplete(userId, id);
    setProgress(getCbtProgress(userId));
    if (already) return;
    if (res.success && res.pointsEarned && currentUser) {
      updateCurrentUser({ points: (currentUser.points || 0) + res.pointsEarned });
    }
    const overall = getOverallProgress(getCbtProgress(userId));
    if (overall.done === overall.total) {
      setCelebration({
        show: true,
        title: isBn ? 'পুরো প্রোগ্রাম সম্পন্ন!' : 'You finished the whole program!',
        subtitle: isBn
          ? 'অসাধারণ। আপনার রিল্যাপস প্রতিরোধ পরিকল্পনা নিয়মিত দেখুন, আর প্রতিদিনের লক্ষ্যগুলো চালিয়ে যান।'
          : 'Amazing work. Keep reviewing your relapse prevention plan and keep up your daily goals.',
        points: res.pointsEarned || 0
      });
    } else if (res.success && res.pointsEarned) {
      setCelebration({
        show: true,
        title: isBn ? 'আজকের CBT সেশন সম্পন্ন!' : "Today's CBT session is done!",
        subtitle: isBn ? `আপনি +${res.pointsEarned} পয়েন্ট পেয়েছেন।` : `You earned +${res.pointsEarned} points.`,
        points: res.pointsEarned
      });
    }
  };

  const nextAfter = (id: string) => {
    const idx = ALL_PROGRAM_ITEMS.findIndex((x) => x.item.id === id);
    return ALL_PROGRAM_ITEMS[idx + 1] || null;
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {found ? (
        found.item.kind === 'lesson' ? (
          <LessonView
            module={found.module}
            lesson={found.item}
            done={Boolean(progress.completed[found.item.id])}
            tr={tr}
            isBn={isBn}
            onBack={() => go({ module: found.module.id })}
            onDone={() => {
              finishItem(found.item.id);
              const n = nextAfter(found.item.id);
              go(n ? { item: n.item.id } : null);
            }}
          />
        ) : (
          <ExerciseView
            key={found.item.id}
            module={found.module}
            exercise={found.item}
            userId={userId}
            done={Boolean(progress.completed[found.item.id])}
            saved={progress.answers[found.item.id]}
            entries={progress.entries[found.item.id] || []}
            tr={tr}
            isBn={isBn}
            onBack={() => go({ module: found.module.id })}
            onSaved={() => finishItem(found.item.id)}
            onNext={() => {
              const n = nextAfter(found.item.id);
              go(n ? { item: n.item.id } : null);
            }}
          />
        )
      ) : activeModule ? (
        <ModuleView module={activeModule} progress={progress} tr={tr} isBn={isBn} go={go} />
      ) : (
        <Overview progress={progress} tr={tr} isBn={isBn} go={go} />
      )}

      <Celebration
        show={celebration.show}
        title={celebration.title}
        subtitle={celebration.subtitle}
        points={celebration.points}
        onClose={() => setCelebration((c) => ({ ...c, show: false }))}
      />
    </div>
  );
};

// ---------------------------------------------------------------- Overview
const Overview: React.FC<{
  progress: ReturnType<typeof getCbtProgress>;
  tr: (x: L) => string;
  isBn: boolean;
  go: (n: { item?: string; module?: string } | null) => void;
}> = ({ progress, tr, isBn, go }) => {
  const overall = getOverallProgress(progress);
  const current = getCurrentModule(progress);
  const nextItem = ALL_PROGRAM_ITEMS.find(({ item }) => !progress.completed[item.id]);

  return (
    <>
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-700 to-blue-700 text-white space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
          <Brain className="w-3.5 h-3.5" />
          {isBn ? 'কগনিটিভ বিহেভিওরাল থেরাপি' : 'Cognitive Behavioral Therapy'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{isBn ? 'CBT রিকভারি প্রোগ্রাম' : 'CBT Recovery Program'}</h1>
        <p className="text-sm text-violet-100 leading-relaxed max-w-2xl">
          {isBn
            ? 'আসক্তি থেকে সুস্থ হতে বিশ্বজুড়ে ব্যবহৃত CBT পদ্ধতির পূর্ণ প্রক্রিয়া, ৮টি মডিউলে। প্রতিটি মডিউলে ছোট পাঠ, ব্যক্তিগত ওয়ার্কশিট এবং প্রতিদিনের অনুশীলন আছে। প্রতিদিন একটি সেশন করলে প্রায় ৪-৫ সপ্তাহে শেষ হয়।'
            : 'The full CBT process used worldwide for addiction recovery, in 8 modules. Each module has short lessons, personal worksheets and daily practice. One session a day takes about 4-5 weeks.'}
        </p>
        <div>
          <div className="flex justify-between text-xs font-semibold mb-1.5">
            <span>{isBn ? `${overall.done}/${overall.total} ধাপ সম্পন্ন` : `${overall.done} of ${overall.total} steps done`}</span>
            <span>{overall.percent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all" style={{ width: `${overall.percent}%` }} />
          </div>
        </div>
        {nextItem && (
          <button
            onClick={() => go({ item: nextItem.item.id })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-violet-800 font-bold text-sm hover:bg-violet-50 transition"
          >
            {overall.done === 0 ? (isBn ? 'প্রোগ্রাম শুরু করুন' : 'Start the program') : isBn ? 'চালিয়ে যান' : 'Continue'}
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {CBT_MODULES.map((m) => {
          const mp = getModuleProgress(progress, m);
          const isCurrent = m.id === current.id && overall.done < overall.total;
          return (
            <button
              key={m.id}
              onClick={() => go({ module: m.id })}
              className={`text-left p-5 rounded-3xl border bg-white dark:bg-stone-900 transition hover:border-violet-400 ${
                isCurrent ? 'border-violet-500 ring-2 ring-violet-500/20' : 'border-stone-200 dark:border-stone-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                  {isBn ? `মডিউল ${m.number}` : `Module ${m.number}`}
                </span>
                {mp.done === mp.total ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {isBn ? 'সম্পন্ন' : 'Done'}
                  </span>
                ) : isCurrent ? (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200">
                    {isBn ? 'এখন চলছে' : 'Current'}
                  </span>
                ) : null}
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">{tr(m.title)}</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">{tr(m.subtitle)}</p>
              <div className="flex items-center gap-2 mt-3">
                <div className="flex-1 h-1.5 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                  <div className="h-full bg-violet-600 rounded-full" style={{ width: `${mp.percent}%` }} />
                </div>
                <span className="text-[11px] text-stone-500">
                  {mp.done}/{mp.total}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400 flex gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-stone-500" />
        <div className="space-y-2">
          <p>{tr(CBT_PROGRAM_SOURCES)}</p>
          <p>
            {isBn ? 'আপনার উত্তরগুলো শুধু এই ডিভাইসে, লক করা অবস্থায় থাকে। লগ আউট বা ঝটপট প্রস্থানের পর আবার লগ ইন না করলে পড়া যায় না। ' : 'Your answers are saved only on this device, in locked form. After you log out or use Quick Exit, they can only be read by logging in again. '}
            <Link to="/emergency" className="font-semibold text-rose-700 dark:text-rose-400 hover:underline">
              {isBn ? 'এখনই সাহায্য দরকার?' : 'Need help right now?'}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
};

// ---------------------------------------------------------------- Module
const ModuleView: React.FC<{
  module: CbtModule;
  progress: ReturnType<typeof getCbtProgress>;
  tr: (x: L) => string;
  isBn: boolean;
  go: (n: { item?: string; module?: string } | null) => void;
}> = ({ module, progress, tr, isBn, go }) => {
  const mp = getModuleProgress(progress, module);
  const idx = CBT_MODULES.findIndex((m) => m.id === module.id);
  const nextModule = CBT_MODULES[idx + 1];

  return (
    <>
      <button onClick={() => go(null)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-violet-700">
        <ArrowLeft className="w-4 h-4" /> {isBn ? 'সব মডিউল' : 'All modules'}
      </button>

      <div className="space-y-2">
        <div className="text-xs font-bold text-violet-700 dark:text-violet-300">{isBn ? `মডিউল ${module.number} / ৮` : `Module ${module.number} of 8`}</div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100">{tr(module.title)}</h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">{tr(module.subtitle)}</p>
      </div>

      <div className="p-4 rounded-2xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/60 text-sm text-violet-900 dark:text-violet-200">
        <span className="font-bold">{isBn ? 'এই মডিউলের লক্ষ্য: ' : 'Goal of this module: '}</span>
        {tr(module.goal)}
      </div>

      <div className="space-y-3">
        {module.items.map((item, i) => {
          const done = Boolean(progress.completed[item.id]);
          const Icon = item.kind === 'lesson' ? BookOpen : ClipboardList;
          return (
            <button
              key={item.id}
              onClick={() => go({ item: item.id })}
              className="w-full text-left p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:border-violet-400 transition flex items-center gap-4"
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  done ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300'
                }`}
              >
                {done ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[11px] font-semibold text-stone-500">
                  {i + 1}. {item.kind === 'lesson' ? (isBn ? 'পাঠ' : 'Lesson') : isBn ? 'ওয়ার্কশিট' : 'Worksheet'} · {item.minutes}{' '}
                  {isBn ? 'মিনিট' : 'min'}
                  {item.kind === 'exercise' && item.repeatable ? (isBn ? ' · বারবার ব্যবহারযোগ্য' : ' · reusable') : ''}
                </span>
                <span className="block font-bold text-sm text-stone-900 dark:text-stone-100">{tr(item.title)}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
            </button>
          );
        })}
      </div>

      <div className="p-5 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-3">
        <h2 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-emerald-600" />
          {isBn ? 'এই মডিউলের দৈনিক অনুশীলন' : 'Daily practice for this module'}
        </h2>
        <p className="text-xs text-stone-500">
          {isBn
            ? 'এই মডিউলে থাকার সময় এগুলো আপনার Daily Goals-এ আসবে।'
            : 'While you are on this module, these show up in your Daily Goals.'}
        </p>
        <ul className="space-y-2 text-sm text-stone-700 dark:text-stone-300">
          {module.practice.map((p, i) => (
            <li key={i} className="flex gap-2">
              <Circle className="w-3 h-3 mt-1.5 shrink-0 text-emerald-500" />
              <span>{tr(p)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center justify-between text-xs text-stone-500">
        <span>
          {mp.done}/{mp.total} {isBn ? 'সম্পন্ন' : 'done'}
        </span>
        {nextModule && (
          <button onClick={() => go({ module: nextModule.id })} className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-300 hover:underline">
            {isBn ? `পরের মডিউল: ${nextModule.title.bn}` : `Next module: ${nextModule.title.en}`}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </>
  );
};

// ---------------------------------------------------------------- Lesson
const LessonView: React.FC<{
  module: CbtModule;
  lesson: Lesson;
  done: boolean;
  tr: (x: L) => string;
  isBn: boolean;
  onBack: () => void;
  onDone: () => void;
}> = ({ module, lesson, done, tr, isBn, onBack, onDone }) => (
  <>
    <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-violet-700">
      <ArrowLeft className="w-4 h-4" /> {isBn ? `মডিউল ${module.number}: ${module.title.bn}` : `Module ${module.number}: ${module.title.en}`}
    </button>

    <article className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-5">
      <div className="space-y-1">
        <div className="text-xs font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" />
          {isBn ? `পাঠ · ${lesson.minutes} মিনিট` : `Lesson · ${lesson.minutes} min read`}
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-stone-100">{tr(lesson.title)}</h1>
      </div>

      <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">
        {lesson.paragraphs.map((p, i) => (
          <p key={i}>{tr(p)}</p>
        ))}
      </div>

      {lesson.example && (
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 text-sm text-blue-900 dark:text-blue-200">
          <div className="font-bold text-xs mb-1">{isBn ? 'উদাহরণ' : 'Example'}</div>
          {tr(lesson.example)}
        </div>
      )}

      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60">
        <div className="font-bold text-sm text-amber-900 dark:text-amber-200 flex items-center gap-1.5 mb-2">
          <Lightbulb className="w-4 h-4" /> {isBn ? 'মূল কথা' : 'Key points'}
        </div>
        <ul className="space-y-1.5 text-sm text-amber-900 dark:text-amber-100">
          {lesson.keyPoints.map((k, i) => (
            <li key={i} className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{tr(k)}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>

    <div className="flex justify-end">
      <button
        onClick={onDone}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-sm shadow-md transition"
      >
        <CheckCircle2 className="w-4 h-4" />
        {done ? (isBn ? 'পরের ধাপ' : 'Next step') : isBn ? 'পড়া শেষ, পরের ধাপে যান' : 'Done reading, next step'}
      </button>
    </div>
  </>
);

// ---------------------------------------------------------------- Exercise
const ExerciseView: React.FC<{
  module: CbtModule;
  exercise: Exercise;
  userId: string | number | undefined;
  done: boolean;
  saved?: ExerciseValues;
  entries: { id: string; date: string; values: ExerciseValues }[];
  tr: (x: L) => string;
  isBn: boolean;
  onBack: () => void;
  onSaved: () => void;
  onNext: () => void;
}> = ({ module, exercise, userId, done, saved, entries, tr, isBn, onBack, onSaved, onNext }) => {
  const initial = useMemo<ExerciseValues>(() => {
    if (!exercise.repeatable && saved) return saved;
    const v: ExerciseValues = {};
    exercise.fields.forEach((f) => {
      v[f.id] = f.type === 'list' ? Array.from({ length: f.rows || 3 }, () => '') : f.type === 'scale' ? 5 : '';
    });
    return v;
  }, [exercise, saved]);

  const [values, setValues] = useState<ExerciseValues>(initial);
  const [message, setMessage] = useState<string | null>(null);

  const set = (id: string, v: FieldValue) => setValues((prev) => ({ ...prev, [id]: v }));

  const hasContent = Object.values(values).some((v) =>
    Array.isArray(v) ? v.some((x) => x.trim()) : typeof v === 'string' ? v.trim() : false
  );

  const handleSave = async () => {
    if (!hasContent) {
      setMessage(isBn ? 'অন্তত একটি প্রশ্নের উত্তর লিখুন।' : 'Please answer at least one question.');
      return;
    }
    const before = getCbtProgress(userId);
    if (exercise.repeatable) {
      addExerciseEntry(userId, exercise.id, values);
    } else {
      saveExerciseAnswers(userId, exercise.id, values);
    }
    if (!(await flushVault())) {
      // Keep what they typed on screen, and do not leave a half-saved copy in the list.
      restoreCbtProgress(userId, before);
      setMessage(
        isBn
          ? 'সেভ করা যায়নি। এই ডিভাইসে জায়গা খালি আছে কিনা দেখে আবার চেষ্টা করুন।'
          : 'Could not save. Check that this device has free space, then try again.'
      );
      return;
    }
    if (exercise.repeatable) setValues(initial);
    setMessage(isBn ? 'সেভ হয়েছে।' : 'Saved.');
    onSaved();
  };

  const fieldLabel = (fid: string) => {
    const f = exercise.fields.find((x) => x.id === fid);
    return f ? tr(f.label) : fid;
  };

  return (
    <>
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-violet-700">
        <ArrowLeft className="w-4 h-4" /> {isBn ? `মডিউল ${module.number}: ${module.title.bn}` : `Module ${module.number}: ${module.title.en}`}
      </button>

      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5" />
            {isBn ? `ওয়ার্কশিট · ${exercise.minutes} মিনিট` : `Worksheet · ${exercise.minutes} min`}
            {done && (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 ml-2">
                <CheckCircle2 className="w-3.5 h-3.5" /> {isBn ? 'সম্পন্ন' : 'Done'}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-stone-100">{tr(exercise.title)}</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">{tr(exercise.intro)}</p>
        </div>

        <div className="space-y-4">
          {exercise.fields.map((f) => (
            <div key={f.id} className="space-y-1.5">
              <label htmlFor={`${exercise.id}-${f.id}`} className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                {tr(f.label)}
              </label>
              {f.type === 'text' && (
                <input
                  id={`${exercise.id}-${f.id}`}
                  className={inputClass}
                  maxLength={300}
                  value={String(values[f.id] ?? '')}
                  onChange={(e) => set(f.id, e.target.value)}
                />
              )}
              {f.type === 'textarea' && (
                <textarea
                  id={`${exercise.id}-${f.id}`}
                  className={inputClass}
                  rows={3}
                  maxLength={2000}
                  value={String(values[f.id] ?? '')}
                  onChange={(e) => set(f.id, e.target.value)}
                />
              )}
              {f.type === 'scale' && (
                <div className="flex items-center gap-3">
                  <input
                    id={`${exercise.id}-${f.id}`}
                    type="range"
                    min={0}
                    max={10}
                    value={Number(values[f.id] ?? 5)}
                    onChange={(e) => set(f.id, Number(e.target.value))}
                    className="flex-1 accent-violet-600"
                  />
                  <span className="w-10 text-center font-bold text-violet-700 dark:text-violet-300">{Number(values[f.id] ?? 5)}</span>
                </div>
              )}
              {f.type === 'list' && (
                <div className="space-y-2" id={`${exercise.id}-${f.id}`}>
                  {(Array.isArray(values[f.id]) ? (values[f.id] as string[]) : []).map((row, i, arr) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-xs font-bold text-stone-400 w-4">{i + 1}.</span>
                      <input
                        className={inputClass}
                        maxLength={300}
                        aria-label={`${tr(f.label)} ${i + 1}`}
                        value={row}
                        onChange={(e) => {
                          const copy = [...arr];
                          copy[i] = e.target.value;
                          set(f.id, copy);
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {message && <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{message}</div>}

        <div className="flex flex-col sm:flex-row gap-3 sm:justify-end pt-2">
          <button
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-sm shadow-md transition"
          >
            <Save className="w-4 h-4" />
            {exercise.repeatable ? (isBn ? 'নতুন এন্ট্রি সেভ করুন' : 'Save new entry') : isBn ? 'সেভ করুন' : 'Save'}
          </button>
          {done && (
            <button
              onClick={onNext}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border border-violet-300 dark:border-violet-800 text-violet-800 dark:text-violet-200 font-semibold text-sm hover:bg-violet-50 dark:hover:bg-violet-950/40 transition"
            >
              {isBn ? 'পরের ধাপ' : 'Next step'} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {exercise.repeatable && entries.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-bold text-base text-stone-900 dark:text-stone-100">
            {isBn ? `আগের এন্ট্রি (${entries.length})` : `Past entries (${entries.length})`}
          </h2>
          {entries.map((e) => (
            <div key={e.id} className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-500">
                  {new Date(e.date).toLocaleString(isBn ? 'bn-BD' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
                <button
                  onClick={() => deleteExerciseEntry(userId, exercise.id, e.id)}
                  aria-label={isBn ? 'মুছুন' : 'Delete entry'}
                  className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {Object.entries(e.values).map(([k, v]) => {
                const text = Array.isArray(v) ? v.filter((x) => x.trim()).join(' · ') : String(v);
                if (!text.trim()) return null;
                return (
                  <div key={k} className="text-stone-700 dark:text-stone-300">
                    <span className="font-semibold">{fieldLabel(k)}: </span>
                    {text}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      <Link
        to="/relapse-support"
        className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-xs text-rose-800 dark:text-rose-200 hover:underline"
      >
        <LifeBuoy className="w-4 h-4 shrink-0" />
        {isBn ? 'এখন ক্রেভিং বা কঠিন সময় যাচ্ছে? জেন্টল সাপোর্ট পেজে যান।' : 'Having a craving or a hard moment right now? Open Gentle Support.'}
      </Link>
    </>
  );
};
