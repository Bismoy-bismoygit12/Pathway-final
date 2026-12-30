// Three widely used screening questionnaires: PHQ-9 (low mood), GAD-7 (anxiety) and AUDIT (alcohol use).
// PHQ-9 and GAD-7 are free to use without permission; AUDIT is published by the World Health Organization.
// They are screening tools. A score points to what is worth talking about; it is never a diagnosis.
// The Bangla wording below is our own plain translation and should be checked by a clinician against
// the validated Bangla versions before the scores are used for clinical decisions.

export type InstrumentId = 'phq9' | 'gad7' | 'audit';

export interface Text {
  en: string;
  bn: string;
}

export interface Option {
  label: Text;
  value: number;
}

export interface Question {
  text: Text;
  /** When absent, the questionnaire's shared options are used. */
  options?: Option[];
}

export type BandTone = 'calm' | 'watch' | 'care' | 'urgent';

export interface Band {
  /** Highest score that still falls in this band. */
  upTo: number;
  label: Text;
  tone: BandTone;
  note: Text;
}

export interface Instrument {
  id: InstrumentId;
  name: Text;
  about: Text;
  /** Read before every question. */
  stem: Text;
  minutes: number;
  maxScore: number;
  /** Days to wait before the next one is suggested. Taking it sooner is still allowed. */
  repeatDays: number;
  options: Option[];
  questions: Question[];
  bands: Band[];
  /** From this score up, talking to a doctor is suggested. */
  talkToDoctorFrom: number;
}

const FREQUENCY_2_WEEKS: Option[] = [
  { value: 0, label: { en: 'Not at all', bn: 'একদমই না' } },
  { value: 1, label: { en: 'Several days', bn: 'কয়েক দিন' } },
  { value: 2, label: { en: 'More than half the days', bn: 'অর্ধেকের বেশি দিন' } },
  { value: 3, label: { en: 'Nearly every day', bn: 'প্রায় প্রতিদিন' } }
];

const STEM_2_WEEKS: Text = {
  en: 'Over the last 2 weeks, how often have you been bothered by this?',
  bn: 'গত ২ সপ্তাহে এই সমস্যাটি আপনাকে কত ঘন ঘন ভুগিয়েছে?'
};

const AUDIT_YEAR: Option[] = [
  { value: 0, label: { en: 'Never', bn: 'কখনোই না' } },
  { value: 1, label: { en: 'Less than monthly', bn: 'মাসে একবারেরও কম' } },
  { value: 2, label: { en: 'Monthly', bn: 'মাসে একবার' } },
  { value: 3, label: { en: 'Weekly', bn: 'সপ্তাহে একবার' } },
  { value: 4, label: { en: 'Daily or almost daily', bn: 'প্রতিদিন বা প্রায় প্রতিদিন' } }
];

const AUDIT_YES_NO: Option[] = [
  { value: 0, label: { en: 'No', bn: 'না' } },
  { value: 2, label: { en: 'Yes, but not in the last year', bn: 'হ্যাঁ, তবে গত এক বছরে নয়' } },
  { value: 4, label: { en: 'Yes, during the last year', bn: 'হ্যাঁ, গত এক বছরের মধ্যে' } }
];

