'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { Link } from '@/lib/router';
import { Award, Check, Lock, ShieldCheck, User } from '@/lib/icons';
import { MascotAvatar } from '@/components/chat/ChatMascot';

/** Who drives the road: the purple companion, or the small car. */
const TRAVELLER = 'mascot' as 'mascot' | 'car';

export interface HighwayDoctor {
  id: string | number;
  name: string;
  qualifications?: string;
  photo?: string;
}

/** The small preview that opens when the traveller reaches a station. */
const StationCard: React.FC<{ index: number; isBn: boolean; doctor?: HighwayDoctor }> = ({ index, isBn, doctor }) => {
  if (index === 0) {
    return (
      <div className="hw-card">
        <div className="flex items-center gap-3">
          <span className="hw-card-avatar"><User className="w-5 h-5" weight="fill" /></span>
          <div className="min-w-0">
            <div className="hw-card-strong truncate">{isBn ? 'আপনার ডাকনাম' : 'Your nickname'}</div>
            <div className="hw-card-mute flex items-center gap-1">
              <Lock className="w-3 h-3 shrink-0" weight="fill" />
              {isBn ? 'আসল নাম গোপন' : 'Real name hidden'}
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (index === 1) {
    const tasks = isBn
      ? ['নির্দেশিত শ্বাস-প্রশ্বাস', '১০ মিনিট খোলা হাওয়ায় হাঁটা', 'ঠান্ডা পানিতে সতেজ হওয়া']
      : ['Guided breathing', '10-minute fresh air walk', 'Cool water reset'];
    return (
      <div className="hw-card">
        <div className="hw-card-mute mb-2">{isBn ? 'আজকের কাজ' : "Today's steps"}</div>
        <ul className="space-y-1.5">
          {tasks.map((task, i) => (
            <li key={task} className="hw-task" style={{ ['--i' as string]: i }}>
              <span className="hw-tick"><Check className="w-3 h-3" weight="bold" /></span>
              <span>{task}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (index === 2) {
    return (
      <div className="hw-card">
        <div className="flex items-center gap-3">
          {doctor?.photo ? (
            <img src={doctor.photo} alt="" className="hw-card-photo" />
          ) : (
            <span className="hw-card-avatar"><ShieldCheck className="w-5 h-5" weight="fill" /></span>
          )}
          <div className="min-w-0 flex-1">
            <div className="hw-card-strong truncate">{doctor?.name || (isBn ? 'যাচাইকৃত সাইকিয়াট্রিস্ট' : 'Verified psychiatrist')}</div>
            <div className="hw-card-mute truncate">{doctor?.qualifications || (isBn ? 'অনলাইন বা সরাসরি' : 'Online or in person')}</div>
          </div>
        </div>
        <Link to={doctor ? `/doctors/${doctor.id}` : '/doctors'} className="hw-card-btn">
          {isBn ? 'বুক করুন' : 'Book'}
        </Link>
      </div>
    );
  }
  if (index === 3) {
    return (
      <div className="hw-card">
        <div className="flex items-center gap-3">
          <span className="hw-badge"><Award className="w-5 h-5" weight="fill" /></span>
          <div className="min-w-0">
            <div className="hw-card-strong">{isBn ? 'ব্যাজ ও পয়েন্ট' : 'Badges and points'}</div>
            <div className="hw-card-mute">{isBn ? 'পিছিয়ে পড়লেও কিছু মুছে যায় না' : 'A setback never wipes them'}</div>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export interface HighwayStep {
  key: string | number;
  number: string | number;
  title: string;
  description: string;
}

/**
 * The home page steps drawn as a highway: each step is a station, and scrolling
 * drives a small car along the road from one station to the next. The road runs
 * left to right on wide screens and top to bottom on phones.
 */
export const StepsHighway: React.FC<{ steps: HighwayStep[]; isBn?: boolean; doctor?: HighwayDoctor }> = ({
  steps,
  isBn = false,
  doctor,
}) => {
  const { reducedMotion } = useTheme();
  const trackRef = useRef<HTMLOListElement>(null);
  const [reached, setReached] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const noMotion = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setStill(noMotion);

    let frame = 0;
    const update = () => {
      frame = 0;
      const nodes = Array.from(track.querySelectorAll<HTMLElement>('.hw-sign'));
      if (nodes.length === 0) return;
      const box = track.getBoundingClientRect();
      const horizontal = window.matchMedia('(min-width: 1024px)').matches;
      const centers = nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return horizontal ? r.left + r.width / 2 - box.left : r.top + r.height / 2 - box.top;
      });
      const first = centers[0];
      const last = centers[centers.length - 1];
      const vh = window.innerHeight;

      let progress = 1;
      if (!noMotion) {
        progress = horizontal
          ? // the whole road is on screen at once: drive it over about half a screen of scrolling
            (vh * 0.82 - box.top) / (vh * 0.5)
          : // on phones the road is tall: keep the car level with where the reader is
            (vh * 0.62 - (box.top + first)) / Math.max(1, last - first);
        progress = Math.min(1, Math.max(0, progress));
      }

      const car = first + (last - first) * progress;
      track.style.setProperty('--hw-start', `${first}px`);
      track.style.setProperty('--hw-car', `${car}px`);
      const count = centers.filter((c) => car >= c - 3).length;
      setReached((prev) => (prev === count ? prev : count));
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    const observer = new ResizeObserver(queue);
    observer.observe(track);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      observer.disconnect();
    };
  }, [reducedMotion, steps.length]);

  return (
    <ol ref={trackRef} className={`hw ${still ? 'hw-still' : ''}`}>
      <li className="hw-road" aria-hidden="true">
        <span className="hw-road-lit" />
        {TRAVELLER === 'car' && (
          <span className="hw-car">
            <svg viewBox="0 0 44 22" className="hw-car-svg">
              <path d="M44 4 L78 -6 L78 28 L44 18 Z" fill="url(#hwBeam)" />
              <rect x="1" y="2" width="42" height="18" rx="8" fill="url(#hwBody)" />
              <rect x="13" y="5" width="17" height="12" rx="4" fill="#1b1310" opacity="0.72" />
              <rect x="39" y="4.5" width="3" height="4.5" rx="1.5" fill="#fff6d8" />
              <rect x="39" y="13" width="3" height="4.5" rx="1.5" fill="#fff6d8" />
              <rect x="2" y="5" width="2.2" height="4" rx="1" fill="#ff5a3c" />
              <rect x="2" y="13" width="2.2" height="4" rx="1" fill="#ff5a3c" />
              <defs>
                <linearGradient id="hwBody" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#ffb347" />
                  <stop offset="1" stopColor="#f26a1b" />
                </linearGradient>
                <linearGradient id="hwBeam" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffe7a8" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#ffe7a8" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </span>
        )}
      </li>
      {/* outside the road, so the road's faded ends do not clip the companion */}
      {TRAVELLER === 'mascot' && (
        <li className="hw-rider" aria-hidden="true">
          <MascotAvatar happy className="hw-rider-svg" />
        </li>
      )}

      {steps.map((step, idx) => (
        <li key={step.key} className={`hw-stop ${idx < reached ? 'hw-stop-on' : ''}`}>
          <div className="hw-sign font-display">{step.number}</div>
          <h3 className="hw-title">{step.title}</h3>
          <p className="hw-text">{step.description}</p>
          <StationCard index={idx} isBn={isBn} doctor={doctor} />
        </li>
      ))}
    </ol>
  );
};
