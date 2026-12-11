import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { LiveKitRoom, VideoConference, RoomAudioRenderer } from '@livekit/components-react';
import '@livekit/components-styles';
import { HelpCircle, PhoneCall, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { fetchAppointmentsFromBackend } from '../services/appointments';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { GetHelpModal } from '../components/common/GetHelpModal';
import { Appointment } from '../types';

interface VideoSession {
  token: string;
  url: string;
  roomName: string;
  role: 'doctor' | 'patient';
}

export const VideoCall: React.FC = () => {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const isDoctor = currentUser?.role === 'doctor';

  const [apt, setApt] = useState<Appointment | null>(null);
  const [session, setSession] = useState<VideoSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isHelpTroubleOpen, setIsHelpTroubleOpen] = useState(false);
  const [isCrisisModalOpen, setIsCrisisModalOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const leavingRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetchAppointmentsFromBackend().then((list) => {
      if (active) setApt(list.find((a) => a.id === appointmentId) || null);
    });
    api.post('/video/token', { appointmentId }).then((res) => {
      if (!active) return;
      if (res.success && res.data?.token && res.data?.url) {
        setSession(res.data as VideoSession);
      } else {
        setError(res.error || 'Could not start the video call.');
      }
    });
    return () => {
      active = false;
    };
  }, [appointmentId]);

  useEffect(() => {
    if (!connected) return;
    const timer = setInterval(() => setCallDuration((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [connected]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Where each person goes after leaving the room.
  const goAfterCall = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    if (isDoctor) navigate('/dashboard/doctor');
    else if (apt) navigate(`/post-visit/${apt.id}`);
    else navigate('/visits');
  }, [isDoctor, apt, navigate]);

  // Doctor only: close the consultation for both sides.
  const handleEndConsultation = async () => {
    if (!apt || ending) return;
    setEnding(true);
    const rawId = String(apt.id).replace('apt-', '');
    await api.patch(`/doctor/me/appointments/${rawId}/status`, {
      status: 'completed',
      doctorNote: 'Video consultation completed.',
    });
    setSession(null); // unmounting LiveKitRoom disconnects
    goAfterCall();
  };

  const otherName = isDoctor
    ? (apt as any)?.patientName || 'Patient'
    : apt?.doctorName || 'Doctor';

  return (
    <div
      className="relative h-[100dvh] bg-stone-950 text-stone-100 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden"
      data-lk-theme="default"
    >
      {/* Top bar: timer, who you're with, help */}
      <div className="flex items-center justify-between gap-3 z-20 shrink-0">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-900/80 border border-stone-800 text-xs">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          <span className="font-mono font-semibold">{formatTimer(callDuration)}</span>
          <span className="text-stone-400">&bull;</span>
          <span className="text-stone-300 truncate max-w-[140px] sm:max-w-none">{otherName}</span>
        </div>

        <div className="flex items-center gap-2">
          {isDoctor && session && (
            <button
              onClick={handleEndConsultation}
              disabled={ending}
              className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">End consultation</span>
            </button>
          )}
          <button
            onClick={() => setIsCrisisModalOpen(true)}
            className="px-3 py-1.5 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('app.getHelpNow')}</span>
          </button>
          <button
            onClick={() => setIsHelpTroubleOpen(true)}
            className="p-2 rounded-full bg-stone-900/80 border border-stone-800 text-stone-300 hover:text-white"
            title="Having trouble with audio or video?"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Call area */}
      <div className="relative flex-1 min-h-0 rounded-3xl overflow-hidden border border-stone-800 bg-stone-900">
        {error ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 p-6">
            <AlertCircle className="w-8 h-8 text-rose-400" />
            <p className="text-sm text-stone-200 max-w-sm">{error}</p>
            <Link
              to={isDoctor ? '/dashboard/doctor' : '/visits'}
              className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold"
            >
              Go back
            </Link>
          </div>
        ) : !session ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-stone-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Connecting to your secure room...</span>
          </div>
        ) : (
          <LiveKitRoom
            serverUrl={session.url}
            token={session.token}
            connect
            video
            audio
            onConnected={() => setConnected(true)}
            onDisconnected={() => {
              setConnected(false);
              goAfterCall();
            }}
            onError={(e) => setError(e.message || 'Video connection failed.')}
            onMediaDeviceFailure={() =>
              setError(
                'Camera or microphone is blocked. Please allow access in your browser settings and reload this page.'
              )
            }
            style={{ height: '100%' }}
          >
            <VideoConference />
            <RoomAudioRenderer />
          </LiveKitRoom>
        )}
      </div>

      {!isDoctor && (
        <div className="text-center shrink-0">
          <button
            onClick={() => {
              leavingRef.current = true;
              setSession(null);
              navigate('/my-day');
            }}
            className="text-stone-400 hover:text-stone-200 text-xs underline py-1"
          >
            Leave quietly
          </button>
        </div>
      )}

      {/* Having Trouble Drawer */}
      {isHelpTroubleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm"
        >
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 max-w-sm w-full space-y-3 text-stone-200">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-white">Having Connection Trouble?</h3>
              <button
                onClick={() => setIsHelpTroubleOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs text-stone-400 leading-relaxed list-disc pl-4 space-y-1">
              <li>If video freezes, turn your camera off with the camera button. Audio keeps working and uses much less data.</li>
              <li>If nobody can hear you, check the small arrow next to the mic button and pick the right microphone.</li>
              <li>If the other person's video is stuck, reload this page. You will rejoin the same room.</li>
            </ul>
          </div>
        </div>
      )}

      <GetHelpModal isOpen={isCrisisModalOpen} onClose={() => setIsCrisisModalOpen(false)} />
    </div>
  );
};