export const INSTRUMENTS: Record<InstrumentId, Instrument> = {
  phq9: {
    id: 'phq9',
    name: { en: 'Mood check (PHQ-9)', bn: 'মনের অবস্থা (PHQ-9)' },
    about: { en: '9 short questions about low mood over the last 2 weeks.', bn: 'গত ২ সপ্তাহের মন খারাপ নিয়ে ৯টি ছোট প্রশ্ন।' },
    stem: STEM_2_WEEKS,
    minutes: 3,
    maxScore: 27,
    repeatDays: 14,
    options: FREQUENCY_2_WEEKS,
    questions: [
      { text: { en: 'Little interest or pleasure in doing things', bn: 'কোনো কাজে আগ্রহ বা আনন্দ কম পাওয়া' } },
      { text: { en: 'Feeling down, depressed, or hopeless', bn: 'মন খারাপ, বিষণ্ণ বা আশাহীন লাগা' } },
      { text: { en: 'Trouble falling or staying asleep, or sleeping too much', bn: 'ঘুম আসতে বা ঘুম ধরে রাখতে সমস্যা, অথবা অতিরিক্ত ঘুমানো' } },
      { text: { en: 'Feeling tired or having little energy', bn: 'ক্লান্ত লাগা বা শক্তি কম পাওয়া' } },
      { text: { en: 'Poor appetite or overeating', bn: 'খিদে কমে যাওয়া অথবা অতিরিক্ত খাওয়া' } },
      {
        text: {
          en: 'Feeling bad about yourself, or that you are a failure or have let yourself or your family down',
          bn: 'নিজেকে খারাপ মনে হওয়া, অথবা মনে হওয়া যে আপনি ব্যর্থ বা নিজেকে কিংবা পরিবারকে হতাশ করেছেন'
        }
      },
      {
        text: {
          en: 'Trouble concentrating on things, such as reading the newspaper or watching television',
          bn: 'কোনো কিছুতে মনোযোগ দিতে সমস্যা, যেমন পত্রিকা পড়া বা টিভি দেখার সময়'
        }
      },
      {
        text: {
          en: 'Moving or speaking so slowly that other people could have noticed. Or the opposite: being so fidgety or restless that you have been moving around a lot more than usual',
          bn: 'এত ধীরে নড়াচড়া বা কথা বলা যে অন্যরা খেয়াল করতে পারে। অথবা উল্টোটা: এত অস্থির বা ছটফটে লাগা যে স্বাভাবিকের চেয়ে অনেক বেশি নড়াচড়া করছেন'
        }
      },
      {
        text: {
          en: 'Thoughts that you would be better off dead, or of hurting yourself in some way',
          bn: 'মনে হওয়া যে মরে গেলেই ভালো হতো, অথবা কোনোভাবে নিজের ক্ষতি করার চিন্তা'
        }
      }
    ],
    bands: [
      { upTo: 4, tone: 'calm', label: { en: 'Minimal', bn: 'খুব সামান্য' }, note: { en: 'Few signs of low mood right now.', bn: 'এই মুহূর্তে মন খারাপের লক্ষণ খুব কম।' } },
      { upTo: 9, tone: 'watch', label: { en: 'Mild', bn: 'হালকা' }, note: { en: 'Some signs of low mood. Keep an eye on how you feel.', bn: 'মন খারাপের কিছু লক্ষণ আছে। নিজের অনুভূতির দিকে খেয়াল রাখুন।' } },
      { upTo: 14, tone: 'care', label: { en: 'Moderate', bn: 'মাঝারি' }, note: { en: 'Low mood is weighing on you. Talking to a doctor can help.', bn: 'মন খারাপ আপনাকে ভোগাচ্ছে। একজন ডাক্তারের সঙ্গে কথা বললে উপকার হতে পারে।' } },
      { upTo: 19, tone: 'care', label: { en: 'Moderately high', bn: 'বেশ বেশি' }, note: { en: 'This is a heavy load to carry alone. Please talk to a doctor soon.', bn: 'এই ভার একা বহন করা কঠিন। দয়া করে শিগগিরই একজন ডাক্তারের সঙ্গে কথা বলুন।' } },
      { upTo: 27, tone: 'urgent', label: { en: 'High', bn: 'অনেক বেশি' }, note: { en: 'You are going through a lot. Please talk to a doctor as soon as you can.', bn: 'আপনি অনেক কষ্টের মধ্য দিয়ে যাচ্ছেন। যত তাড়াতাড়ি সম্ভব একজন ডাক্তারের সঙ্গে কথা বলুন।' } }
    ],
    talkToDoctorFrom: 10
  },
  gad7: {
    id: 'gad7',
    name: { en: 'Worry check (GAD-7)', bn: 'দুশ্চিন্তা (GAD-7)' },
    about: { en: '7 short questions about worry and tension over the last 2 weeks.', bn: 'গত ২ সপ্তাহের দুশ্চিন্তা ও অস্থিরতা নিয়ে ৭টি ছোট প্রশ্ন।' },
    stem: STEM_2_WEEKS,
    minutes: 2,
    maxScore: 21,
    repeatDays: 14,
    options: FREQUENCY_2_WEEKS,
    questions: [
      { text: { en: 'Feeling nervous, anxious or on edge', bn: 'নার্ভাস, উদ্বিগ্ন বা অস্থির লাগা' } },
      { text: { en: 'Not being able to stop or control worrying', bn: 'দুশ্চিন্তা থামাতে বা নিয়ন্ত্রণ করতে না পারা' } },
      { text: { en: 'Worrying too much about different things', bn: 'নানা বিষয় নিয়ে অতিরিক্ত দুশ্চিন্তা করা' } },
      { text: { en: 'Trouble relaxing', bn: 'আরাম করতে বা শান্ত হতে সমস্যা' } },
      { text: { en: 'Being so restless that it is hard to sit still', bn: 'এত অস্থির লাগা যে স্থির হয়ে বসে থাকা কঠিন' } },
      { text: { en: 'Becoming easily annoyed or irritable', bn: 'সহজেই বিরক্ত হওয়া বা মেজাজ খারাপ হওয়া' } },
      { text: { en: 'Feeling afraid, as if something awful might happen', bn: 'ভয় লাগা, যেন খুব খারাপ কিছু ঘটতে পারে' } }
    ],
    bands: [
      { upTo: 4, tone: 'calm', label: { en: 'Minimal', bn: 'খুব সামান্য' }, note: { en: 'Few signs of worry right now.', bn: 'এই মুহূর্তে দুশ্চিন্তার লক্ষণ খুব কম।' } },
      { upTo: 9, tone: 'watch', label: { en: 'Mild', bn: 'হালকা' }, note: { en: 'Some worry. The breathing and grounding tools may help.', bn: 'কিছুটা দুশ্চিন্তা আছে। শ্বাসের ব্যায়াম ও গ্রাউন্ডিং কাজে লাগতে পারে।' } },
      { upTo: 14, tone: 'care', label: { en: 'Moderate', bn: 'মাঝারি' }, note: { en: 'Worry is taking up a lot of room. Talking to a doctor can help.', bn: 'দুশ্চিন্তা আপনার অনেকটা জায়গা নিয়ে নিচ্ছে। একজন ডাক্তারের সঙ্গে কথা বললে উপকার হতে পারে।' } },
      { upTo: 21, tone: 'urgent', label: { en: 'High', bn: 'অনেক বেশি' }, note: { en: 'This much worry is hard to live with. Please talk to a doctor soon.', bn: 'এত দুশ্চিন্তা নিয়ে চলা কঠিন। দয়া করে শিগগিরই একজন ডাক্তারের সঙ্গে কথা বলুন।' } }
    ],
    talkToDoctorFrom: 10
  },
  audit: {
    id: 'audit',
    name: { en: 'Alcohol check (AUDIT)', bn: 'অ্যালকোহল (AUDIT)' },
    about: { en: '10 questions about drinking over the last year.', bn: 'গত এক বছরের মদ্যপান নিয়ে ১০টি প্রশ্ন।' },
    stem: { en: 'Think about the last year.', bn: 'গত এক বছরের কথা ভাবুন।' },
    minutes: 3,
    maxScore: 40,
    repeatDays: 90,
    options: AUDIT_YEAR,
    questions: [
      {
        text: { en: 'How often do you have a drink containing alcohol?', bn: 'আপনি কত ঘন ঘন অ্যালকোহলযুক্ত পানীয় পান করেন?' },
        options: [
          { value: 0, label: { en: 'Never', bn: 'কখনোই না' } },
          { value: 1, label: { en: 'Monthly or less', bn: 'মাসে একবার বা তারও কম' } },
          { value: 2, label: { en: '2 to 4 times a month', bn: 'মাসে ২ থেকে ৪ বার' } },
          { value: 3, label: { en: '2 to 3 times a week', bn: 'সপ্তাহে ২ থেকে ৩ বার' } },
          { value: 4, label: { en: '4 or more times a week', bn: 'সপ্তাহে ৪ বার বা তার বেশি' } }
        ]
      },
      {
        text: {
          en: 'How many drinks containing alcohol do you have on a typical day when you are drinking?',
          bn: 'যেদিন পান করেন, সেদিন সাধারণত কত গ্লাস (ড্রিংক) পান করেন?'
        },
        options: [
          { value: 0, label: { en: '1 or 2', bn: '১ বা ২' } },
          { value: 1, label: { en: '3 or 4', bn: '৩ বা ৪' } },
          { value: 2, label: { en: '5 or 6', bn: '৫ বা ৬' } },
          { value: 3, label: { en: '7 to 9', bn: '৭ থেকে ৯' } },
          { value: 4, label: { en: '10 or more', bn: '১০ বা তার বেশি' } }
        ]
      },
      { text: { en: 'How often do you have six or more drinks on one occasion?', bn: 'একবারে ছয় বা তার বেশি ড্রিংক কত ঘন ঘন পান করেন?' } },
      {
        text: {
          en: 'How often during the last year have you found that you were not able to stop drinking once you had started?',
          bn: 'গত এক বছরে কত ঘন ঘন এমন হয়েছে যে একবার শুরু করার পর আর থামতে পারেননি?'
        }
      },
      {
        text: {
          en: 'How often during the last year have you failed to do what was normally expected of you because of drinking?',
          bn: 'গত এক বছরে মদ্যপানের কারণে কত ঘন ঘন আপনার স্বাভাবিক দায়িত্ব পালন করতে পারেননি?'
        }
      },
      {
        text: {
          en: 'How often during the last year have you needed a first drink in the morning to get yourself going after a heavy drinking session?',
          bn: 'গত এক বছরে বেশি পান করার পরের সকালে নিজেকে চালু করতে কত ঘন ঘন আবার পান করতে হয়েছে?'
        }
      },
      {
        text: {
          en: 'How often during the last year have you had a feeling of guilt or remorse after drinking?',
          bn: 'গত এক বছরে পান করার পর কত ঘন ঘন অপরাধবোধ বা অনুশোচনা হয়েছে?'
        }
      },
      {
        text: {
          en: 'How often during the last year have you been unable to remember what happened the night before because of your drinking?',
          bn: 'গত এক বছরে মদ্যপানের কারণে কত ঘন ঘন আগের রাতের ঘটনা মনে করতে পারেননি?'
        }
      },
      {
        text: { en: 'Have you or someone else been injured because of your drinking?', bn: 'আপনার মদ্যপানের কারণে আপনি বা অন্য কেউ কি কখনো আহত হয়েছেন?' },
        options: AUDIT_YES_NO
      },
      {
        text: {
          en: 'Has a relative, friend, doctor, or other health care worker been concerned about your drinking or suggested you cut down?',
          bn: 'কোনো আত্মীয়, বন্ধু, ডাক্তার বা স্বাস্থ্যকর্মী কি আপনার মদ্যপান নিয়ে উদ্বেগ জানিয়েছেন বা কমাতে বলেছেন?'
        },
        options: AUDIT_YES_NO
      }
    ],
    bands: [
      { upTo: 7, tone: 'calm', label: { en: 'Lower risk', bn: 'কম ঝুঁকি' }, note: { en: 'Drinking does not look like a risk for you right now.', bn: 'এই মুহূর্তে মদ্যপান আপনার জন্য ঝুঁকি বলে মনে হচ্ছে না।' } },
      { upTo: 15, tone: 'watch', label: { en: 'Risky', bn: 'ঝুঁকিপূর্ণ' }, note: { en: 'Your drinking may be starting to harm you. Cutting down would help.', bn: 'মদ্যপান হয়তো আপনার ক্ষতি করতে শুরু করেছে। কমালে উপকার হবে।' } },
      { upTo: 19, tone: 'care', label: { en: 'Harmful', bn: 'ক্ষতিকর' }, note: { en: 'Drinking is likely harming your health. Talking to a doctor can help.', bn: 'মদ্যপান সম্ভবত আপনার স্বাস্থ্যের ক্ষতি করছে। একজন ডাক্তারের সঙ্গে কথা বললে উপকার হতে পারে।' } },
      { upTo: 40, tone: 'urgent', label: { en: 'Possible dependence', bn: 'নির্ভরশীলতার সম্ভাবনা' }, note: { en: 'Please talk to a doctor. Stopping suddenly on your own can be unsafe.', bn: 'দয়া করে একজন ডাক্তারের সঙ্গে কথা বলুন। নিজে নিজে হঠাৎ বন্ধ করা নিরাপদ নাও হতে পারে।' } }
    ],
    talkToDoctorFrom: 8
  }
};

