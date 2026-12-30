import { Doctor, DoctorReview, DoctorSlot } from '../types';
import { api } from './api';

export async function fetchDoctorsFromBackend(params?: {
  search?: string;
  specialty?: string;
  sortBy?: string;
}): Promise<Doctor[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.specialty && params.specialty !== 'all') query.set('specialty', params.specialty);
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  const qs = query.toString();
  const res = await api.get(`/doctors${qs ? `?${qs}` : ''}`);
  if (res.success && Array.isArray(res.data?.doctors)) {
    return res.data.doctors;
  }
  return [];
}

export async function fetchDoctorByIdFromBackend(id: string): Promise<{
  doctor: Doctor | null;
  availability: any[];
}> {
  const res = await api.get(`/doctors/${id}`);
  if (res.success && res.data?.doctor) {
    return {
      doctor: res.data.doctor,
      availability: res.data.availability || [],
    };
  }
  return { doctor: null, availability: [] };
}

export async function fetchDoctorSlotsFromBackend(doctorId: string): Promise<DoctorSlot[]> {
  const res = await api.get(`/doctors/${doctorId}/slots`);
  if (res.success && Array.isArray(res.data?.slots)) {
    return res.data.slots;
  }
  return [];
}

export async function fetchDoctorReviews(doctorId: string): Promise<{ count: number; average: number | null; reviews: DoctorReview[] }> {
  const res = await api.get(`/doctors/${doctorId}/reviews`);
  if (res.success && Array.isArray(res.data?.reviews)) {
    return { count: res.data.summary?.count || 0, average: res.data.summary?.average ?? null, reviews: res.data.reviews };
  }
  return { count: 0, average: null, reviews: [] };
}

export async function saveAppointmentReview(appointmentId: string, rating: number, comment: string) {
  return api.post(`/appointments/${encodeURIComponent(appointmentId)}/review`, { rating, comment });
}

export interface DoctorFilterOptions {
  searchQuery?: string;
  specialty?: string;
  language?: string;
  mode?: 'all' | 'online' | 'in_person';
  maxFee?: number;
  gender?: 'all' | 'female' | 'male';
  sortBy?: 'earliest' | 'lowestFee' | 'experience';
}

export function filterAndSortDoctorsList(source: Doctor[], options: DoctorFilterOptions): Doctor[] {
  let list = [...source];

  if (options.searchQuery?.trim()) {
    const q = options.searchQuery.toLowerCase();
    list = list.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.hospital?.toLowerCase().includes(q) ||
        d.city?.toLowerCase().includes(q) ||
        d.specialties.some((s) => s.toLowerCase().includes(q))
    );
  }

  if (options.specialty && options.specialty !== 'all') {
    list = list.filter((d) => d.specialties.includes(options.specialty!));
  }

  if (options.language && options.language !== 'all') {
    list = list.filter((d) => d.languages.includes(options.language!));
  }

  if (options.mode && options.mode !== 'all') {
    list = list.filter((d) => d.consultationModes.includes(options.mode as any));
  }

  if (options.gender && options.gender !== 'all') {
    list = list.filter((d) => d.gender === options.gender);
  }

  if (options.maxFee) {
    list = list.filter((d) => d.feeBDT <= options.maxFee!);
  }

  if (options.sortBy === 'lowestFee') {
    list.sort((a, b) => a.feeBDT - b.feeBDT);
  } else if (options.sortBy === 'experience') {
    list.sort((a, b) => b.experienceYears - a.experienceYears);
  }

  return list;
}

export function recommendDoctorsFromList(
  all: Doctor[],
  quiz: {
    concern: string;
    mode: 'online' | 'in_person' | 'any';
    genderPref: 'female' | 'male' | 'any';
  }
): Doctor[] {
  const scored = all.map((doc) => {
    let score = 0;
    if (quiz.concern === 'cravings' && doc.specialties.includes('Substance & Alcohol Recovery')) score += 5;
    if (quiz.concern === 'sleep' && doc.specialties.includes('Sleep & Insomnia')) score += 5;
    if (quiz.concern === 'depression' && doc.specialties.includes('Depression & Mood Care')) score += 5;
    if (quiz.concern === 'family' && doc.specialties.includes('Family & Caregiver Support')) score += 5;
    if (quiz.mode !== 'any' && doc.consultationModes.includes(quiz.mode as any)) score += 3;
    if (quiz.genderPref !== 'any' && doc.gender === quiz.genderPref) score += 2;
    return { doc, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((item) => item.doc);
}
