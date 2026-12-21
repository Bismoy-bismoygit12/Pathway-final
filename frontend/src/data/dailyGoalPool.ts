// Pools of daily recovery activities. Every day the plan picks a different
// item from each pool, so the user gets a fresh, balanced set of goals daily.
// The activities are standard CBT / relapse-prevention homework tasks.
import { GoalCategory, GoalTimeOfDay } from '../types';

export interface GoalTemplate {
  key: string;
  title: string;
  titleBn: string;
  category: GoalCategory;
  timeOfDay: GoalTimeOfDay;
  durationMinutes: number;
  minDurationSeconds: number;
  pointsReward: number;
  description: string;
  descriptionBn: string;
  whyItHelps: string;
  whyItHelpsBn: string;
  steps: { text: string; textBn: string }[];
  reflectionPrompt?: string;
  reflectionPromptBn?: string;
}

const s = (text: string, textBn: string) => ({ text, textBn });

// ------------------------------------------------------------ Morning
export const MORNING_POOL: GoalTemplate[] = [
  {
    key: 'am-intention',
    title: 'Morning Check-in and Intention',
    titleBn: 'সকালের চেক-ইন ও আজকের লক্ষ্য',
    category: 'mindfulness',
    timeOfDay: 'morning',
    durationMinutes: 4,
    minDurationSeconds: 30,
    pointsReward: 20,
    description: 'Rate your mood and craving, then set one clear intention for today.',
    descriptionBn: 'মন ও ক্রেভিং রেট করুন, তারপর আজকের জন্য একটি পরিষ্কার লক্ষ্য ঠিক করুন।',
    whyItHelps: 'Starting the day with awareness makes it easier to notice risk early and act on purpose instead of on autopilot.',
    whyItHelpsBn: 'সচেতনতা দিয়ে দিন শুরু করলে ঝুঁকি আগেভাগে চোখে পড়ে, আর অভ্যাসের বশে নয়, উদ্দেশ্য নিয়ে কাজ করা সহজ হয়।',
    steps: [
      s('Sit up, put both feet on the floor and take 3 slow breaths.', 'সোজা হয়ে বসুন, দুই পা মেঝেতে রাখুন এবং ৩টি ধীর শ্বাস নিন।'),
      s('Rate your mood from 0 to 10, and your craving from 0 to 10.', '০ থেকে ১০-এর মধ্যে মন কেমন আর ক্রেভিং কতটা, রেট করুন।'),
      s('Ask: what is one thing that could be hard today?', 'জিজ্ঞেস করুন: আজ কোন একটি জিনিস কঠিন হতে পারে?'),
      s('Set one intention, e.g. "Today I will call Mitu after work instead of going out."', 'একটি লক্ষ্য ঠিক করুন, যেমন "আজ কাজের পর বাইরে না গিয়ে মিতুকে ফোন করব।"')
    ],
    reflectionPrompt: 'My intention for today is...',
    reflectionPromptBn: 'আজকের জন্য আমার লক্ষ্য হলো...'
  },
  {
    key: 'am-risk-plan',
    title: 'Plan Today\'s High-Risk Moments',
    titleBn: 'আজকের ঝুঁকিপূর্ণ মুহূর্তের পরিকল্পনা',
    category: 'cbt',
    timeOfDay: 'morning',
    durationMinutes: 5,
    minDurationSeconds: 40,
    pointsReward: 25,
    description: 'Look at your day ahead, spot risky times, and decide in advance how you will handle them.',
    descriptionBn: 'সামনের দিনটা দেখুন, ঝুঁকিপূর্ণ সময়গুলো চিহ্নিত করুন, আর আগে থেকেই ঠিক করুন কীভাবে সামলাবেন।',
    whyItHelps: 'Decisions made in advance, while calm, are much stronger than decisions made in the middle of a craving.',
    whyItHelpsBn: 'শান্ত অবস্থায় আগে থেকে নেওয়া সিদ্ধান্ত ক্রেভিংয়ের মাঝে নেওয়া সিদ্ধান্তের চেয়ে অনেক শক্তিশালী।',
    steps: [
      s('Go through your day hour by hour: where will you be, and with whom?', 'ঘণ্টা ধরে দিনটা ভাবুন: কোথায় থাকবেন, কার সাথে?'),
      s('Mark any time that has been risky before (evenings, payday, certain people).', 'আগে ঝুঁকিপূর্ণ ছিল এমন সময়গুলো চিহ্নিত করুন (সন্ধ্যা, বেতনের দিন, নির্দিষ্ট মানুষ)।'),
      s('For each one, choose a plan: avoid it, bring someone, or have an exit.', 'প্রতিটির জন্য পরিকল্পনা বেছে নিন: এড়িয়ে যাওয়া, কাউকে সাথে নেওয়া, বা বের হওয়ার পথ রাখা।'),
      s('Write the plan for the riskiest moment below.', 'সবচেয়ে ঝুঁকিপূর্ণ মুহূর্তের পরিকল্পনা নিচে লিখুন।')
    ],
    reflectionPrompt: 'My riskiest moment today and my plan for it:',
    reflectionPromptBn: 'আজকের সবচেয়ে ঝুঁকিপূর্ণ মুহূর্ত এবং তার পরিকল্পনা:'
  },
  {
    key: 'am-reasons',
    title: 'Read My Reasons for Recovery',
    titleBn: 'সুস্থ হওয়ার কারণগুলো পড়ুন',
    category: 'mindfulness',
    timeOfDay: 'morning',
    durationMinutes: 3,
    minDurationSeconds: 25,
    pointsReward: 15,
    description: 'Remind yourself why you are doing this, before the day gets busy.',
    descriptionBn: 'দিন ব্যস্ত হওয়ার আগে নিজেকে মনে করিয়ে দিন কেন এটা করছেন।',
    whyItHelps: 'Motivation fades during the day. Re-reading your reasons keeps your long-term goals in front of short-term urges.',
    whyItHelpsBn: 'দিনের মধ্যে উৎসাহ কমে যায়। কারণগুলো আবার পড়লে সাময়িক ইচ্ছার সামনে দীর্ঘমেয়াদি লক্ষ্য থাকে।',
    steps: [
      s('Open your "My reasons for recovery" worksheet in the CBT Program, or think of your top 3 reasons.', 'CBT প্রোগ্রামে "সুস্থ হওয়ার আমার কারণগুলো" খুলুন, অথবা প্রধান ৩টি কারণ ভাবুন।'),
      s('Read each reason slowly, out loud if you can.', 'প্রতিটি কারণ ধীরে পড়ুন, পারলে জোরে।'),
      s('Picture one person or moment that each reason is about.', 'প্রতিটি কারণের সাথে জড়িত একজন মানুষ বা একটি মুহূর্ত কল্পনা করুন।'),
      s('Choose the one reason you will hold on to today.', 'আজ যে কারণটি আঁকড়ে ধরবেন, সেটি বেছে নিন।')
    ],
    reflectionPrompt: 'The reason I will hold on to today:',
    reflectionPromptBn: 'আজ যে কারণটি আঁকড়ে ধরব:'
  },
  {
    key: 'am-gratitude-start',
    title: 'Three Good Things to Start the Day',
    titleBn: 'দিন শুরুর তিনটি ভালো জিনিস',
    category: 'journal',
    timeOfDay: 'morning',
    durationMinutes: 3,
    minDurationSeconds: 25,
    pointsReward: 15,
    description: 'Name three things you are thankful for or looking forward to today.',
    descriptionBn: 'আজকের জন্য কৃতজ্ঞ এমন বা অপেক্ষা করছেন এমন তিনটি জিনিস লিখুন।',
    whyItHelps: 'Recovery brains tend to focus on what is missing. Gratitude practice gently trains attention toward what is going right.',
    whyItHelpsBn: 'সুস্থ হওয়ার সময় মন সাধারণত কী নেই তার দিকে তাকায়। কৃতজ্ঞতার অনুশীলন মনোযোগকে আলতোভাবে যা ভালো চলছে তার দিকে নেয়।',
    steps: [
      s('Think of one person you are thankful for.', 'এমন একজন মানুষের কথা ভাবুন যার জন্য আপনি কৃতজ্ঞ।'),
      s('Think of one thing about your body or health that works.', 'শরীর বা স্বাস্থ্যের এমন একটি দিক ভাবুন যা ভালো কাজ করছে।'),
      s('Think of one small thing you look forward to today.', 'আজকের এমন একটি ছোট জিনিস ভাবুন যার অপেক্ষায় আছেন।')
    ],
    reflectionPrompt: 'My three good things:',
    reflectionPromptBn: 'আমার তিনটি ভালো জিনিস:'
  },
  {
    key: 'am-halt',
    title: 'Morning HALT Check',
    titleBn: 'সকালের HALT পরীক্ষা',
    category: 'cbt',
    timeOfDay: 'morning',
    durationMinutes: 3,
    minDurationSeconds: 20,
    pointsReward: 15,
    description: 'Check if you are Hungry, Angry, Lonely or Tired, and fix what you can early.',
    descriptionBn: 'আপনি কি ক্ষুধার্ত, রাগান্বিত, একা বা ক্লান্ত? যা পারেন সকালেই ঠিক করুন।',
    whyItHelps: 'HALT states are some of the most common internal triggers. Catching them in the morning stops them from building up.',
    whyItHelpsBn: 'HALT অবস্থাগুলো সবচেয়ে সাধারণ ভেতরের ট্রিগার। সকালে ধরে ফেললে সারা দিনে জমে উঠতে পারে না।',
    steps: [
      s('Hungry: have you eaten? Plan a proper breakfast.', 'ক্ষুধা: খেয়েছেন? ঠিকমতো নাস্তার পরিকল্পনা করুন।'),
      s('Angry: is anything bothering you? Name it in one sentence.', 'রাগ: কিছু কি বিরক্ত করছে? এক বাক্যে নাম দিন।'),
      s('Lonely: who can you talk to today? Plan one contact.', 'একাকীত্ব: আজ কার সাথে কথা বলতে পারেন? একটি যোগাযোগের পরিকল্পনা করুন।'),
      s('Tired: how did you sleep? Plan a short rest if you need one.', 'ক্লান্তি: ঘুম কেমন হয়েছে? দরকার হলে একটু বিশ্রামের পরিকল্পনা করুন।')
    ],
    reflectionPrompt: 'Which HALT state showed up, and what will I do about it?',
    reflectionPromptBn: 'কোন HALT অবস্থা দেখা গেল, আর এর জন্য কী করব?'
  },
  {
    key: 'am-calm-start',
    title: 'Five-Minute Calm Start',
    titleBn: 'পাঁচ মিনিটের শান্ত শুরু',
    category: 'breathing',
    timeOfDay: 'morning',
    durationMinutes: 5,
    minDurationSeconds: 60,
    pointsReward: 20,
    description: 'Slow breathing and a body scan before you pick up your phone.',
    descriptionBn: 'ফোন হাতে নেওয়ার আগে ধীর শ্বাস ও বডি স্ক্যান।',
    whyItHelps: 'A calm nervous system in the morning lowers baseline stress, which makes cravings weaker all day.',
    whyItHelpsBn: 'সকালে শান্ত স্নায়ুতন্ত্র দিনের মূল চাপ কমায়, ফলে সারা দিন ক্রেভিং দুর্বল থাকে।',
    steps: [
      s('Keep your phone away for these five minutes.', 'এই পাঁচ মিনিট ফোন দূরে রাখুন।'),
      s('Breathe in for 4 counts, out for 6 counts, ten times.', '৪ গুনে শ্বাস নিন, ৬ গুনে ছাড়ুন, দশবার।'),
      s('Slowly scan from head to toes and notice any tension.', 'মাথা থেকে পা পর্যন্ত ধীরে খেয়াল করুন কোথায় টান আছে।'),
      s('Relax each tense spot on an out-breath.', 'শ্বাস ছাড়ার সময় প্রতিটি টানটান জায়গা ঢিলে করুন।')
    ]
  }
];

