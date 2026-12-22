import { z } from 'zod';

// Zod's faster mode builds code with eval, which the site's Content-Security-Policy blocks.
z.config({ jitless: true });

/* ------------------------------------------------------------------ *
 * Shared Zod schemas for every Pathway form.
 * Mirrors backend/src/validation so users see the same rules early.
 * ------------------------------------------------------------------ */

export type FieldErrors = Record<string, string>;

/** Strip spaces / dashes and a leading +88 so "+880 1712-345678" -> "01712345678". */
export function normalizeBdPhone(value: string): string {
  let v = String(value ?? '').replace(/[\s()-]/g, '');
  if (v.startsWith('+88')) v = v.slice(3);
  else if (v.startsWith('88') && v.length === 13) v = v.slice(2);
  return v;
}

/** Keep only digits and cap at 11, for phone inputs' onChange. */
export function sanitizePhoneInput(value: string): string {
  return value.replace(/[^\d]/g, '').slice(0, 11);
}

export const bdPhone = z
  .string()
  .transform(normalizeBdPhone)
  .refine((v) => /^\d+$/.test(v), { message: 'Phone number can only contain digits.' })
  .refine((v) => v.length <= 11, { message: 'Phone number cannot be more than 11 digits.' })
  .refine((v) => /^01[3-9]\d{8}$/.test(v), {
    message: 'Enter a valid 11 digit Bangladeshi mobile number (e.g. 01712345678).',
  });

/** Optional phone: empty string allowed. */
export const optionalBdPhone = z.union([z.literal(''), bdPhone]);

export const email = z
  .string()
  .trim()
  .min(1, 'Email is required.')
  .max(254, 'Email is too long.')
  .email('Enter a valid email address.');

export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password cannot be more than 128 characters.');

export const fullName = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters.')
  .max(100, 'Full name cannot be more than 100 characters.');

const reqText = (label: string, max = 255) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} cannot be more than ${max} characters.`);
const optText = (label: string, max = 255) =>
  z.string().trim().max(max, `${label} cannot be more than ${max} characters.`);

const numberInRange = (label: string, min: number, max: number) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => (v === '' ? NaN : Number(v)))
    .refine((v) => Number.isFinite(v), { message: `${label} must be a number.` })
    .refine((v) => v >= min, { message: `${label} cannot be less than ${min}.` })
    .refine((v) => v <= max, { message: `${label} cannot be more than ${max}.` });

const matchPasswords = <T extends { password: string; confirmPassword: string }>(d: T, ctx: z.RefinementCtx) => {
  if (d.password !== d.confirmPassword) {
    ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match.' });
  }
};

/* ---------------------------- Auth ---------------------------- */
export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required.'),
});

export const signUpSchema = z
  .object({
    fullName,
    email,
    phone: optionalBdPhone,
    city: optText('City', 100),
    password,
    confirmPassword: z.string(),
  })
  .superRefine(matchPasswords);

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password, confirmPassword: z.string() })
  .superRefine(matchPasswords);

export const doctorRegisterSchema = z
  .object({
    fullName,
    email,
    phone: z.string().trim().min(1, 'Phone number is required.').pipe(bdPhone),
    password,
    confirmPassword: z.string(),
    licenseNumber: reqText('BMDC / license number', 50),
    qualifications: reqText('Medical degree', 255),
    hospital: reqText('Hospital affiliation', 255),
    designation: optText('Designation', 150),
    city: optText('City', 100),
    bio: optText('Bio', 3000),
    experienceYears: numberInRange('Experience years', 0, 70),
    fee: numberInRange('Consultation fee', 0, 100000),
  })
  .superRefine(matchPasswords);

/* ---------------------------- Profile ---------------------------- */
export const profileSchema = z.object({
  fullName,
  phone: optionalBdPhone,
  city: optText('City', 100),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    password: z.string().min(8, 'New password must be at least 8 characters.').max(128),
    confirmPassword: z.string(),
  })
  .superRefine(matchPasswords);

export const doctorProfileSchema = z.object({
  fullName,
  phone: optionalBdPhone,
  city: optText('City', 100),
  address: optText('Address', 255),
  hospital: reqText('Hospital', 190),
  designation: optText('Designation', 150),
  subSpecialization: optText('Sub-specialization', 150),
  languages: optText('Languages', 255),
  bio: optText('Bio', 3000),
  experienceYears: numberInRange('Experience years', 0, 70),
  fee: numberInRange('Consultation fee', 0, 100000),
});

/* ---------------------------- Booking / payment ---------------------------- */
export const bookingSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a date.'),
  time: z.string().trim().min(1, 'Please choose a time slot.'),
  concerns: optText('Concerns', 2000),
});

export const manualPaymentSchema = z.object({
  transactionId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{6,30}$/, 'Transaction ID must be 6-30 letters or numbers (from your payment SMS).'),
  payerNumber: bdPhone,
});

/* ---------------------------- Contact / reports ---------------------------- */
export const trustedContactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100, 'Name cannot be more than 100 characters.'),
  relationship: optText('Relationship', 60),
  phone: bdPhone,
});

export const contactSchema = z.object({
  name: optText('Name', 100),
  contactInfo: z
    .string()
    .trim()
    .min(1, 'Email or mobile number is required.')
    .refine((v) => (v.includes('@') ? email.safeParse(v).success : bdPhone.safeParse(v).success), {
      message: 'Enter a valid email or an 11 digit mobile number (e.g. 01712345678).',
    }),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(2000, 'Message cannot be more than 2000 characters.'),
});

export const reportSchema = z.object({
  title: reqText('Title', 150),
  reportType: optText('Report type', 80),
  notes: optText('Notes', 2000),
});

/* ---------------------------- Admin ---------------------------- */
export const adminCreateSchema = z.object({
  fullName,
  email,
  password,
});

export const adminDoctorSchema = z.object({
  fullName,
  email,
  phone: optionalBdPhone,
  password,
  licenseNumber: reqText('License number', 50),
  experienceYears: numberInRange('Experience years', 0, 70),
  fee: numberInRange('Consultation fee', 0, 100000),
});

export const platformSettingsSchema = z.object({
  siteName: z.string().trim().min(1, 'Site name is required.').max(100, 'Site name cannot be more than 100 characters.'),
  supportEmail: email,
  emergencyPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{3,20}$/, 'Helpline must be 3-20 digits (e.g. 999 or 16263).'),
});

export const testEmailSchema = z.object({ to: email });

/* ---------------------------- Helper ---------------------------- */
/**
 * Run a schema and return either the parsed data or a { field: message } map
 * (first message per field), ready to show under each input.
 */
export function validateForm<S extends z.ZodType>(
  schema: S,
  values: unknown
): { ok: true; data: z.output<S>; errors: FieldErrors } | { ok: false; errors: FieldErrors; firstError: string } {
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data, errors: {} };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length ? issue.path.join('.') : '_';
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors, firstError: result.error.issues[0]?.message || 'Please check the form.' };
}