export const INSTRUMENT_ORDER: InstrumentId[] = ['phq9', 'gad7', 'audit'];

/** Index of the PHQ-9 question about thoughts of death or self-harm. */
export const PHQ9_SELF_HARM_INDEX = 8;

export function optionsFor(instrument: Instrument, index: number): Option[] {
  return instrument.questions[index].options || instrument.options;
}

export function bandFor(instrument: Instrument, score: number): Band {
  return instrument.bands.find((b) => score <= b.upTo) || instrument.bands[instrument.bands.length - 1];
}

/**
 * AUDIT: someone who never drinks is not asked about the last year's drinking (questions 2 to 8),
 * as the WHO manual says. Those questions count as zero.
 */
export function nextQuestionIndex(id: InstrumentId, index: number, answers: (number | undefined)[]): number {
  if (id === 'audit' && index === 0 && answers[0] === 0) return 8;
  return index + 1;
}

export function previousQuestionIndex(id: InstrumentId, index: number, answers: (number | undefined)[]): number {
  if (id === 'audit' && index === 8 && answers[0] === 0) return 0;
  return index - 1;
}

export function totalScore(id: InstrumentId, answers: (number | undefined)[]): number {
  const skipped = id === 'audit' && answers[0] === 0;
  return answers.reduce<number>((sum, value, i) => sum + (skipped && i >= 1 && i <= 7 ? 0 : value || 0), 0);
}