// ------------------------------------------------------------ Coping / craving skills
export const COPING_POOL: GoalTemplate[] = [
  {
    key: 'cope-urge-surf',
    title: 'Urge Surfing Practice',
    titleBn: 'আর্জ সার্ফিং অনুশীলন',
    category: 'craving',
    timeOfDay: 'day',
    durationMinutes: 8,
    minDurationSeconds: 90,
    pointsReward: 30,
    description: 'Practise watching an urge rise and fall like a wave, without acting on it.',
    descriptionBn: 'কাজ না করে, ঢেউয়ের মতো ইচ্ছা ওঠা-নামা দেখার অনুশীলন।',
    whyItHelps: 'Urge surfing is a core relapse-prevention skill. Practising when calm means you can use it when a real craving hits.',
    whyItHelpsBn: 'আর্জ সার্ফিং রিল্যাপস প্রতিরোধের মূল দক্ষতা। শান্ত অবস্থায় অনুশীলন করলে সত্যিকারের ক্রেভিংয়ে ব্যবহার করতে পারবেন।',
    steps: [
      s('Sit comfortably and close your eyes. Breathe normally.', 'আরাম করে বসুন, চোখ বন্ধ করুন। স্বাভাবিকভাবে শ্বাস নিন।'),
      s('Bring to mind a mild craving or any urge (to check your phone, to snack).', 'একটি হালকা ক্রেভিং বা যেকোনো ইচ্ছা মনে আনুন (ফোন দেখা, কিছু খাওয়া)।'),
      s('Notice where you feel it in your body: chest, throat, hands, stomach.', 'শরীরের কোথায় টের পাচ্ছেন খেয়াল করুন: বুক, গলা, হাত, পেট।'),
      s('Describe it to yourself: tight, warm, buzzing? How strong, 0-10?', 'নিজেকে বর্ণনা করুন: টানটান, গরম, ঝিমঝিম? কতটা তীব্র, ০-১০?'),
      s('Breathe into that spot. Imagine riding the urge like a wave on a surfboard.', 'সেই জায়গায় শ্বাস পাঠান। কল্পনা করুন সার্ফবোর্ডে চড়ে ঢেউটা পার হচ্ছেন।'),
      s('Keep watching until the strength drops. Notice that it did.', 'তীব্রতা না কমা পর্যন্ত দেখতে থাকুন। খেয়াল করুন যে এটা কমেছে।')
    ],
    reflectionPrompt: 'Where did I feel the urge, and how did it change?',
    reflectionPromptBn: 'ইচ্ছাটা কোথায় টের পেলাম, আর কীভাবে বদলাল?'
  },
  {
    key: 'cope-ddd',
    title: 'Delay, Distract, Decide Drill',
    titleBn: 'দেরি, মনোযোগ সরানো, সিদ্ধান্ত অনুশীলন',
    category: 'craving',
    timeOfDay: 'day',
    durationMinutes: 6,
    minDurationSeconds: 45,
    pointsReward: 25,
    description: 'Build your personal list of 15-minute distractions for when a craving comes.',
    descriptionBn: 'ক্রেভিং এলে ১৫ মিনিটের জন্য মনোযোগ সরানোর নিজের তালিকা তৈরি করুন।',
    whyItHelps: 'Most cravings fade within 15-30 minutes. Having ready-made distractions makes waiting them out realistic.',
    whyItHelpsBn: 'বেশিরভাগ ক্রেভিং ১৫-৩০ মিনিটে কমে যায়। তৈরি করা মনোযোগ সরানোর উপায় থাকলে অপেক্ষা করা বাস্তবসম্মত হয়।',
    steps: [
      s('Delay: practise saying "I will wait 15 minutes before I decide anything."', 'দেরি: বলার অনুশীলন করুন "কোনো সিদ্ধান্তের আগে ১৫ মিনিট অপেক্ষা করব।"'),
      s('Distract: list 5 activities that fully absorb you (shower, walk, game, cleaning, calling).', 'মনোযোগ সরানো: মন পুরোপুরি ডুবিয়ে রাখে এমন ৫টি কাজ লিখুন (গোসল, হাঁটা, গেম, পরিষ্কার, ফোন)।'),
      s('Decide: write what you want to remember when the 15 minutes are over.', 'সিদ্ধান্ত: ১৫ মিনিট শেষে কী মনে রাখতে চান তা লিখুন।'),
      s('Save the list somewhere you can see it quickly.', 'তালিকাটি দ্রুত দেখা যায় এমন জায়গায় রাখুন।')
    ],
    reflectionPrompt: 'My 5 go-to distractions:',
    reflectionPromptBn: 'আমার ৫টি মনোযোগ সরানোর উপায়:'
  },
  {
    key: 'cope-tape-forward',
    title: 'Play the Tape Forward',
    titleBn: 'টেপ সামনে চালান',
    category: 'thoughts',
    timeOfDay: 'day',
    durationMinutes: 5,
    minDurationSeconds: 45,
    pointsReward: 25,
    description: 'Imagine the full story of using, from the first minute to the next morning.',
    descriptionBn: 'নেশা করার পুরো গল্পটা কল্পনা করুন, প্রথম মিনিট থেকে পরদিন সকাল পর্যন্ত।',
    whyItHelps: 'Cravings only show the first good minutes. Playing the tape forward brings back the consequences your brain likes to skip.',
    whyItHelpsBn: 'ক্রেভিং শুধু প্রথম ভালো মিনিটগুলো দেখায়। টেপ সামনে চালালে মস্তিষ্ক যে পরিণতিগুলো এড়িয়ে যেতে চায় তা ফিরে আসে।',
    steps: [
      s('Picture the first few minutes of using, honestly.', 'নেশা করার প্রথম কয়েক মিনিট সৎভাবে কল্পনা করুন।'),
      s('Now continue: one hour later, where are you and how do you feel?', 'এবার চালিয়ে যান: এক ঘণ্টা পর আপনি কোথায়, কেমন লাগছে?'),
      s('Continue to the next morning: your body, your money, your family.', 'পরদিন সকাল পর্যন্ত চালান: আপনার শরীর, টাকা, পরিবার।'),
      s('Now picture the same morning without using. Compare the two.', 'এবার নেশা ছাড়া একই সকাল কল্পনা করুন। দুটো তুলনা করুন।')
    ],
    reflectionPrompt: 'The next morning, if I used, would look like:',
    reflectionPromptBn: 'নেশা করলে পরদিন সকালটা হবে এমন:'
  },
  {
    key: 'cope-grounding',
    title: '5-4-3-2-1 Grounding',
    titleBn: '৫-৪-৩-২-১ গ্রাউন্ডিং',
    category: 'mindfulness',
    timeOfDay: 'anytime',
    durationMinutes: 4,
    minDurationSeconds: 40,
    pointsReward: 20,
    description: 'Use your five senses to come back to the present moment.',
    descriptionBn: 'পাঁচ ইন্দ্রিয় ব্যবহার করে বর্তমান মুহূর্তে ফিরে আসুন।',
    whyItHelps: 'Grounding interrupts racing thoughts and panic, which often fuel cravings.',
    whyItHelpsBn: 'গ্রাউন্ডিং দৌড়াতে থাকা চিন্তা আর আতঙ্ক থামায়, যা প্রায়ই ক্রেভিং বাড়ায়।',
    steps: [
      s('Name 5 things you can see.', '৫টি জিনিসের নাম বলুন যা দেখতে পাচ্ছেন।'),
      s('Touch 4 things and notice their texture.', '৪টি জিনিস ছুঁয়ে তাদের অনুভূতি খেয়াল করুন।'),
      s('Listen for 3 sounds, near and far.', 'কাছে ও দূরে ৩টি শব্দ শুনুন।'),
      s('Notice 2 smells.', '২টি গন্ধ খেয়াল করুন।'),
      s('Notice 1 taste, or take a sip of water.', '১টি স্বাদ খেয়াল করুন, বা এক চুমুক পানি খান।')
    ]
  },
  {
    key: 'cope-box-breathing',
    title: 'Box Breathing',
    titleBn: 'বক্স ব্রিদিং',
    category: 'breathing',
    timeOfDay: 'anytime',
    durationMinutes: 4,
    minDurationSeconds: 60,
    pointsReward: 20,
    description: 'Breathe in a 4-4-4-4 pattern to calm your nervous system.',
    descriptionBn: '৪-৪-৪-৪ ছন্দে শ্বাস নিয়ে স্নায়ুতন্ত্র শান্ত করুন।',
    whyItHelps: 'Slow, even breathing switches the body out of fight-or-flight, lowering stress and the urge to escape it.',
    whyItHelpsBn: 'ধীর ও সমান শ্বাস শরীরকে "লড়াই বা পালাও" অবস্থা থেকে বের করে, চাপ আর তা থেকে পালানোর ইচ্ছা কমায়।',
    steps: [
      s('Inhale gently through your nose for 4 seconds.', 'নাক দিয়ে আলতোভাবে ৪ সেকেন্ড শ্বাস নিন।'),
      s('Hold softly for 4 seconds.', 'আলতোভাবে ৪ সেকেন্ড ধরে রাখুন।'),
      s('Exhale slowly for 4 seconds.', 'ধীরে ৪ সেকেন্ডে শ্বাস ছাড়ুন।'),
      s('Rest empty for 4 seconds. Repeat for at least 4 rounds.', '৪ সেকেন্ড খালি থাকুন। অন্তত ৪ বার করুন।')
    ]
  },
  {
    key: 'cope-pmr',
    title: 'Progressive Muscle Relaxation',
    titleBn: 'প্রগ্রেসিভ মাসল রিল্যাক্সেশন',
    category: 'mindfulness',
    timeOfDay: 'anytime',
    durationMinutes: 10,
    minDurationSeconds: 120,
    pointsReward: 30,
    description: 'Tense and release each muscle group to let go of stored stress.',
    descriptionBn: 'প্রতিটি পেশি শক্ত করে ছেড়ে দিয়ে জমে থাকা চাপ ছাড়ুন।',
    whyItHelps: 'Many people used substances to relax. PMR teaches your body to relax on its own.',
    whyItHelpsBn: 'অনেকে রিল্যাক্স হতে নেশা করতেন। PMR শরীরকে নিজে নিজে রিল্যাক্স হতে শেখায়।',
    steps: [
      s('Lie down or sit comfortably. Breathe slowly.', 'শুয়ে বা আরাম করে বসুন। ধীরে শ্বাস নিন।'),
      s('Squeeze your fists for 5 seconds, then release for 10. Notice the difference.', 'হাতের মুঠি ৫ সেকেন্ড শক্ত করুন, তারপর ১০ সেকেন্ড ছেড়ে দিন। পার্থক্য খেয়াল করুন।'),
      s('Do the same with arms, shoulders, face and jaw.', 'একইভাবে হাত, কাঁধ, মুখ ও চোয়াল করুন।'),
      s('Then stomach, thighs, calves and feet.', 'তারপর পেট, উরু, পায়ের গোছা ও পায়ের পাতা।'),
      s('Finish with three slow breaths, feeling your whole body heavy and loose.', 'তিনটি ধীর শ্বাস দিয়ে শেষ করুন, পুরো শরীর ভারী ও ঢিলে অনুভব করুন।')
    ]
  },
  {
    key: 'cope-coping-card',
    title: 'Review My Coping Card',
    titleBn: 'আমার কোপিং কার্ড দেখুন',
    category: 'craving',
    timeOfDay: 'day',
    durationMinutes: 3,
    minDurationSeconds: 25,
    pointsReward: 15,
    description: 'Read and improve your craving coping card so it is ready when you need it.',
    descriptionBn: 'আপনার ক্রেভিং কোপিং কার্ড পড়ুন ও উন্নত করুন, যাতে দরকারে প্রস্তুত থাকে।',
    whyItHelps: 'In a craving your thinking narrows. A card you have read many times is easy to recall under pressure.',
    whyItHelpsBn: 'ক্রেভিংয়ের সময় চিন্তা সংকীর্ণ হয়ে যায়। বহুবার পড়া কার্ড চাপের মধ্যেও সহজে মনে পড়ে।',
    steps: [
      s('Open your coping card in the CBT Program (Module 3), or write one on paper.', 'CBT প্রোগ্রামে (মডিউল ৩) কোপিং কার্ড খুলুন, অথবা কাগজে লিখুন।'),
      s('Read it slowly once.', 'একবার ধীরে পড়ুন।'),
      s('Add or update one item that would actually help today.', 'আজ সত্যিই কাজে আসবে এমন একটি জিনিস যোগ বা আপডেট করুন।'),
      s('Take a photo of it or keep it in your pocket.', 'এর ছবি তুলুন বা পকেটে রাখুন।')
    ]
  },
  {
    key: 'cope-cold-water',
    title: 'Cold Water Reset',
    titleBn: 'ঠাণ্ডা পানির রিসেট',
    category: 'hydration',
    timeOfDay: 'anytime',
    durationMinutes: 3,
    minDurationSeconds: 20,
    pointsReward: 15,
    description: 'Splash cold water on your face and drink a glass slowly to reset a stressed body.',
    descriptionBn: 'চাপগ্রস্ত শরীর রিসেট করতে মুখে ঠাণ্ডা পানি দিন এবং ধীরে এক গ্লাস পানি খান।',
    whyItHelps: 'Cold water on the face slows the heart rate quickly. It is a fast way to step out of an intense moment.',
    whyItHelpsBn: 'মুখে ঠাণ্ডা পানি দিলে দ্রুত হৃৎস্পন্দন কমে। তীব্র মুহূর্ত থেকে বের হওয়ার এটি দ্রুত উপায়।',
    steps: [
      s('Go to a sink and splash cold water on your face 3 times.', 'বেসিনে গিয়ে মুখে ৩ বার ঠাণ্ডা পানি দিন।'),
      s('Hold a wet cold cloth on your eyes and cheeks for 20 seconds.', 'ভেজা ঠাণ্ডা কাপড় চোখ ও গালে ২০ সেকেন্ড ধরে রাখুন।'),
      s('Pour a glass of water and drink it in slow sips.', 'এক গ্লাস পানি নিয়ে ধীরে ধীরে চুমুক দিন।'),
      s('Notice how your body feels now compared to before.', 'আগের তুলনায় এখন শরীর কেমন লাগছে খেয়াল করুন।')
    ]
  },
  {
    key: 'cope-talk-it-through',
    title: 'Talk It Through',
    titleBn: 'কথা বলে হালকা হোন',
    category: 'social',
    timeOfDay: 'day',
    durationMinutes: 10,
    minDurationSeconds: 60,
    pointsReward: 30,
    description: 'Tell one trusted person honestly how you are doing today.',
    descriptionBn: 'আজ কেমন আছেন তা একজন বিশ্বস্ত মানুষকে সৎভাবে বলুন।',
    whyItHelps: 'Secrecy feeds addiction. Saying a struggle out loud takes away its power and builds the support you will need later.',
    whyItHelpsBn: 'গোপনীয়তা আসক্তিকে বাঁচিয়ে রাখে। কষ্টের কথা জোরে বললে এর শক্তি কমে, আর ভবিষ্যতের জন্য সাপোর্ট তৈরি হয়।',
    steps: [
      s('Pick one person you trust (family, friend, sponsor, counsellor).', 'একজন বিশ্বস্ত মানুষ বেছে নিন (পরিবার, বন্ধু, স্পনসর, কাউন্সেলর)।'),
      s('Call or message: "Can I talk to you for a few minutes?"', 'ফোন বা মেসেজ করুন: "কয়েক মিনিট কথা বলা যাবে?"'),
      s('Share one honest thing about today: a craving, a worry, or a win.', 'আজকের একটি সৎ কথা বলুন: একটি ক্রেভিং, একটি দুশ্চিন্তা বা একটি সাফল্য।'),
      s('Thank them for listening.', 'শোনার জন্য ধন্যবাদ দিন।')
    ],
    reflectionPrompt: 'Who I talked to and how I felt afterwards:',
    reflectionPromptBn: 'কার সাথে কথা বললাম এবং পরে কেমন লাগল:'
  },
  {
    key: 'cope-trigger-log',
    title: 'Trigger Spotting',
    titleBn: 'ট্রিগার খুঁজে বের করা',
    category: 'cbt',
    timeOfDay: 'day',
    durationMinutes: 5,
    minDurationSeconds: 40,
    pointsReward: 25,
    description: 'Notice and write down one trigger you met today, and how you handled it.',
    descriptionBn: 'আজ দেখা একটি ট্রিগার এবং কীভাবে সামলালেন তা খেয়াল করে লিখুন।',
    whyItHelps: 'Functional analysis is a core CBT skill. Every trigger you name becomes easier to predict and manage.',
    whyItHelpsBn: 'ফাংশনাল অ্যানালাইসিস CBT-র মূল দক্ষতা। প্রতিটি নাম দেওয়া ট্রিগার আগে থেকে বোঝা ও সামলানো সহজ হয়।',
    steps: [
      s('Think back over today: when did you first think about using, even briefly?', 'আজকের দিনটা ভাবুন: প্রথম কখন নেশার চিন্তা এসেছিল, এক মুহূর্তের জন্য হলেও?'),
      s('What was happening? Who, where, what time, what feeling?', 'তখন কী হচ্ছিল? কে, কোথায়, কখন, কোন অনুভূতি?'),
      s('Rate how strong it was, 0 to 10.', 'কতটা তীব্র ছিল, ০ থেকে ১০ রেট করুন।'),
      s('Write what you did, and one thing you could do next time.', 'কী করেছিলেন, আর পরের বার কী করতে পারেন লিখুন।')
    ],
    reflectionPrompt: 'Trigger, strength (0-10), and what I did:',
    reflectionPromptBn: 'ট্রিগার, তীব্রতা (০-১০), এবং আমি কী করলাম:'
  }
];

