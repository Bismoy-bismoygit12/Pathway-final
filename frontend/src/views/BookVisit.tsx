'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from '@/lib/router';
import {
  Video,
  Building2,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Download
} from '@/lib/icons';
import { fetchDoctorByIdFromBackend, fetchDoctorSlotsFromBackend } from '../services/doctors';
import { createAppointment, downloadAppointmentIcs } from '../services/appointments';
import { resolveMediaUrl } from '../services/api';
import { fetchPaymentConfig, submitManualPayment, PublicPaymentMethod } from '../services/payments';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ConsentSwitch } from '../components/common/ConsentSwitch';
import { FieldError } from '../components/common/FieldError';
import { bookingSchema, validateForm } from '../lib/validation';
import { Appointment, Doctor, DoctorSlot } from '../types';

export const BookVisit: React.FC = () => {
  const { doctorId } = useParams<{ doctorId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { t } = useLanguage();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loading, setLoading] = useState(true);

  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || '');
  const [selectedTime, setSelectedTime] = useState(searchParams.get('time') || '');
  const [mode, setMode] = useState<'online' | 'in_person'>('online');
  const [reason, setReason] = useState('');
  const [consentShare, setConsentShare] = useState(false);
  const [agreedPolicy, setAgreedPolicy] = useState(false);
  const [paymentChoice, setPaymentChoice] = useState<'bkash' | 'nagad' | 'cash' | 'later'>('later');
  const [payMethods, setPayMethods] = useState<PublicPaymentMethod[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Appointment | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    fetchPaymentConfig().then((cfg) => {
      const list = cfg?.methods || [];
      setPayMethods(list);
      if (list.length > 0) setPaymentChoice(list[0].id);
    });
  }, []);

  useEffect(() => {
    if (!doctorId) return;
    Promise.all([fetchDoctorByIdFromBackend(doctorId), fetchDoctorSlotsFromBackend(doctorId)]).then(
      ([docRes, slotRes]) => {
        setDoctor(docRes.doctor);
        setSlots(slotRes);
        if (!selectedDate && slotRes.length > 0) setSelectedDate(slotRes[0].date);
        if (!selectedTime && slotRes.length > 0) {
          const firstOpen = slotRes.find((s) => !s.isBooked);
          if (firstOpen) setSelectedTime(firstOpen.time);
        }
        setLoading(false);
      }
    );
  }, [doctorId]);

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-500">Loading booking details...</div>;
  }

  if (!doctor) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-xl font-bold">Doctor not found</h2>
        <Link to="/doctors" className="text-blue-700 underline text-sm mt-2 block">Back to doctors</Link>
      </div>
    );
  }

  const uniqueDates = Array.from(new Set(slots.map((s) => s.date)));

  const handleConfirmAndBook = async () => {
    if (!currentUser) return;
    setBookingError(null);
    const check = validateForm(bookingSchema, { date: selectedDate, time: selectedTime, concerns: reason });
    if (!check.ok) {
      setBookingError(check.firstError);
      setStep(check.errors.concerns ? 2 : 1);
      return;
    }
    setSubmitting(true);
    const res = await createAppointment({
      doctorId: doctor.id,
      date: selectedDate,
      time: selectedTime,
      mode,
      concerns: reason,
      consentToShareData: consentShare,
      paymentMethod: paymentChoice === 'later' ? 'bkash' : paymentChoice,
    });
    setSubmitting(false);

    if (!res.success || !res.appointment) {
      setBookingError(res.error || 'Could not book slot. Please pick another time.');
      setStep(1);
      return;
    }

    setConfirmedBooking(res.appointment);
    if (paymentChoice === 'cash') {
      await submitManualPayment({ purpose: 'consultation', appointmentId: res.appointment.id }, 'cash');
    }
    setStep(4);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-9 shadow-lg space-y-6">
        <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-slate-900 border flex items-center gap-3.5">
          <img src={resolveMediaUrl(doctor.photo)} alt={doctor.name} className="w-12 h-12 rounded-xl object-cover" />
          <div>
            <h4 className="font-bold text-sm">{doctor.name}</h4>
            <span className="text-xs text-stone-500">{doctor.hospital} &bull; ৳{doctor.feeBDT}</span>
          </div>
        </div>

        {bookingError && (
          <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{bookingError}</span>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-lg font-bold">1. Pick Date, Time & Mode</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {uniqueDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`p-2 rounded-xl border font-semibold ${
                    selectedDate === d ? 'bg-blue-700 text-white border-blue-700' : 'border-stone-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {slots
                .filter((s) => s.date === selectedDate)
                .map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={s.isBooked}
                    onClick={() => setSelectedTime(s.time)}
                    className={`p-2 rounded-xl border font-medium ${
                      s.isBooked
                        ? 'bg-stone-100 text-stone-400 line-through'
                        : selectedTime === s.time
                        ? 'bg-blue-50 border-blue-600 text-blue-800 font-bold'
                        : 'border-stone-200'
                    }`}
                  >
                    {s.time}
                  </button>
                ))}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setMode('online')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2 ${
                  mode === 'online' ? 'border-blue-600 bg-blue-50/60 font-bold' : ''
                }`}
              >
                <Video className="w-4 h-4 text-blue-600" />
                <span>Online</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('in_person')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2 ${
                  mode === 'in_person' ? 'border-blue-600 bg-blue-50/60 font-bold' : ''
                }`}
              >
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>In Person</span>
              </button>
            </div>
            <button
              onClick={() => setStep(2)}
              disabled={!selectedDate || !selectedTime}
              className="w-full py-3 rounded-2xl bg-blue-700 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <span>{t('common.next')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-lg font-bold">2. Consultation Reason & Consent</h2>
            <textarea
              rows={3}
              value={reason}
              maxLength={2000}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional note for the doctor..."
              className="w-full rounded-xl border p-3"
            />
            <FieldError message={reason.length >= 2000 ? 'Concerns cannot be more than 2000 characters.' : undefined} />
            <ConsentSwitch
              id="consent-share"
              label="Allow doctor to view my recovery progress summary"
              description="Shared medical reports are controlled individually in My Reports."
              checked={consentShare}
              onChange={setConsentShare}
            />
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input type="checkbox" checked={agreedPolicy} onChange={(e) => setAgreedPolicy(e.target.checked)} />
              <span>I agree to the 12-hour cancellation & privacy policy.</span>
            </label>
            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="px-4 py-3 rounded-2xl border">Back</button>
              <button
                onClick={() => setStep(3)}
                disabled={!agreedPolicy}
                className="flex-1 py-3 rounded-2xl bg-blue-700 text-white font-semibold disabled:opacity-40"
              >
                Proceed to Payment
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-lg font-bold">3. Payment (BDT {doctor.feeBDT})</h2>
            <div className="space-y-2">
              {(payMethods.length > 0
                ? payMethods.map((m) => ({
                    id: m.id,
                    label: m.id === 'cash' ? m.displayName : `${m.displayName} (pay after booking)`,
                  }))
                : [{ id: 'later', label: 'Pay later (online payment is not set up yet)' }]
              ).map((opt) => (
                <label key={opt.id} className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentChoice === opt.id}
                    onChange={() => setPaymentChoice(opt.id as any)}
                  />
                  <span className="font-semibold">{opt.label}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="px-4 py-3 rounded-2xl border">Back</button>
              <button
                onClick={handleConfirmAndBook}
                disabled={submitting}
                className="flex-1 py-3 rounded-2xl bg-blue-700 text-white font-bold"
              >
                {submitting ? 'Booking...' : `Confirm Booking (৳${doctor.feeBDT})`}
              </button>
            </div>
          </div>
        )}

        {step === 4 && confirmedBooking && (
          <div className="text-center space-y-5 py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-2xl font-bold">Appointment Requested!</h2>
            <p className="text-xs text-stone-500">
              Booking ID: <strong>{confirmedBooking.id}</strong> &bull; {confirmedBooking.date} at {confirmedBooking.time}
            </p>
            {(paymentChoice === 'bkash' || paymentChoice === 'nagad') && (
              <button
                onClick={() =>
                  navigate(
                    `/payment-gateway?type=appointment&appointmentId=${encodeURIComponent(confirmedBooking.id)}&method=${paymentChoice}`
                  )
                }
                className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
              >
                Pay ৳{doctor.feeBDT} now
              </button>
            )}
            {paymentChoice === 'cash' && (
              <p className="text-xs text-stone-600">Please pay the fee at the clinic on your visit day.</p>
            )}
            <div className="flex justify-center gap-3">
              <button onClick={() => downloadAppointmentIcs(confirmedBooking)} className="px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5">
                <Download className="w-4 h-4" />
                <span>Add to Calendar</span>
              </button>
              <button onClick={() => navigate('/dashboard/appointments')} className="px-5 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                My Appointments
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
