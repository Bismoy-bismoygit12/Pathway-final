'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, X, AlertCircle, Sparkles, Lightbulb, PenLine } from '@/lib/icons';
import { Goal } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

interface GoalPlayerModalProps {
  goal: Goal | null;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (goal: Goal, reflection?: string) => void;
}

export const GoalPlayerModal: React.FC<GoalPlayerModalProps> = ({ goal, isOpen, onClose, onComplete }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [activeStep, setActiveStep] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [minTimeWarning, setMinTimeWarning] = useState<string | null>(null);
  const [reflection, setReflection] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveStep(0);
      setElapsedSeconds(0);
      setIsRunning(true);
      setMinTimeWarning(null);
      setReflection('');
    }
  }, [isOpen, goal]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isOpen && isRunning) {
      interval = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOpen, isRunning]);

  if (!isOpen || !goal) return null;

  const totalTargetSeconds = (goal.durationMinutes || 3) * 60;
  const progressPercent = Math.min((elapsedSeconds / totalTargetSeconds) * 100, 100);
  const steps = goal.steps || [];
  const why = isBn ? goal.whyItHelpsBn || goal.whyItHelps : goal.whyItHelps;
  const prompt = isBn ? goal.reflectionPromptBn || goal.reflectionPrompt : goal.reflectionPrompt;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleFinish = () => {
    if (elapsedSeconds < goal.minDurationSeconds) {
      setMinTimeWarning(
        isBn
          ? `অনুগ্রহ করে আরও ${goal.minDurationSeconds - elapsedSeconds} সেকেন্ড সময় দিন। তাড়াহুড়ো করার প্রয়োজন নেই।`
          : `Please take at least ${goal.minDurationSeconds - elapsedSeconds} more seconds to do this mindfully. There is no rush.`
      );
      return;
    }
    onComplete(goal, reflection);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm"
    >
      <div className="bg-white dark:bg-stone-900 rounded-3xl max-w-lg w-full max-h-[92vh] shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-blue-700 to-indigo-700 text-white relative shrink-0">
          <button
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close habit player'}
            className="absolute top-5 right-5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-medium mb-2">
            <Sparkles className="w-3.5 h-3.5 text-blue-200" />
            <span>+{goal.pointsReward} {isBn ? 'পয়েন্ট' : 'Points'}</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight pr-8">{isBn ? goal.titleBn : goal.title}</h3>
          <p className="text-blue-100 text-xs sm:text-sm mt-1">{isBn ? goal.descriptionBn : goal.description}</p>
        </div>

        <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto">
          {/* Timer */}
          <div className="text-center space-y-2">
            <div className="text-4xl sm:text-5xl font-mono font-bold tracking-tight text-blue-800 dark:text-blue-300">
              {formatTime(elapsedSeconds)}
            </div>
            <div className="text-xs text-stone-500">
              {isBn ? `লক্ষ্য: ${goal.durationMinutes} মিনিট` : `Target: ${goal.durationMinutes} min`}
            </div>
            <div className="w-full bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden mt-3">
              <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>

          {/* Why it helps */}
          {why && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 flex gap-2.5">
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <div className="font-bold mb-0.5">{isBn ? 'কেন এটা কাজে লাগে' : 'Why this helps'}</div>
                <p className="leading-relaxed">{why}</p>
              </div>
            </div>
          )}

          {/* Steps */}
          {steps.length > 0 && (
            <div className="bg-stone-50 dark:bg-stone-800/40 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 mb-2">
                <span>
                  {isBn ? `ধাপ ${activeStep + 1} / ${steps.length}` : `Step ${activeStep + 1} of ${steps.length}`}
                </span>
              </div>

              <p className="text-sm sm:text-base font-medium text-stone-900 dark:text-stone-100 leading-relaxed min-h-[50px] flex items-center">
                {isBn ? steps[activeStep]?.textBn : steps[activeStep]?.text}
              </p>

              <div className="flex gap-1 mt-3">
                {steps.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Step ${i + 1}`}
                    onClick={() => setActiveStep(i)}
                    className={`h-1.5 flex-1 rounded-full transition ${i <= activeStep ? 'bg-blue-600' : 'bg-stone-200 dark:bg-stone-700'}`}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-200/60 dark:border-stone-700/60 mt-3 text-xs">
                <button
                  type="button"
                  disabled={activeStep === 0}
                  onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                  className="text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 disabled:opacity-40"
                >
                  &larr; {isBn ? 'আগের ধাপ' : 'Previous Step'}
                </button>
                <button
                  type="button"
                  disabled={activeStep >= steps.length - 1}
                  onClick={() => setActiveStep((s) => Math.min(steps.length - 1, s + 1))}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:underline disabled:opacity-40"
                >
                  {isBn ? 'পরের ধাপ' : 'Next Step'} &rarr;
                </button>
              </div>
            </div>
          )}

          {/* Reflection */}
          {prompt && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                <PenLine className="w-3.5 h-3.5 text-blue-600" />
                {prompt} <span className="font-normal text-stone-400">({isBn ? 'ঐচ্ছিক' : 'optional'})</span>
              </span>
              <textarea
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                rows={3}
                maxLength={2000}
                className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 p-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
          )}

          {minTimeWarning && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{minTimeWarning}</span>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              onClick={() => setIsRunning(!isRunning)}
              aria-label={isRunning ? 'Pause' : 'Resume'}
              className="p-3 rounded-full border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
            >
              {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setElapsedSeconds(0)}
              aria-label="Reset timer"
              className="p-3 rounded-full border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            <button
              onClick={handleFinish}
              className="px-6 py-3 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-700/20 flex items-center gap-2 transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isBn ? 'সম্পন্ন হয়েছে' : 'Mark as Done'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