// ------------------------------------------------------------ Healthy routine (body)
export const BODY_POOL: GoalTemplate[] = [
  {
    key: 'body-walk',
    title: '15-Minute Mindful Walk',
    titleBn: '১৫ মিনিটের মনোযোগী হাঁটা',
    category: 'walk',
    timeOfDay: 'day',
    durationMinutes: 15,
    minDurationSeconds: 120,
    pointsReward: 30,
    description: 'Walk outside or on your roof without your phone, noticing what is around you.',
    descriptionBn: 'ফোন ছাড়া বাইরে বা ছাদে হাঁটুন, চারপাশে কী আছে খেয়াল করুন।',
    whyItHelps: 'Exercise naturally releases feel-good chemicals and reduces cravings and anxiety for hours afterwards.',
    whyItHelpsBn: 'ব্যায়াম স্বাভাবিকভাবেই ভালো লাগার রাসায়নিক তৈরি করে, এবং কয়েক ঘণ্টা ক্রেভিং ও দুশ্চিন্তা কমায়।',
    steps: [
      s('Put your phone on silent or leave it behind.', 'ফোন সাইলেন্ট করুন বা রেখে যান।'),
      s('Walk at a comfortable pace and feel each step.', 'আরামদায়ক গতিতে হাঁটুন, প্রতিটি পদক্ষেপ অনুভব করুন।'),
      s('Notice 3 things you have never noticed on this route before.', 'এই পথে আগে খেয়াল করেননি এমন ৩টি জিনিস লক্ষ্য করুন।'),
      s('On the way back, notice how your mood has changed.', 'ফেরার পথে মন কীভাবে বদলেছে খেয়াল করুন।')
    ]
  },
  {
    key: 'body-meals',
    title: 'Three Proper Meals Today',
    titleBn: 'আজ তিন বেলা ঠিকমতো খাওয়া',
    category: 'hydration',
    timeOfDay: 'anytime',
    durationMinutes: 3,
    minDurationSeconds: 20,
    pointsReward: 20,
    description: 'Plan breakfast, lunch and dinner, plus 6-8 glasses of water.',
    descriptionBn: 'সকাল, দুপুর ও রাতের খাবার এবং ৬-৮ গ্লাস পানির পরিকল্পনা করুন।',
    whyItHelps: 'Hunger and low blood sugar feel a lot like cravings. Regular meals keep mood and energy steady.',
    whyItHelpsBn: 'ক্ষুধা আর রক্তে চিনি কমে যাওয়া অনেকটা ক্রেভিংয়ের মতো লাগে। নিয়মিত খাবার মন ও শক্তি স্থির রাখে।',
    steps: [
      s('Decide what and when you will eat for each meal today.', 'আজ প্রতিটি বেলায় কী আর কখন খাবেন ঠিক করুন।'),
      s('Include some protein (egg, dal, fish, chicken) and vegetables.', 'কিছু প্রোটিন (ডিম, ডাল, মাছ, মুরগি) এবং সবজি রাখুন।'),
      s('Fill a bottle of water and keep it with you.', 'একটি বোতলে পানি ভরে সাথে রাখুন।'),
      s('Limit tea, coffee and energy drinks after the afternoon.', 'বিকেলের পর চা, কফি ও এনার্জি ড্রিংক কমান।')
    ]
  },
  {
    key: 'body-sleep',
    title: 'Sleep Routine Tonight',
    titleBn: 'আজ রাতের ঘুমের রুটিন',
    category: 'sleep',
    timeOfDay: 'evening',
    durationMinutes: 5,
    minDurationSeconds: 30,
    pointsReward: 25,
    description: 'Set a fixed bedtime and a 30-minute screen-free wind-down.',
    descriptionBn: 'ঘুমানোর নির্দিষ্ট সময় আর ৩০ মিনিট স্ক্রিন ছাড়া শান্ত হওয়ার সময় ঠিক করুন।',
    whyItHelps: 'Poor sleep is one of the strongest predictors of relapse. A steady routine helps the brain recover.',
    whyItHelpsBn: 'খারাপ ঘুম রিল্যাপসের সবচেয়ে বড় পূর্বাভাসগুলোর একটি। নিয়মিত রুটিন মস্তিষ্ককে সেরে উঠতে সাহায্য করে।',
    steps: [
      s('Pick a bedtime and wake time you can keep every day.', 'প্রতিদিন মানতে পারবেন এমন ঘুমানো ও ওঠার সময় বেছে নিন।'),
      s('30 minutes before bed, put the phone away and dim the lights.', 'ঘুমানোর ৩০ মিনিট আগে ফোন সরিয়ে আলো কমিয়ে দিন।'),
      s('Do something calm: wash up, read, pray, or slow breathing.', 'শান্ত কিছু করুন: হাত-মুখ ধোয়া, পড়া, প্রার্থনা বা ধীর শ্বাস।'),
      s('If you cannot sleep after 20 minutes, get up and do something quiet, then try again.', '২০ মিনিটেও ঘুম না এলে উঠে শান্ত কিছু করুন, তারপর আবার চেষ্টা করুন।')
    ]
  },
  {
    key: 'body-stretch',
    title: '10-Minute Stretch',
    titleBn: '১০ মিনিট স্ট্রেচিং',
    category: 'activity',
    timeOfDay: 'anytime',
    durationMinutes: 10,
    minDurationSeconds: 90,
    pointsReward: 25,
    description: 'Gentle full-body stretches to release tension.',
    descriptionBn: 'টান ছাড়ার জন্য পুরো শরীরের হালকা স্ট্রেচিং।',
    whyItHelps: 'Stress and withdrawal often show up as body tension and restlessness. Stretching releases both.',
    whyItHelpsBn: 'চাপ আর উইথড্রয়াল প্রায়ই শরীরের টান আর অস্থিরতা হিসেবে আসে। স্ট্রেচিং দুটোই কমায়।',
    steps: [
      s('Roll your neck slowly in each direction, 5 times.', 'ঘাড় ধীরে প্রতিদিকে ৫ বার ঘোরান।'),
      s('Reach your arms high, then bend gently to each side.', 'হাত উপরে তুলুন, তারপর আলতো করে প্রতিদিকে ঝুঁকুন।'),
      s('Bend forward and let your arms hang for 30 seconds.', 'সামনে ঝুঁকে হাত ৩০ সেকেন্ড ঝুলিয়ে রাখুন।'),
      s('Stretch each leg and calf for 30 seconds.', 'প্রতিটি পা ও গোছা ৩০ সেকেন্ড স্ট্রেচ করুন।'),
      s('Finish with 5 slow breaths.', '৫টি ধীর শ্বাস দিয়ে শেষ করুন।')
    ]
  },
  {
    key: 'body-sunlight',
    title: 'Morning Sunlight',
    titleBn: 'সকালের রোদ',
    category: 'walk',
    timeOfDay: 'morning',
    durationMinutes: 10,
    minDurationSeconds: 60,
    pointsReward: 20,
    description: 'Spend 10 minutes in daylight, on a balcony, roof or outside.',
    descriptionBn: 'বারান্দা, ছাদ বা বাইরে ১০ মিনিট দিনের আলোয় কাটান।',
    whyItHelps: 'Morning light resets your body clock, improving sleep and mood, both key for recovery.',
    whyItHelpsBn: 'সকালের আলো শরীরের ঘড়ি ঠিক করে, ঘুম ও মন ভালো করে, যা সুস্থতার জন্য গুরুত্বপূর্ণ।',
    steps: [
      s('Step outside within an hour of waking.', 'ঘুম থেকে ওঠার এক ঘণ্টার মধ্যে বাইরে যান।'),
      s('Face the sky (not directly at the sun) for 10 minutes.', '১০ মিনিট আকাশের দিকে মুখ করে থাকুন (সরাসরি সূর্যের দিকে নয়)।'),
      s('Combine it with tea, stretching or a short walk if you like.', 'চাইলে চা, স্ট্রেচিং বা ছোট হাঁটার সাথে মিলিয়ে নিন।')
    ]
  },
  {
    key: 'body-tidy',
    title: 'Ten-Minute Tidy',
    titleBn: 'দশ মিনিটের গোছগাছ',
    category: 'activity',
    timeOfDay: 'anytime',
    durationMinutes: 10,
    minDurationSeconds: 90,
    pointsReward: 20,
    description: 'Clean or organise one small space, like your bed, desk or bag.',
    descriptionBn: 'একটি ছোট জায়গা পরিষ্কার বা গুছিয়ে নিন, যেমন বিছানা, টেবিল বা ব্যাগ।',
    whyItHelps: 'A small finished task gives a sense of control and achievement, which builds confidence in recovery.',
    whyItHelpsBn: 'ছোট একটি কাজ শেষ করলে নিয়ন্ত্রণ ও অর্জনের অনুভূতি আসে, যা সুস্থতায় আত্মবিশ্বাস বাড়ায়।',
    steps: [
      s('Pick one small area. Set a 10-minute timer.', 'একটি ছোট জায়গা বেছে নিন। ১০ মিনিটের টাইমার দিন।'),
      s('Remove anything linked to using (lighters, papers, bottles, old contacts written down).', 'নেশার সাথে জড়িত কিছু থাকলে সরিয়ে ফেলুন (লাইটার, কাগজ, বোতল, লেখা পুরোনো নম্বর)।'),
      s('Put things back in order and throw away rubbish.', 'জিনিসগুলো গুছিয়ে রাখুন, ময়লা ফেলে দিন।'),
      s('Take a moment to look at the result.', 'ফলাফলটা একটু দেখুন।')
    ]
  },
  {
    key: 'body-exercise',
    title: '20 Minutes of Exercise',
    titleBn: '২০ মিনিট ব্যায়াম',
    category: 'activity',
    timeOfDay: 'day',
    durationMinutes: 20,
    minDurationSeconds: 180,
    pointsReward: 35,
    description: 'Any movement that raises your heart rate: brisk walk, football, cycling, skipping, home workout.',
    descriptionBn: 'হৃৎস্পন্দন বাড়ায় এমন যেকোনো নড়াচড়া: দ্রুত হাঁটা, ফুটবল, সাইকেল, দড়িলাফ, ঘরে ব্যায়াম।',
    whyItHelps: 'Regular exercise is one of the best-supported tools for reducing cravings, anxiety and low mood in recovery.',
    whyItHelpsBn: 'নিয়মিত ব্যায়াম সুস্থতার সময় ক্রেভিং, দুশ্চিন্তা ও মন খারাপ কমানোর সবচেয়ে প্রমাণিত উপায়গুলোর একটি।',
    steps: [
      s('Warm up for 3 minutes with easy movement.', '৩ মিনিট হালকা নড়াচড়া দিয়ে ওয়ার্ম আপ করুন।'),
      s('Move at a pace where talking is possible but a bit hard.', 'এমন গতিতে করুন যেখানে কথা বলা যায় তবে একটু কষ্ট হয়।'),
      s('Keep going for at least 15 minutes.', 'অন্তত ১৫ মিনিট চালিয়ে যান।'),
      s('Cool down and drink water.', 'ধীরে থামুন এবং পানি খান।')
    ]
  },
  {
    key: 'body-prayer-calm',
    title: 'Quiet Time: Prayer or Meditation',
    titleBn: 'শান্ত সময়: প্রার্থনা বা ধ্যান',
    category: 'mindfulness',
    timeOfDay: 'anytime',
    durationMinutes: 10,
    minDurationSeconds: 90,
    pointsReward: 25,
    description: 'Ten minutes of prayer, dhikr, meditation or silent reflection, whatever fits your beliefs.',
    descriptionBn: 'আপনার বিশ্বাস অনুযায়ী দশ মিনিট নামাজ/প্রার্থনা, জিকির, ধ্যান বা নীরব চিন্তা।',
    whyItHelps: 'A regular quiet practice lowers stress and gives a sense of meaning, both protective in recovery.',
    whyItHelpsBn: 'নিয়মিত শান্ত অনুশীলন চাপ কমায় এবং অর্থবোধ দেয়, যা সুস্থতাকে রক্ষা করে।',
    steps: [
      s('Find a quiet place and sit comfortably.', 'একটি শান্ত জায়গায় আরাম করে বসুন।'),
      s('Choose your practice: prayer, dhikr, meditation, or silent sitting.', 'অনুশীলন বেছে নিন: প্রার্থনা, জিকির, ধ্যান বা নীরবে বসা।'),
      s('When your mind wanders, gently bring it back.', 'মন অন্যদিকে গেলে আলতো করে ফিরিয়ে আনুন।'),
      s('End by asking for, or wishing for, strength for today.', 'আজকের জন্য শক্তি চেয়ে বা কামনা করে শেষ করুন।')
    ]
  }
];

