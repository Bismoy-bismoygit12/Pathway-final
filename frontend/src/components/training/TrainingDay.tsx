'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, Check, CheckCircle2, Send } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { SafetyNotice, Text2, TrainingDayDetail, TrainingState, isSafety, training } from '../../services/training';
import { SafetyPanel, card, field, heading, muted, primaryBtn, quietBtn } from './shared';

interface Turn {
  role: 'user' | 'model';
  text: string;
}

/** One day: the lesson, a chat with the AI trainer about it, the task and the quiz. */
export const TrainingDay: React.FC<{
  day: number;
  aiReady: boolean;
  onBack: () => void;
  onState: (state: TrainingState) => void;
}> = ({ day, aiReady, onBack, onState }) => {
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const pick = (t: Text2) => t[language];

  const [detail, setDetail] = useState<TrainingDayDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [safety, setSafety] = useState<SafetyNotice | null>(null);

  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const chatEnd = useRef<HTMLDivElement>(null);

  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [taskNote, setTaskNote] = useState<string | null>(null);
  const [taskDone, setTaskDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  const [choices, setChoices] = useState<(number | null)[]>([]);
  const [tryAgain, setTryAgain] = useState<number[]>([]);
  const [quizDone, setQuizDone] = useState(false);
  const [quizNote, setQuizNote] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let alive = true;
    setDetail(null);
    setLoadError(null);
    training.day(day).then((res) => {
      if (!alive) return;
      if (!res.ok) return setLoadError(res.error);
      setDetail(res.data);
      setAnswer(res.data.work.taskAnswer);
      setFeedback(res.data.work.taskFeedback);
      setTaskDone(res.data.work.taskSubmitted);
      setQuizDone(res.data.work.quizPassed);
      setFinished(Boolean(res.data.work.completedAt));
      setChoices(res.data.lesson.quiz.map(() => null));
    });
    return () => {
      alive = false;
    };
  }, [day]);

  // The way to a person must be seen at once, wherever on the page the message was written.
  useEffect(() => {
    if (safety) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [safety]);

  useEffect(() => {
    const box = chatEnd.current?.parentElement;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
  }, [turns, asking]);

  const back = (
    <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">
      <ArrowLeft className="w-4 h-4" />
      {L('All lessons', 'সব লেসন')}
    </button>
  );

  if (loadError) {
    return (
      <div className="space-y-4">
        {back}
        <p className={`${card} text-sm font-semibold text-stone-800 dark:text-stone-200`} role="status">{loadError}</p>
      </div>
    );
  }
  if (!detail) return <p className={muted} role="status">{L('Loading...', 'লোড হচ্ছে...')}</p>;

  const { lesson } = detail;
  const locked = detail.paused;

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = question.trim();
    if (!text || asking) return;
    setAskError(null);
    setAsking(true);
    setQuestion('');
    const history = turns.slice(-8);
    setTurns((prev) => [...prev, { role: 'user', text }]);
    const res = await training.ask(day, text, history, language);
    setAsking(false);
    if (!res.ok) {
      setTurns((prev) => prev.slice(0, -1));
      setQuestion(text);
      return setAskError(res.error);
    }
    if (isSafety(res.data)) {
      // The message is not kept on screen or sent on; the way to a person comes first.
      setTurns((prev) => prev.slice(0, -1));
      return setSafety(res.data);
    }
    const reply = res.data.reply;
    setTurns((prev) => [...prev, { role: 'model', text: reply }]);
  };

  const handIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setTaskError(null);
    setSending(true);
    const res = await training.submitTask(day, answer, language);
    setSending(false);
    if (!res.ok) return setTaskError(res.error);
    if (isSafety(res.data)) return setSafety(res.data);
    setFeedback(res.data.feedback);
    setTaskNote(res.data.feedbackNote);
    setTaskDone(true);
    if (res.data.dayCompleted) setFinished(true);
    onState(res.data.state);
  };

  const checkQuiz = async () => {
    if (checking || choices.some((c) => c === null)) return;
    setChecking(true);
    const res = await training.submitQuiz(day, choices as number[], language);
    setChecking(false);
    if (!res.ok) return setQuizNote(res.error);
    setQuizNote(res.data.message);
    setTryAgain(res.data.tryAgain);
    if (res.data.passed) setQuizDone(true);
    if (res.data.dayCompleted) setFinished(true);
    onState(res.data.state);
  };

  const stepTitle = (n: number, text: string, done: boolean) => (
    <h2 className={`${heading} text-base flex items-center gap-2`}>
      <span className={`w-7 h-7 rounded-full text-xs font-bold inline-flex items-center justify-center ${done ? 'bg-emerald-600 text-white' : 'bg-violet-100 dark:bg-violet-500/20 text-violet-800 dark:text-violet-200'}`}>
        {done ? <Check className="w-4 h-4" /> : toBanglaDigits(n)}
      </span>
      {text}
    </h2>
  );

  return (
    <div className="space-y-5">
      {back}
      <header className="space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
          {pick(detail.track.title)} · {L(`Level ${lesson.level}`, `লেভেল ${toBanglaDigits(lesson.level)}`)} · {L(`Day ${day}`, `${toBanglaDigits(day)} নম্বর দিন`)}
        </p>
        <h1 className={`${heading} text-2xl sm:text-3xl`}>{pick(lesson.title)}</h1>
      </header>

      {safety && <SafetyPanel notice={safety} isBn={isBn} onClose={() => setSafety(null)} />}

      {locked && (
        <p className={`${card} text-sm font-semibold text-stone-800 dark:text-stone-200`}>
          {L('Your training is paused. You can read the lesson. Resume from the lessons page when you are ready to continue.', 'আপনার ট্রেনিং থামানো আছে। লেসনটি পড়তে পারবেন। চালিয়ে যেতে চাইলে লেসনের পাতা থেকে আবার চালু করুন।')}
        </p>
      )}

      {finished && (
        <p className="flex items-center gap-2.5 text-sm font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/20 rounded-2xl px-4 py-3">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {L('This day is finished. Well done.', 'এই দিনটি শেষ। দারুণ।')}
        </p>
      )}

      <section className={`${card} space-y-3`}>
        {stepTitle(1, L('Read the lesson', 'লেসনটি পড়ুন'), true)}
        <p className="text-sm text-stone-800 dark:text-stone-200 leading-relaxed">{pick(lesson.intro)}</p>
        <ul className="space-y-2">
          {lesson.points[language].map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-600 mt-2 shrink-0" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className={`${heading} text-base flex items-center gap-2`}>
          <Bot className="w-5 h-5 text-violet-600" />
          {L('Ask the AI trainer', 'AI ট্রেইনারকে জিজ্ঞেস করুন')}
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
          {L('An AI, not a person. It only helps with this lesson and cannot give health advice.', 'এটি AI, মানুষ নয়। এটি শুধু এই লেসন নিয়ে সাহায্য করে, স্বাস্থ্য নিয়ে পরামর্শ দিতে পারে না।')}
        </p>
        {!aiReady ? (
          <p className={muted}>{L('The AI trainer is not switched on yet. You can still do the task and the quiz.', 'AI ট্রেইনার এখনো চালু হয়নি। তবু টাস্ক ও কুইজ করতে পারবেন।')}</p>
        ) : (
          <>
            {turns.length > 0 && (
              <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1" aria-live="polite">
                {turns.map((turn, i) => (
                  <p
                    key={i}
                    className={`text-sm leading-relaxed whitespace-pre-wrap rounded-2xl px-4 py-2.5 ${
                      turn.role === 'user'
                        ? 'bg-violet-600 text-white ml-8'
                        : 'bg-stone-100 dark:bg-white/[0.06] text-stone-900 dark:text-stone-100 mr-8'
                    }`}
                  >
                    {turn.text}
                  </p>
                ))}
                {asking && <p className="text-xs text-stone-500 dark:text-stone-400">{L('The trainer is writing...', 'ট্রেইনার লিখছে...')}</p>}
                <div ref={chatEnd} />
              </div>
            )}
            <form onSubmit={ask} className="flex items-end gap-2">
              <label htmlFor="trainer-question" className="sr-only">{L('Your question', 'আপনার প্রশ্ন')}</label>
              <textarea
                id="trainer-question"
                rows={1}
                maxLength={1500}
                value={question}
                disabled={locked}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={L('Ask about this lesson', 'এই লেসন নিয়ে জিজ্ঞেস করুন')}
                className={field}
              />
              <button type="submit" disabled={!question.trim() || asking || locked} aria-label={L('Send', 'পাঠান')} className={`${primaryBtn} !px-4`}>
                <Send className="w-4 h-4" />
              </button>
            </form>
            {askError && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{askError}</p>}
          </>
        )}
      </section>

      <form onSubmit={handIn} className={`${card} space-y-3`}>
        {stepTitle(2, L('Do the task', 'টাস্কটি করুন'), taskDone)}
        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 leading-relaxed">{pick(lesson.task)}</p>
        <label htmlFor="task-answer" className="sr-only">{L('Your work', 'আপনার কাজ')}</label>
        <textarea
          id="task-answer"
          rows={7}
          maxLength={6000}
          value={answer}
          disabled={locked}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={L('Write your work here', 'এখানে আপনার কাজ লিখুন')}
          className={`${field} font-[inherit]`}
        />
        <button type="submit" disabled={answer.trim().length < 10 || sending || locked} className={taskDone ? quietBtn : primaryBtn}>
          {sending ? L('The trainer is reading...', 'ট্রেইনার পড়ছে...') : taskDone ? L('Hand in again', 'আবার জমা দিন') : L('Hand in', 'জমা দিন')}
        </button>
        {taskError && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{taskError}</p>}
        {taskNote && <p className={muted} role="status">{taskNote}</p>}
        {feedback && (
          <div className="rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-400/20 px-4 py-3 space-y-1" role="status">
            <p className="text-xs font-bold text-violet-800 dark:text-violet-200">{L('Feedback from the AI trainer', 'AI ট্রেইনারের ফিডব্যাক')}</p>
            <p className="text-sm text-stone-900 dark:text-stone-100 leading-relaxed whitespace-pre-wrap">{feedback}</p>
          </div>
        )}
      </form>

      <section className={`${card} space-y-4`}>
        {stepTitle(3, L('Short quiz', 'ছোট কুইজ'), quizDone)}
        {lesson.quiz.map((q, qi) => (
          <fieldset key={qi} className="space-y-2">
            <legend className="text-sm font-semibold text-stone-900 dark:text-stone-100 leading-relaxed">
              {toBanglaDigits(qi + 1)}. {pick(q.q)}
              {tryAgain.includes(qi) && !quizDone && (
                <span className="ml-2 text-xs font-bold text-amber-700 dark:text-amber-300">{L('Look at this one again', 'এটি আবার দেখুন')}</span>
              )}
            </legend>
            {q.options[language].map((option, oi) => (
              <label key={oi} className="flex items-center gap-3 min-h-[44px] px-4 py-2 rounded-2xl border border-stone-300 dark:border-white/15 text-sm text-stone-800 dark:text-stone-200 cursor-pointer">
                <input
                  type="radio"
                  name={`quiz-${qi}`}
                  disabled={quizDone || locked}
                  checked={choices[qi] === oi}
                  onChange={() => setChoices((prev) => prev.map((c, i) => (i === qi ? oi : c)))}
                  className="w-4 h-4 accent-violet-600"
                />
                <span className="break-all sm:break-normal">{option}</span>
              </label>
            ))}
          </fieldset>
        ))}
        {!quizDone && (
          <button type="button" disabled={checking || locked || choices.some((c) => c === null)} onClick={checkQuiz} className={primaryBtn}>
            {tryAgain.length ? L('Try again', 'আবার চেষ্টা করুন') : L('Check my answers', 'উত্তর মিলিয়ে দেখুন')}
          </button>
        )}
        {quizNote && <p className="text-sm font-semibold text-violet-800 dark:text-violet-200" role="status">{quizNote}</p>}
        {quizDone && !quizNote && <p className={muted}>{L('You finished this quiz.', 'এই কুইজটি আপনি শেষ করেছেন।')}</p>}
      </section>

      {finished && (
        <button type="button" onClick={onBack} className={primaryBtn}>{L('Back to all lessons', 'সব লেসনে ফিরে যান')}</button>
      )}
    </div>
  );
};