// ------------------------------------------------------------ Evening reflection
export const EVENING_POOL: GoalTemplate[] = [
  {
    key: 'pm-wins',
    title: 'Evening Review: Wins and Lessons',
    titleBn: 'সন্ধ্যার পর্যালোচনা: সাফল্য ও শিক্ষা',
    category: 'journal',
    timeOfDay: 'evening',
    durationMinutes: 5,
    minDurationSeconds: 45,
    pointsReward: 25,
    description: 'Write one win, one hard moment, and one lesson from today.',
    descriptionBn: 'আজকের একটি সাফল্য, একটি কঠিন মুহূর্ত এবং একটি শিক্ষা লিখুন।',
    whyItHelps: 'Reviewing the day turns experience into learning and helps you notice progress you might otherwise miss.',
    whyItHelpsBn: 'দিনটা পর্যালোচনা করলে অভিজ্ঞতা শিক্ষায় পরিণত হয় এবং যে অগ্রগতি চোখ এড়িয়ে যেত তা দেখা যায়।',
    steps: [
      s('One win: something you did well today, however small.', 'একটি সাফল্য: আজ ভালো করেছেন এমন কিছু, যত ছোটই হোক।'),
      s('One hard moment: when did you struggle?', 'একটি কঠিন মুহূর্ত: কখন কষ্ট হয়েছিল?'),
      s('What helped, or what could have helped?', 'কী সাহায্য করেছিল, বা কী সাহায্য করতে পারত?'),
      s('One lesson to take into tomorrow.', 'কালকের জন্য একটি শিক্ষা।')
    ],
    reflectionPrompt: 'Win / hard moment / lesson:',
    reflectionPromptBn: 'সাফল্য / কঠিন মুহূর্ত / শিক্ষা:'
  },
  {
    key: 'pm-thought-record',
    title: 'Mini Thought Record',
    titleBn: 'ছোট থট রেকর্ড',
    category: 'thoughts',
    timeOfDay: 'evening',
    durationMinutes: 8,
    minDurationSeconds: 60,
    pointsReward: 30,
    description: 'Take one upsetting thought from today and find a more balanced view.',
    descriptionBn: 'আজকের একটি কষ্টদায়ক চিন্তা নিয়ে আরও ভারসাম্যপূর্ণ দৃষ্টি খুঁজুন।',
    whyItHelps: 'The thought record is the central CBT tool. Daily practice makes questioning unhelpful thoughts automatic.',
    whyItHelpsBn: 'থট রেকর্ড CBT-র কেন্দ্রীয় কৌশল। প্রতিদিন অনুশীলন করলে অসহায়ক চিন্তাকে প্রশ্ন করা অভ্যাসে পরিণত হয়।',
    steps: [
      s('Situation: what happened?', 'পরিস্থিতি: কী ঘটেছিল?'),
      s('Thought: what went through your mind? How much did you believe it (0-100%)?', 'চিন্তা: মনে কী এসেছিল? কতটা বিশ্বাস করেছিলেন (০-১০০%)?'),
      s('Evidence: what supports it, and what does not?', 'প্রমাণ: কী এর পক্ষে, কী বিপক্ষে?'),
      s('Balanced thought: what is a fairer way to see it?', 'ভারসাম্যপূর্ণ চিন্তা: আরও ন্যায্যভাবে কীভাবে দেখা যায়?'),
      s('How much do you believe the original thought now?', 'মূল চিন্তাটা এখন কতটা বিশ্বাস করেন?')
    ],
    reflectionPrompt: 'Thought → balanced thought:',
    reflectionPromptBn: 'চিন্তা → ভারসাম্যপূর্ণ চিন্তা:'
  },
  {
    key: 'pm-gratitude',
    title: 'Gratitude and Kindness Journal',
    titleBn: 'কৃতজ্ঞতা ও দয়ার জার্নাল',
    category: 'journal',
    timeOfDay: 'evening',
    durationMinutes: 4,
    minDurationSeconds: 30,
    pointsReward: 20,
    description: 'Write three things you are grateful for and one kind thing you did.',
    descriptionBn: 'কৃতজ্ঞ এমন তিনটি জিনিস আর আপনার করা একটি দয়ালু কাজ লিখুন।',
    whyItHelps: 'Shame is a strong relapse trigger. Noticing your kindness and the good in your day builds self-respect.',
    whyItHelpsBn: 'লজ্জা রিল্যাপসের শক্তিশালী ট্রিগার। নিজের দয়া আর দিনের ভালো দিক দেখলে আত্মসম্মান বাড়ে।',
    steps: [
      s('Write three things you are grateful for today.', 'আজকের কৃতজ্ঞ এমন তিনটি জিনিস লিখুন।'),
      s('Write one kind thing you did for someone, or for yourself.', 'কারো জন্য বা নিজের জন্য করা একটি দয়ালু কাজ লিখুন।'),
      s('Finish the sentence: "Today I was strong when..."', 'বাক্যটি শেষ করুন: "আজ আমি শক্ত ছিলাম যখন..."')
    ],
    reflectionPrompt: 'Today I was strong when...',
    reflectionPromptBn: 'আজ আমি শক্ত ছিলাম যখন...'
  },
  {
    key: 'pm-tomorrow',
    title: 'Plan Tomorrow',
    titleBn: 'আগামীকালের পরিকল্পনা',
    category: 'cbt',
    timeOfDay: 'evening',
    durationMinutes: 5,
    minDurationSeconds: 40,
    pointsReward: 20,
    description: 'Plan tomorrow\'s schedule so there is little empty, unstructured time.',
    descriptionBn: 'কালকের সময়সূচি এমনভাবে পরিকল্পনা করুন যাতে ফাঁকা, এলোমেলো সময় কম থাকে।',
    whyItHelps: 'Boredom and unstructured time are common triggers. A planned day leaves less room for cravings.',
    whyItHelpsBn: 'একঘেয়েমি আর এলোমেলো সময় সাধারণ ট্রিগার। পরিকল্পিত দিনে ক্রেভিংয়ের জায়গা কম থাকে।',
    steps: [
      s('Write the fixed parts of tomorrow: work, study, family duties.', 'কালকের নির্দিষ্ট কাজগুলো লিখুন: কাজ, পড়া, পারিবারিক দায়িত্ব।'),
      s('Fill the gaps with at least one healthy or enjoyable activity.', 'ফাঁকগুলো অন্তত একটি স্বাস্থ্যকর বা আনন্দদায়ক কাজ দিয়ে পূরণ করুন।'),
      s('Mark the riskiest time and decide what you will do then.', 'সবচেয়ে ঝুঁকিপূর্ণ সময় চিহ্নিত করে তখন কী করবেন ঠিক করুন।')
    ],
    reflectionPrompt: 'Tomorrow\'s plan for my riskiest time:',
    reflectionPromptBn: 'কালকের সবচেয়ে ঝুঁকিপূর্ণ সময়ের পরিকল্পনা:'
  },
  {
    key: 'pm-warning-signs',
    title: 'Warning Sign Check',
    titleBn: 'সতর্কসংকেত পরীক্ষা',
    category: 'cbt',
    timeOfDay: 'evening',
    durationMinutes: 4,
    minDurationSeconds: 30,
    pointsReward: 20,
    description: 'Check today against common relapse warning signs.',
    descriptionBn: 'রিল্যাপসের সাধারণ সতর্কসংকেতের সাথে আজকের দিনটা মিলিয়ে দেখুন।',
    whyItHelps: 'Relapse builds slowly. Catching early warning signs gives you time to act before a crisis.',
    whyItHelpsBn: 'রিল্যাপস ধীরে তৈরি হয়। শুরুর সতর্কসংকেত ধরলে সংকটের আগেই ব্যবস্থা নেওয়ার সময় পাওয়া যায়।',
    steps: [
      s('Did I isolate or avoid people today?', 'আজ কি একা থেকেছি বা মানুষ এড়িয়ে গেছি?'),
      s('Did I skip meals, sleep badly or stop my routine?', 'খাওয়া বাদ দিয়েছি, ঘুম খারাপ হয়েছে বা রুটিন বন্ধ করেছি?'),
      s('Did I think about old times with using as "good times"?', 'নেশার পুরোনো দিনগুলোকে কি "ভালো সময়" ভেবেছি?'),
      s('If yes to any, choose one action for tomorrow (call someone, book a visit, use a skill).', 'কোনোটায় হ্যাঁ হলে কালকের জন্য একটি পদক্ষেপ বেছে নিন (কাউকে ফোন, ভিজিট বুক, একটি দক্ষতা ব্যবহার)।')
    ],
    reflectionPrompt: 'Warning signs I noticed, and my action:',
    reflectionPromptBn: 'যে সতর্কসংকেত দেখলাম, এবং আমার পদক্ষেপ:'
  },
  {
    key: 'pm-self-compassion',
    title: 'Self-Compassion Letter',
    titleBn: 'নিজের প্রতি সহানুভূতির চিঠি',
    category: 'journal',
    timeOfDay: 'evening',
    durationMinutes: 6,
    minDurationSeconds: 45,
    pointsReward: 25,
    description: 'Write a few kind lines to yourself, as you would to a good friend.',
    descriptionBn: 'ভালো বন্ধুকে যেভাবে লিখতেন, সেভাবে নিজেকে কয়েকটি দয়ালু লাইন লিখুন।',
    whyItHelps: 'Self-criticism and shame push people back to using. Self-compassion is linked to better recovery outcomes.',
    whyItHelpsBn: 'নিজেকে দোষারোপ আর লজ্জা মানুষকে আবার নেশায় ঠেলে দেয়। নিজের প্রতি সহানুভূতি ভালো সুস্থতার সাথে জড়িত।',
    steps: [
      s('Think of something you are being hard on yourself about.', 'এমন কিছু ভাবুন যা নিয়ে নিজের উপর কঠোর হচ্ছেন।'),
      s('Imagine a good friend in the same situation. What would you tell them?', 'একই অবস্থায় একজন ভালো বন্ধুকে কল্পনা করুন। তাকে কী বলতেন?'),
      s('Write those words to yourself.', 'সেই কথাগুলো নিজেকে লিখুন।')
    ],
    reflectionPrompt: 'Dear me...',
    reflectionPromptBn: 'প্রিয় আমি...'
  },
  {
    key: 'pm-craving-review',
    title: 'Today\'s Craving Review',
    titleBn: 'আজকের ক্রেভিং পর্যালোচনা',
    category: 'craving',
    timeOfDay: 'evening',
    durationMinutes: 4,
    minDurationSeconds: 30,
    pointsReward: 20,
    description: 'Look back at any cravings today: when, how strong, and what worked.',
    descriptionBn: 'আজকের ক্রেভিংগুলো ফিরে দেখুন: কখন, কতটা তীব্র, আর কী কাজে লেগেছে।',
    whyItHelps: 'Tracking cravings shows you they pass, and reveals which coping skills work best for you.',
    whyItHelpsBn: 'ক্রেভিং ট্র্যাক করলে দেখা যায় এগুলো চলে যায়, আর কোন কৌশল আপনার জন্য সবচেয়ে ভালো কাজ করে তা বোঝা যায়।',
    steps: [
      s('Did you have any cravings today? How many?', 'আজ কি কোনো ক্রেভিং হয়েছিল? কয়টা?'),
      s('Rate the strongest one, 0 to 10.', 'সবচেয়ে তীব্রটিকে ০ থেকে ১০ রেট করুন।'),
      s('What did you do, and how long did it last?', 'কী করেছিলেন, আর কতক্ষণ ছিল?'),
      s('Give yourself credit for every craving you got through.', 'পার করা প্রতিটি ক্রেভিংয়ের জন্য নিজেকে কৃতিত্ব দিন।')
    ],
    reflectionPrompt: 'Strongest craving (0-10) and what helped:',
    reflectionPromptBn: 'সবচেয়ে তীব্র ক্রেভিং (০-১০) এবং কী সাহায্য করল:'
  }
];

// ------------------------------------------------------------ Optional extra activities
export const CHOICE_POOL: GoalTemplate[] = [
  {
    key: 'x-hobby',
    title: 'Thirty Minutes of a Hobby',
    titleBn: 'ত্রিশ মিনিট শখের কাজ',
    category: 'activity',
    timeOfDay: 'anytime',
    durationMinutes: 30,
    minDurationSeconds: 180,
    pointsReward: 30,
    description: 'Drawing, music, cooking, gardening, sport, anything you enjoy or used to enjoy.',
    descriptionBn: 'আঁকা, গান, রান্না, বাগান, খেলা, যা ভালো লাগে বা আগে লাগত।',
    whyItHelps: 'Rebuilding enjoyment without substances is a key part of behavioural activation.',
    whyItHelpsBn: 'নেশা ছাড়া আনন্দ ফিরিয়ে আনা বিহেভিওরাল অ্যাক্টিভেশনের মূল অংশ।',
    steps: [
      s('Pick one hobby, old or new.', 'পুরোনো বা নতুন একটি শখ বেছে নিন।'),
      s('Rate your mood (0-10) before you start.', 'শুরুর আগে মন রেট করুন (০-১০)।'),
      s('Do it for 30 minutes without your phone.', 'ফোন ছাড়া ৩০ মিনিট করুন।'),
      s('Rate your mood again afterwards.', 'পরে আবার মন রেট করুন।')
    ],
    reflectionPrompt: 'Mood before and after:',
    reflectionPromptBn: 'আগে ও পরে মন:'
  },
  {
    key: 'x-read-library',
    title: 'Read One Recovery Article',
    titleBn: 'একটি রিকভারি আর্টিকেল পড়ুন',
    category: 'reading',
    timeOfDay: 'anytime',
    durationMinutes: 10,
    minDurationSeconds: 60,
    pointsReward: 20,
    description: 'Read one article from the Library and note one idea you want to try.',
    descriptionBn: 'লাইব্রেরি থেকে একটি আর্টিকেল পড়ুন এবং চেষ্টা করতে চান এমন একটি ধারণা লিখুন।',
    whyItHelps: 'Learning about recovery strengthens motivation and gives you new tools.',
    whyItHelpsBn: 'সুস্থতা নিয়ে জানলে উৎসাহ বাড়ে এবং নতুন কৌশল পাওয়া যায়।',
    steps: [
      s('Open the Library page.', 'লাইব্রেরি পেজ খুলুন।'),
      s('Choose one article that fits how you feel today.', 'আজকের অনুভূতির সাথে মেলে এমন একটি আর্টিকেল বেছে নিন।'),
      s('Read it slowly.', 'ধীরে পড়ুন।'),
      s('Write one idea you will try this week.', 'এই সপ্তাহে চেষ্টা করবেন এমন একটি ধারণা লিখুন।')
    ],
    reflectionPrompt: 'One idea I will try:',
    reflectionPromptBn: 'যে ধারণাটি চেষ্টা করব:'
  },
  {
    key: 'x-help-someone',
    title: 'Do Something Kind for Someone',
    titleBn: 'কারো জন্য একটি ভালো কাজ করুন',
    category: 'social',
    timeOfDay: 'anytime',
    durationMinutes: 15,
    minDurationSeconds: 60,
    pointsReward: 25,
    description: 'Help a family member, neighbour or friend with something small.',
    descriptionBn: 'পরিবার, প্রতিবেশী বা বন্ধুকে ছোট কিছুতে সাহায্য করুন।',
    whyItHelps: 'Helping others builds self-worth and repairs relationships that addiction may have damaged.',
    whyItHelpsBn: 'অন্যকে সাহায্য করলে আত্মমূল্য বাড়ে এবং আসক্তিতে ক্ষতিগ্রস্ত সম্পর্ক মেরামত হয়।',
    steps: [
      s('Think of someone who could use a little help today.', 'আজ একটু সাহায্য দরকার এমন কাউকে ভাবুন।'),
      s('Offer something specific: shopping, cooking, fixing, listening.', 'নির্দিষ্ট কিছু প্রস্তাব দিন: বাজার, রান্না, মেরামত, কথা শোনা।'),
      s('Do it without expecting anything back.', 'কিছু ফেরত না চেয়ে করুন।')
    ]
  },
  {
    key: 'x-learn',
    title: 'Learn Something New',
    titleBn: 'নতুন কিছু শিখুন',
    category: 'reading',
    timeOfDay: 'anytime',
    durationMinutes: 20,
    minDurationSeconds: 120,
    pointsReward: 25,
    description: 'Spend 20 minutes learning a skill: a language, a course, a recipe, a craft.',
    descriptionBn: '২০ মিনিট একটি দক্ষতা শিখুন: ভাষা, কোর্স, রেসিপি, হাতের কাজ।',
    whyItHelps: 'Mastery activities build confidence and fill time with something that moves your life forward.',
    whyItHelpsBn: 'দক্ষতা অর্জনের কাজ আত্মবিশ্বাস বাড়ায় এবং সময়কে জীবন এগিয়ে নেওয়ার কাজে লাগায়।',
    steps: [
      s('Pick one thing you have wanted to learn.', 'শিখতে চেয়েছিলেন এমন একটি জিনিস বেছে নিন।'),
      s('Find one free lesson or video.', 'একটি ফ্রি লেসন বা ভিডিও খুঁজুন।'),
      s('Practise for 20 minutes.', '২০ মিনিট অনুশীলন করুন।'),
      s('Note what you learned.', 'কী শিখলেন লিখে রাখুন।')
    ]
  },
  {
    key: 'x-family-time',
    title: 'Quality Time With Family',
    titleBn: 'পরিবারের সাথে মানসম্পন্ন সময়',
    category: 'social',
    timeOfDay: 'evening',
    durationMinutes: 20,
    minDurationSeconds: 120,
    pointsReward: 30,
    description: 'Share a meal, tea, a walk or a game with family, phones away.',
    descriptionBn: 'ফোন দূরে রেখে পরিবারের সাথে খাবার, চা, হাঁটা বা খেলা।',
    whyItHelps: 'Strong family connection is one of the most protective factors in recovery.',
    whyItHelpsBn: 'পরিবারের সাথে দৃঢ় সম্পর্ক সুস্থতার সবচেয়ে সুরক্ষামূলক বিষয়গুলোর একটি।',
    steps: [
      s('Invite someone at home to join you.', 'বাড়ির কাউকে সাথে আসতে বলুন।'),
      s('Put phones away for the time together.', 'একসাথে থাকার সময় ফোন সরিয়ে রাখুন।'),
      s('Ask them one real question about their day and listen.', 'তাদের দিন নিয়ে একটি আন্তরিক প্রশ্ন করুন এবং শুনুন।')
    ]
  },
  {
    key: 'x-music',
    title: 'Mood Music Break',
    titleBn: 'মন ভালো করার গানের বিরতি',
    category: 'mindfulness',
    timeOfDay: 'anytime',
    durationMinutes: 10,
    minDurationSeconds: 60,
    pointsReward: 15,
    description: 'Listen to 2-3 songs that calm or lift you, giving them your full attention.',
    descriptionBn: 'শান্ত করে বা মন ভালো করে এমন ২-৩টি গান পুরো মনোযোগ দিয়ে শুনুন।',
    whyItHelps: 'Music can shift mood quickly and is a healthy way to change how you feel.',
    whyItHelpsBn: 'গান দ্রুত মন বদলাতে পারে, অনুভূতি বদলানোর একটি স্বাস্থ্যকর উপায়।',
    steps: [
      s('Choose songs not linked to your using days.', 'নেশার দিনগুলোর সাথে জড়িত নয় এমন গান বেছে নিন।'),
      s('Close your eyes and just listen.', 'চোখ বন্ধ করে শুধু শুনুন।'),
      s('Notice how your mood shifts.', 'মন কীভাবে বদলায় খেয়াল করুন।')
    ]
  },
  {
    key: 'x-nature',
    title: 'Time in Nature',
    titleBn: 'প্রকৃতিতে সময়',
    category: 'walk',
    timeOfDay: 'day',
    durationMinutes: 20,
    minDurationSeconds: 120,
    pointsReward: 25,
    description: 'Visit a park, river bank, field or rooftop garden.',
    descriptionBn: 'পার্ক, নদীর পাড়, মাঠ বা ছাদ বাগানে যান।',
    whyItHelps: 'Time in green spaces lowers stress hormones and improves mood.',
    whyItHelpsBn: 'সবুজ জায়গায় সময় কাটালে চাপের হরমোন কমে এবং মন ভালো হয়।',
    steps: [
      s('Go to the greenest place you can reach.', 'যতটা সম্ভব সবুজ জায়গায় যান।'),
      s('Sit or walk slowly for 20 minutes.', '২০ মিনিট বসুন বা ধীরে হাঁটুন।'),
      s('Notice trees, birds, sky and wind.', 'গাছ, পাখি, আকাশ আর বাতাস খেয়াল করুন।')
    ]
  },
  {
    key: 'x-budget',
    title: 'Money Check-in',
    titleBn: 'টাকার হিসাব',
    category: 'cbt',
    timeOfDay: 'anytime',
    durationMinutes: 10,
    minDurationSeconds: 60,
    pointsReward: 25,
    description: 'Write down what you spent this week and how much you saved by not using.',
    descriptionBn: 'এই সপ্তাহে কী খরচ করলেন আর নেশা না করে কত বাঁচালেন লিখুন।',
    whyItHelps: 'Seeing money saved is a powerful, concrete reward. Limiting spare cash also reduces easy access.',
    whyItHelpsBn: 'বাঁচানো টাকা দেখা একটি শক্তিশালী, বাস্তব পুরস্কার। বাড়তি নগদ কম রাখলে সহজে হাতে পাওয়াও কমে।',
    steps: [
      s('List this week\'s main expenses.', 'এই সপ্তাহের প্রধান খরচগুলো লিখুন।'),
      s('Estimate what you used to spend on substances per week.', 'আগে প্রতি সপ্তাহে নেশায় কত খরচ হতো আন্দাজ করুন।'),
      s('Decide one thing to do with the money saved.', 'বাঁচানো টাকা দিয়ে কী করবেন একটি জিনিস ঠিক করুন।'),
      s('Carry only the cash you need tomorrow.', 'কাল যতটুকু দরকার শুধু ততটুকু নগদ রাখুন।')
    ],
    reflectionPrompt: 'Money saved and what I will do with it:',
    reflectionPromptBn: 'বাঁচানো টাকা এবং তা দিয়ে কী করব:'
  },
  {
    key: 'x-values',
    title: 'Values Check',
    titleBn: 'মূল্যবোধ যাচাই',
    category: 'journal',
    timeOfDay: 'anytime',
    durationMinutes: 6,
    minDurationSeconds: 45,
    pointsReward: 20,
    description: 'Name what matters most to you and one action today that matches it.',
    descriptionBn: 'আপনার কাছে কী সবচেয়ে গুরুত্বপূর্ণ তার নাম দিন এবং আজ তার সাথে মেলে এমন একটি কাজ করুন।',
    whyItHelps: 'Living by your values gives recovery a purpose beyond just "not using".',
    whyItHelpsBn: 'মূল্যবোধ অনুযায়ী চললে সুস্থতা শুধু "নেশা না করা" নয়, একটি উদ্দেশ্য পায়।',
    steps: [
      s('Pick your top 3 values (e.g. family, faith, honesty, health, learning).', 'আপনার প্রধান ৩টি মূল্যবোধ বেছে নিন (যেমন পরিবার, বিশ্বাস, সততা, স্বাস্থ্য, শেখা)।'),
      s('Rate 0-10 how much you lived by each this week.', 'এই সপ্তাহে প্রতিটি কতটা মেনে চলেছেন ০-১০ রেট করুন।'),
      s('Choose one small action today for the lowest one.', 'সবচেয়ে কমটির জন্য আজ একটি ছোট কাজ বেছে নিন।')
    ],
    reflectionPrompt: 'My values and today\'s action:',
    reflectionPromptBn: 'আমার মূল্যবোধ এবং আজকের কাজ:'
  },
  {
    key: 'x-support-group',
    title: 'Connect With a Support Group',
    titleBn: 'সাপোর্ট গ্রুপের সাথে যুক্ত হোন',
    category: 'social',
    timeOfDay: 'anytime',
    durationMinutes: 15,
    minDurationSeconds: 60,
    pointsReward: 30,
    description: 'Visit the Community page or find a local NA/AA or recovery group meeting.',
    descriptionBn: 'কমিউনিটি পেজ দেখুন বা স্থানীয় NA/AA বা রিকভারি গ্রুপের মিটিং খুঁজুন।',
    whyItHelps: 'Peer support reduces isolation and is strongly linked with staying in recovery.',
    whyItHelpsBn: 'সমমনা মানুষের সাপোর্ট একাকীত্ব কমায় এবং সুস্থ থাকার সাথে জোরালোভাবে জড়িত।',
    steps: [
      s('Open the Community page and read a few posts.', 'কমিউনিটি পেজ খুলে কয়েকটি পোস্ট পড়ুন।'),
      s('Leave one supportive comment or share one small win.', 'একটি সহায়ক মন্তব্য দিন বা একটি ছোট সাফল্য শেয়ার করুন।'),
      s('Optionally, look up a group meeting near you this week.', 'চাইলে এই সপ্তাহে কাছাকাছি একটি গ্রুপ মিটিং খুঁজুন।')
    ]
  }
];
