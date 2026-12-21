// Structured Cognitive Behavioral Therapy (CBT) program for addiction recovery.
//
// The order and content follow the core sessions of the evidence-based CBT
// approach for substance use: the NIDA CBT manual (Carroll), Beck's cognitive
// model of addiction, and Marlatt & Gordon's relapse prevention model.
// It is a self-help companion and does not replace care from a clinician.

export interface L {
  en: string;
  bn: string;
}

export type FieldType = 'text' | 'textarea' | 'scale' | 'list';

export interface ExerciseField {
  id: string;
  label: L;
  type: FieldType;
  placeholder?: L;
  /** For `list` fields: how many rows to show. */
  rows?: number;
}

export interface Lesson {
  id: string;
  kind: 'lesson';
  title: L;
  minutes: number;
  paragraphs: L[];
  keyPoints: L[];
  example?: L;
}

export interface Exercise {
  id: string;
  kind: 'exercise';
  title: L;
  minutes: number;
  intro: L;
  fields: ExerciseField[];
  /** Repeatable worksheets (thought record, craving log) can be filled many times. */
  repeatable?: boolean;
}

export type ProgramItem = Lesson | Exercise;

export interface CbtModule {
  id: string;
  number: number;
  title: L;
  subtitle: L;
  goal: L;
  color: string;
  items: ProgramItem[];
  practice: L[];
}

const l = (en: string, bn: string): L => ({ en, bn });

export const CBT_PROGRAM_SOURCES = l(
  'Based on evidence-based CBT for substance use: the NIDA CBT manual (Carroll), the cognitive model of addiction (Beck) and the relapse prevention model (Marlatt & Gordon). This program supports, but does not replace, care from your doctor or therapist.',
  'প্রমাণভিত্তিক মাদকাসক্তির CBT চিকিৎসা পদ্ধতির উপর ভিত্তি করে তৈরি: NIDA CBT ম্যানুয়াল (ক্যারল), আসক্তির কগনিটিভ মডেল (বেক) এবং রিল্যাপস প্রিভেনশন মডেল (মারলাট ও গর্ডন)। এই প্রোগ্রাম আপনার ডাক্তার বা থেরাপিস্টের চিকিৎসার সহায়ক, বিকল্প নয়।'
);

export const CBT_MODULES: CbtModule[] = [
  // ---------------------------------------------------------------- Module 1
  {
    id: 'm1',
    number: 1,
    color: 'blue',
    title: l('How CBT Helps Recovery', 'CBT কীভাবে সুস্থ হতে সাহায্য করে'),
    subtitle: l('Thoughts, feelings, actions and your reasons to change', 'চিন্তা, অনুভূতি, কাজ এবং পরিবর্তনের কারণ'),
    goal: l(
      'Understand the CBT model, see the addiction cycle clearly, and write down your own reasons for recovery.',
      'CBT মডেল বোঝা, আসক্তির চক্রটি পরিষ্কারভাবে দেখা এবং সুস্থ হওয়ার নিজের কারণগুলো লিখে ফেলা।'
    ),
    items: [
      {
        id: 'm1-l1',
        kind: 'lesson',
        minutes: 5,
        title: l('The CBT triangle: thoughts, feelings, actions', 'CBT ত্রিভুজ: চিন্তা, অনুভূতি, কাজ'),
        paragraphs: [
          l(
            'Cognitive Behavioral Therapy (CBT) is one of the most researched treatments for addiction. Its core idea is simple: it is not only what happens to us, but how we think about it, that shapes how we feel and what we do.',
            'কগনিটিভ বিহেভিওরাল থেরাপি (CBT) আসক্তি চিকিৎসার সবচেয়ে বেশি গবেষণা করা পদ্ধতিগুলোর একটি। এর মূল কথা সহজ: শুধু আমাদের সাথে কী ঘটে তা নয়, বরং সেটা নিয়ে আমরা কীভাবে ভাবি, সেটাই ঠিক করে আমরা কেমন অনুভব করি আর কী করি।'
          ),
          l(
            'Thoughts, feelings and actions are linked like the three corners of a triangle. A thought ("I can\'t handle this evening") creates a feeling (anxiety, emptiness), and the feeling pushes an action (using). Change any one corner and the other two change too.',
            'চিন্তা, অনুভূতি আর কাজ একটি ত্রিভুজের তিন কোণের মতো যুক্ত। একটি চিন্তা ("আজ সন্ধ্যাটা আমি সামলাতে পারব না") একটি অনুভূতি তৈরি করে (দুশ্চিন্তা, শূন্যতা), আর সেই অনুভূতি একটি কাজের দিকে ঠেলে দেয় (নেশা করা)। যেকোনো একটি কোণ বদলালে বাকি দুটোও বদলে যায়।'
          ),
          l(
            'In this program you will learn practical skills for each corner: noticing and questioning thoughts, calming strong feelings, and choosing different actions. These are skills, so they get stronger with daily practice.',
            'এই প্রোগ্রামে আপনি প্রতিটি কোণের জন্য বাস্তব দক্ষতা শিখবেন: চিন্তা লক্ষ্য করা ও প্রশ্ন করা, তীব্র অনুভূতি শান্ত করা এবং ভিন্ন কাজ বেছে নেওয়া। এগুলো দক্ষতা, তাই প্রতিদিন অনুশীলনে আরও শক্তিশালী হয়।'
          )
        ],
        keyPoints: [
          l('Thoughts, feelings and actions affect each other.', 'চিন্তা, অনুভূতি আর কাজ একে অপরকে প্রভাবিত করে।'),
          l('You cannot always control a situation, but you can learn to change your response.', 'সবসময় পরিস্থিতি নিয়ন্ত্রণ করা যায় না, কিন্তু নিজের প্রতিক্রিয়া বদলানো শেখা যায়।'),
          l('CBT skills grow with daily practice, like a muscle.', 'পেশির মতোই CBT দক্ষতা প্রতিদিনের অনুশীলনে বাড়ে।')
        ],
        example: l(
          'Rafi gets a stressful call from his boss. Thought: "I\'ve failed again, I need something to calm down." Feeling: shame, tension. Action: goes to buy. With CBT he learns to catch the thought, answer it ("One hard call does not make me a failure"), and choose a 10-minute walk instead.',
          'রাফি বসের কাছ থেকে একটি চাপের ফোন পায়। চিন্তা: "আবার ব্যর্থ হলাম, শান্ত হতে কিছু একটা লাগবে।" অনুভূতি: লজ্জা, টেনশন। কাজ: কিনতে বের হয়। CBT দিয়ে সে চিন্তাটি ধরতে শেখে, উত্তর দেয় ("একটা কঠিন ফোনে আমি ব্যর্থ হয়ে যাই না"), আর বদলে ১০ মিনিট হাঁটা বেছে নেয়।'
        )
      },
      {
        id: 'm1-l2',
        kind: 'lesson',
        minutes: 5,
        title: l('The addiction cycle', 'আসক্তির চক্র'),
        paragraphs: [
          l(
            'Addiction usually runs in a repeating cycle: a trigger appears, it sparks thoughts and a craving, you use to get quick relief, and later come guilt, problems and stress, which become new triggers. The quick relief is what keeps the cycle going.',
            'আসক্তি সাধারণত একটি পুনরাবৃত্ত চক্রে চলে: একটি ট্রিগার আসে, তা থেকে চিন্তা আর তীব্র ইচ্ছা (ক্রেভিং) জাগে, দ্রুত স্বস্তির জন্য নেশা করা হয়, পরে আসে অপরাধবোধ, সমস্যা আর চাপ, যা আবার নতুন ট্রিগার হয়ে যায়। এই দ্রুত স্বস্তিটাই চক্রটিকে চালু রাখে।'
          ),
          l(
            'Your brain learns: "trigger → use → relief". CBT helps you break this learning at several points: avoid or prepare for triggers, change the thoughts that give permission, ride out cravings, and find other ways to get relief.',
            'মস্তিষ্ক শিখে ফেলে: "ট্রিগার → নেশা → স্বস্তি"। CBT কয়েকটি জায়গায় এই শেখা ভাঙতে সাহায্য করে: ট্রিগার এড়ানো বা আগে থেকে প্রস্তুত থাকা, অনুমতি দেওয়া চিন্তাগুলো বদলানো, ক্রেভিং পার করা এবং স্বস্তির অন্য উপায় খুঁজে বের করা।'
          ),
          l(
            'Recovery is not a straight line. Most people have hard days. Each time you use a skill instead of using a substance, the old pathway gets a little weaker.',
            'সুস্থতা সোজা রেখায় চলে না। বেশিরভাগ মানুষের কঠিন দিন আসে। যতবার আপনি নেশার বদলে একটি দক্ষতা ব্যবহার করেন, পুরোনো পথটি একটু করে দুর্বল হয়।'
          )
        ],
        keyPoints: [
          l('The cycle: trigger → thoughts & craving → use → short relief → long-term problems.', 'চক্র: ট্রিগার → চিন্তা ও ক্রেভিং → নেশা → সাময়িক স্বস্তি → দীর্ঘমেয়াদি সমস্যা।'),
          l('Short-term relief is what keeps addiction going.', 'সাময়িক স্বস্তিই আসক্তিকে টিকিয়ে রাখে।'),
          l('Every link in the chain is a chance to break it.', 'চেইনের প্রতিটি কড়া ভাঙার একটি সুযোগ।')
        ]
      },
      {
        id: 'm1-e1',
        kind: 'exercise',
        minutes: 10,
        title: l('Decisional balance', 'সিদ্ধান্তের ভারসাম্য'),
        intro: l(
          'Be honest. Using did something for you, otherwise you would not have done it. Seeing both sides clearly makes your decision stronger.',
          'সৎ থাকুন। নেশা আপনার জন্য কিছু একটা করত, না হলে আপনি তা করতেন না। দুই দিক পরিষ্কারভাবে দেখলে সিদ্ধান্ত আরও শক্ত হয়।'
        ),
        fields: [
          { id: 'useGood', type: 'textarea', label: l('What I liked about using (short-term)', 'নেশার যা আমার ভালো লাগত (সাময়িক)') },
          { id: 'useBad', type: 'textarea', label: l('What using has cost me (health, money, family, work)', 'নেশা আমার কী ক্ষতি করেছে (স্বাস্থ্য, টাকা, পরিবার, কাজ)') },
          { id: 'quitHard', type: 'textarea', label: l('What is hard or scary about quitting', 'ছাড়ার ক্ষেত্রে যা কঠিন বা ভয়ের') },
          { id: 'quitGood', type: 'textarea', label: l('What I will gain by staying in recovery', 'সুস্থ থাকলে আমি যা পাব') }
        ]
      },
      {
        id: 'm1-e2',
        kind: 'exercise',
        minutes: 8,
        title: l('My reasons for recovery', 'সুস্থ হওয়ার আমার কারণগুলো'),
        intro: l(
          'On hard days you will need to remember why you started. Write your reasons in your own words.',
          'কঠিন দিনে মনে রাখতে হবে কেন শুরু করেছিলেন। নিজের ভাষায় কারণগুলো লিখুন।'
        ),
        fields: [
          { id: 'reasons', type: 'list', rows: 3, label: l('My top 3 reasons', 'আমার প্রধান ৩টি কারণ') },
          { id: 'oneYear', type: 'textarea', label: l('What my life looks like one year from now, in recovery', 'সুস্থ অবস্থায় এক বছর পর আমার জীবন কেমন হবে') },
          { id: 'confidence', type: 'scale', label: l('How confident am I that I can change? (0-10)', 'আমি পরিবর্তন করতে পারব, এ ব্যাপারে আমি কতটা আত্মবিশ্বাসী? (০-১০)') }
        ]
      }
    ],
    practice: [
      l('Once today, notice a thought → feeling → action chain and write it in one line.', 'আজ একবার একটি চিন্তা → অনুভূতি → কাজের চেইন লক্ষ্য করে এক লাইনে লিখুন।'),
      l('Read your 3 reasons for recovery out loud in the morning.', 'সকালে সুস্থ হওয়ার ৩টি কারণ জোরে পড়ুন।'),
      l('Tell one trusted person one reason why you want to change.', 'একজন বিশ্বস্ত মানুষকে বলুন কেন আপনি পরিবর্তন চান।')
    ]
  },

  // ---------------------------------------------------------------- Module 2
  {
    id: 'm2',
    number: 2,
    color: 'amber',
    title: l('Know Your Triggers', 'নিজের ট্রিগার চিনুন'),
    subtitle: l('Functional analysis: what leads to using, and what follows', 'ফাংশনাল অ্যানালাইসিস: কী নেশার দিকে নিয়ে যায়, আর পরে কী হয়'),
    goal: l(
      'Map your personal high-risk situations and understand the chain of events that leads to using.',
      'নিজের ঝুঁকিপূর্ণ পরিস্থিতিগুলোর তালিকা করা এবং নেশার দিকে নিয়ে যাওয়া ঘটনার চেইন বোঝা।'
    ),
    items: [
      {
        id: 'm2-l1',
        kind: 'lesson',
        minutes: 5,
        title: l('External and internal triggers', 'বাইরের ও ভেতরের ট্রিগার'),
        paragraphs: [
          l(
            'A trigger is anything that sets off thoughts of using or a craving. External triggers are people, places, times and things: certain friends, a street corner, payday, Friday nights, a lighter or a smell.',
            'ট্রিগার হলো এমন যেকোনো কিছু যা নেশার চিন্তা বা ক্রেভিং জাগিয়ে তোলে। বাইরের ট্রিগার হলো মানুষ, জায়গা, সময় ও জিনিস: নির্দিষ্ট কিছু বন্ধু, কোনো গলির মোড়, বেতনের দিন, শুক্রবার রাত, লাইটার বা কোনো গন্ধ।'
          ),
          l(
            'Internal triggers happen inside you: stress, boredom, loneliness, anger, sadness, physical pain, tiredness, and even good feelings like celebration. A simple check is HALT: am I Hungry, Angry, Lonely or Tired?',
            'ভেতরের ট্রিগার ঘটে আপনার মনের ভেতরে: চাপ, একঘেয়েমি, একাকীত্ব, রাগ, দুঃখ, শারীরিক ব্যথা, ক্লান্তি, এমনকি উদযাপনের মতো ভালো অনুভূতিও। একটি সহজ পরীক্ষা হলো HALT: আমি কি ক্ষুধার্ত (Hungry), রাগান্বিত (Angry), একা (Lonely) বা ক্লান্ত (Tired)?'
          ),
          l(
            'You cannot avoid every trigger, but once you know them you can avoid some, prepare for others, and stop being surprised by cravings.',
            'সব ট্রিগার এড়ানো সম্ভব নয়, কিন্তু চিনে ফেললে কিছু এড়ানো যায়, বাকিগুলোর জন্য প্রস্তুত থাকা যায়, আর ক্রেভিং হঠাৎ এসে চমকে দিতে পারে না।'
          )
        ],
        keyPoints: [
          l('External triggers: people, places, times, things.', 'বাইরের ট্রিগার: মানুষ, জায়গা, সময়, জিনিস।'),
          l('Internal triggers: feelings and body states. Check HALT.', 'ভেতরের ট্রিগার: অনুভূতি ও শরীরের অবস্থা। HALT পরীক্ষা করুন।'),
          l('Avoid what you can, prepare for what you can\'t.', 'যা পারেন এড়িয়ে চলুন, যা পারেন না তার জন্য প্রস্তুত থাকুন।')
        ]
      },
      {
        id: 'm2-e1',
        kind: 'exercise',
        minutes: 10,
        title: l('My trigger map', 'আমার ট্রিগার ম্যাপ'),
        intro: l(
          'List your own triggers in each group. Be specific: "my cousin\'s rooftop on Thursday night" is more useful than "friends".',
          'প্রতিটি ভাগে নিজের ট্রিগারগুলো লিখুন। নির্দিষ্ট হোন: "বন্ধু" লেখার চেয়ে "বৃহস্পতিবার রাতে কাজিনের ছাদ" বেশি কাজের।'
        ),
        fields: [
          { id: 'people', type: 'textarea', label: l('People', 'মানুষ') },
          { id: 'places', type: 'textarea', label: l('Places', 'জায়গা') },
          { id: 'times', type: 'textarea', label: l('Times and days', 'সময় ও দিন') },
          { id: 'feelings', type: 'textarea', label: l('Feelings and body states', 'অনুভূতি ও শরীরের অবস্থা') },
          { id: 'top', type: 'list', rows: 3, label: l('My 3 most dangerous triggers', 'আমার সবচেয়ে বিপজ্জনক ৩টি ট্রিগার') }
        ]
      },
      {
        id: 'm2-l2',
        kind: 'lesson',
        minutes: 5,
        title: l('The chain: from trigger to consequence', 'চেইন: ট্রিগার থেকে পরিণতি'),
        paragraphs: [
          l(
            'CBT therapists use a "functional analysis" to understand each episode of use. It looks at five links: the trigger, the thoughts, the feelings, the behaviour, and the consequences, both the quick positive ones and the later negative ones.',
            'CBT থেরাপিস্টরা প্রতিটি নেশার ঘটনা বুঝতে "ফাংশনাল অ্যানালাইসিস" ব্যবহার করেন। এতে পাঁচটি কড়া দেখা হয়: ট্রিগার, চিন্তা, অনুভূতি, আচরণ এবং পরিণতি, দ্রুত পাওয়া ভালো দিক এবং পরে আসা খারাপ দিক দুটোই।'
          ),
          l(
            'Looking at a past episode calmly, without blaming yourself, shows you exactly where you could step in next time. Often the decision happened long before the moment of using.',
            'নিজেকে দোষ না দিয়ে শান্তভাবে একটি পুরোনো ঘটনা দেখলে বোঝা যায় পরের বার ঠিক কোথায় থামানো যায়। প্রায়ই আসল সিদ্ধান্তটা নেশা করার মুহূর্তের অনেক আগেই হয়ে যায়।'
          )
        ],
        keyPoints: [
          l('Trigger → Thoughts → Feelings → Behaviour → Consequences.', 'ট্রিগার → চিন্তা → অনুভূতি → আচরণ → পরিণতি।'),
          l('Use is driven by short-term rewards; recovery is driven by long-term ones.', 'নেশা চলে সাময়িক লাভে; সুস্থতা চলে দীর্ঘমেয়াদি লাভে।'),
          l('Study the past with curiosity, not shame.', 'লজ্জা নয়, কৌতূহল নিয়ে অতীত দেখুন।')
        ]
      },
      {
        id: 'm2-e2',
        kind: 'exercise',
        minutes: 12,
        repeatable: true,
        title: l('Functional analysis of an episode', 'একটি ঘটনার ফাংশনাল অ্যানালাইসিস'),
        intro: l(
          'Pick a recent time you used or came close. Walk through each link.',
          'সম্প্রতি যখন নেশা করেছিলেন বা প্রায় করে ফেলেছিলেন, এমন একটি সময় বেছে নিন। প্রতিটি কড়া ধরে ভাবুন।'
        ),
        fields: [
          { id: 'trigger', type: 'textarea', label: l('Trigger: where, when, who, what happened', 'ট্রিগার: কোথায়, কখন, কার সাথে, কী ঘটেছিল') },
          { id: 'thoughts', type: 'textarea', label: l('What was I thinking?', 'আমি কী ভাবছিলাম?') },
          { id: 'feelings', type: 'textarea', label: l('What was I feeling?', 'আমি কী অনুভব করছিলাম?') },
          { id: 'behaviour', type: 'textarea', label: l('What did I do?', 'আমি কী করেছিলাম?') },
          { id: 'shortTerm', type: 'textarea', label: l('Quick positive results', 'দ্রুত পাওয়া ভালো ফল') },
          { id: 'longTerm', type: 'textarea', label: l('Negative results later', 'পরে আসা খারাপ ফল') },
          { id: 'nextTime', type: 'textarea', label: l('Where could I break the chain next time?', 'পরের বার কোথায় চেইনটা ভাঙতে পারি?') }
        ]
      }
    ],
    practice: [
      l('Write down one trigger you noticed today and how strong it was (0-10).', 'আজ লক্ষ্য করা একটি ট্রিগার এবং তার তীব্রতা (০-১০) লিখুন।'),
      l('Do a HALT check three times today: Hungry, Angry, Lonely, Tired?', 'আজ তিনবার HALT পরীক্ষা করুন: ক্ষুধার্ত, রাগান্বিত, একা, ক্লান্ত?'),
      l('Change one route or routine that passes a high-risk place.', 'ঝুঁকিপূর্ণ জায়গার পাশ দিয়ে যাওয়া একটি পথ বা রুটিন বদলান।')
    ]
  },

  // ---------------------------------------------------------------- Module 3
  {
    id: 'm3',
    number: 3,
    color: 'rose',
    title: l('Coping With Cravings', 'ক্রেভিং সামলানো'),
    subtitle: l('Urge surfing, delay-distract-decide and more', 'আর্জ সার্ফিং, দেরি-মনোযোগ সরানো-সিদ্ধান্ত এবং আরও'),
    goal: l(
      'Learn what a craving really is and build a set of tools that get you through one safely.',
      'ক্রেভিং আসলে কী তা জানা এবং নিরাপদে পার হওয়ার জন্য কিছু কৌশল তৈরি করা।'
    ),
    items: [
      {
        id: 'm3-l1',
        kind: 'lesson',
        minutes: 5,
        title: l('What a craving really is', 'ক্রেভিং আসলে কী'),
        paragraphs: [
          l(
            'A craving is a strong urge to use. It can feel like it will grow forever until you give in, but that is not true. Cravings behave like waves: they rise, peak, and fall, usually within 15 to 30 minutes.',
            'ক্রেভিং হলো নেশা করার তীব্র ইচ্ছা। মনে হতে পারে নেশা না করা পর্যন্ত এটা বাড়তেই থাকবে, কিন্তু তা সত্য নয়। ক্রেভিং ঢেউয়ের মতো: ওঠে, চূড়ায় পৌঁছায়, তারপর নেমে যায়, সাধারণত ১৫ থেকে ৩০ মিনিটের মধ্যে।'
          ),
          l(
            'Every time you ride out a craving without using, your brain learns that the craving is not a command. Over weeks, cravings come less often and feel weaker. Every time you give in, the craving is rewarded and comes back stronger.',
            'যতবার নেশা না করে ক্রেভিং পার করেন, মস্তিষ্ক শেখে যে ক্রেভিং কোনো আদেশ নয়। কয়েক সপ্তাহে ক্রেভিং কম আসে এবং দুর্বল লাগে। আর যতবার হার মানেন, ক্রেভিং পুরস্কার পায় এবং আরও শক্তিশালী হয়ে ফিরে আসে।'
          ),
          l(
            'Cravings are normal, especially early in recovery. Having one does not mean you are failing. It means your brain is healing.',
            'ক্রেভিং স্বাভাবিক, বিশেষ করে সুস্থতার শুরুতে। ক্রেভিং আসা মানে আপনি ব্যর্থ হচ্ছেন না। এর মানে আপনার মস্তিষ্ক সেরে উঠছে।'
          )
        ],
        keyPoints: [
          l('Cravings peak and pass, usually within 15-30 minutes.', 'ক্রেভিং চূড়ায় উঠে চলে যায়, সাধারণত ১৫-৩০ মিনিটে।'),
          l('Each craving you survive weakens the habit.', 'প্রতিটি পার করা ক্রেভিং অভ্যাসটিকে দুর্বল করে।'),
          l('A craving is a feeling, not an order.', 'ক্রেভিং একটি অনুভূতি, আদেশ নয়।')
        ]
      },
      {
        id: 'm3-l2',
        kind: 'lesson',
        minutes: 6,
        title: l('Five tools for a craving', 'ক্রেভিংয়ের জন্য পাঁচটি কৌশল'),
        paragraphs: [
          l(
            '1. Urge surfing: sit, breathe, and notice where you feel the urge in your body. Describe it without acting on it. Watch it rise and fall like a wave.',
            '১. আর্জ সার্ফিং: বসুন, শ্বাস নিন, আর শরীরের কোথায় ইচ্ছাটা টের পাচ্ছেন খেয়াল করুন। কাজ না করে শুধু বর্ণনা করুন। ঢেউয়ের মতো উঠতে আর নামতে দেখুন।'
          ),
          l(
            '2. Delay, distract, decide: promise yourself to wait 15 minutes, do something absorbing (walk, shower, call, game, chores), then decide again. Most times the urge has dropped.',
            '২. দেরি, মনোযোগ সরানো, সিদ্ধান্ত: নিজেকে কথা দিন ১৫ মিনিট অপেক্ষা করবেন, মন ডুবিয়ে রাখার মতো কিছু করুন (হাঁটা, গোসল, ফোন, গেম, ঘরের কাজ), তারপর আবার সিদ্ধান্ত নিন। বেশিরভাগ সময় ইচ্ছাটা কমে যায়।'
          ),
          l(
            '3. Play the tape forward: imagine the whole story, not just the first good minutes. Where will you be tonight, tomorrow morning, next week?',
            '৩. টেপ সামনে চালান: শুধু প্রথম ভালো কয়েক মিনিট নয়, পুরো গল্পটা কল্পনা করুন। আজ রাতে, কাল সকালে, আগামী সপ্তাহে আপনি কোথায় থাকবেন?'
          ),
          l(
            '4. Talk it through: call or message someone you trust and say "I\'m having a craving". Saying it out loud takes away much of its power.',
            '৪. কথা বলুন: বিশ্বস্ত কাউকে ফোন বা মেসেজ করে বলুন "আমার ক্রেভিং হচ্ছে"। জোরে বলে ফেললে এর অনেকটা শক্তি চলে যায়।'
          ),
          l(
            '5. Coping self-talk: answer the craving with a prepared sentence, like "This will pass. I have survived this before. I want my mornings back."',
            '৫. নিজের সাথে কথা: আগে থেকে তৈরি একটি বাক্য দিয়ে ক্রেভিংয়ের উত্তর দিন, যেমন "এটা চলে যাবে। আমি আগেও পার করেছি। আমি আমার সকালগুলো ফিরে চাই।"'
          )
        ],
        keyPoints: [
          l('Urge surf: observe, don\'t obey.', 'আর্জ সার্ফ: দেখুন, মানবেন না।'),
          l('Delay 15 minutes, distract, then decide.', '১৫ মিনিট দেরি করুন, মনোযোগ সরান, তারপর সিদ্ধান্ত নিন।'),
          l('Play the tape forward to the next morning.', 'টেপটা পরদিন সকাল পর্যন্ত সামনে চালান।'),
          l('Tell someone. Use your coping sentence.', 'কাউকে বলুন। আপনার নিজের বাক্যটি ব্যবহার করুন।')
        ]
      },
      {
        id: 'm3-e1',
        kind: 'exercise',
        minutes: 8,
        title: l('My craving coping card', 'আমার ক্রেভিং কোপিং কার্ড'),
        intro: l(
          'Make a small card you can read in the middle of a craving. Take a screenshot or copy it to paper and keep it in your wallet.',
          'ক্রেভিংয়ের মাঝখানে পড়ার মতো একটি ছোট কার্ড বানান। স্ক্রিনশট নিন বা কাগজে লিখে মানিব্যাগে রাখুন।'
        ),
        fields: [
          { id: 'distractions', type: 'list', rows: 3, label: l('3 things I can do right away', 'সাথে সাথে করতে পারি এমন ৩টি কাজ') },
          { id: 'person', type: 'text', label: l('One person I can call', 'একজন মানুষ যাকে ফোন করতে পারি') },
          { id: 'sentence', type: 'text', label: l('My coping sentence', 'আমার কোপিং বাক্য') },
          { id: 'tape', type: 'textarea', label: l('If I use, this is how tomorrow will look', 'নেশা করলে কালকের দিনটা যেমন হবে') }
        ]
      },
      {
        id: 'm3-e2',
        kind: 'exercise',
        minutes: 4,
        repeatable: true,
        title: l('Craving log', 'ক্রেভিং লগ'),
        intro: l(
          'Log cravings as they happen. Over time you will see patterns and proof that cravings pass.',
          'ক্রেভিং হওয়ার সাথে সাথে লিখে রাখুন। সময়ের সাথে প্যাটার্ন দেখতে পাবেন এবং প্রমাণ পাবেন যে ক্রেভিং চলে যায়।'
        ),
        fields: [
          { id: 'situation', type: 'text', label: l('Where and when', 'কোথায় ও কখন') },
          { id: 'trigger', type: 'text', label: l('What triggered it', 'কী থেকে শুরু হলো') },
          { id: 'intensity', type: 'scale', label: l('Strength at the peak (0-10)', 'চূড়ায় তীব্রতা (০-১০)') },
          { id: 'coping', type: 'textarea', label: l('What I did to cope', 'সামলাতে আমি কী করলাম') },
          { id: 'after', type: 'scale', label: l('Strength 20 minutes later (0-10)', '২০ মিনিট পরে তীব্রতা (০-১০)') }
        ]
      }
    ],
    practice: [
      l('Practise 5 minutes of urge surfing even without a craving, so it is ready when you need it.', 'ক্রেভিং না থাকলেও ৫ মিনিট আর্জ সার্ফিং অনুশীলন করুন, যাতে দরকারের সময় প্রস্তুত থাকে।'),
      l('Log any craving today in the craving log, even a small one.', 'আজকের যেকোনো ক্রেভিং, ছোট হলেও, ক্রেভিং লগে লিখুন।'),
      l('Read your coping card once in the morning and once at night.', 'সকালে একবার আর রাতে একবার আপনার কোপিং কার্ড পড়ুন।')
    ]
  },

  // ---------------------------------------------------------------- Module 4
  {
    id: 'm4',
    number: 4,
    color: 'violet',
    title: l('Changing Thoughts About Using', 'নেশা নিয়ে চিন্তা বদলানো'),
    subtitle: l('Automatic thoughts, thinking traps and thought records', 'স্বয়ংক্রিয় চিন্তা, চিন্তার ফাঁদ ও থট রেকর্ড'),
    goal: l(
      'Catch the thoughts that give you permission to use, spot thinking traps, and answer them with balanced thoughts.',
      'যে চিন্তাগুলো নেশার অনুমতি দেয় সেগুলো ধরা, চিন্তার ফাঁদ চেনা এবং ভারসাম্যপূর্ণ চিন্তা দিয়ে উত্তর দেওয়া।'
    ),
    items: [
      {
        id: 'm4-l1',
        kind: 'lesson',
        minutes: 6,
        title: l('Automatic thoughts and addictive beliefs', 'স্বয়ংক্রিয় চিন্তা ও আসক্তির বিশ্বাস'),
        paragraphs: [
          l(
            'Automatic thoughts pop into the mind quickly and feel true. In addiction, three kinds of beliefs are common: expecting something good ("It will help me relax"), expecting relief ("I can\'t cope without it"), and giving permission ("I deserve it after today", "Just one won\'t hurt").',
            'স্বয়ংক্রিয় চিন্তা দ্রুত মনে আসে আর সত্য মনে হয়। আসক্তিতে তিন ধরনের বিশ্বাস খুব সাধারণ: ভালো কিছুর আশা ("এতে রিল্যাক্স হব"), স্বস্তির আশা ("এটা ছাড়া সামলাতে পারব না"), আর অনুমতি দেওয়া ("আজকের দিনের পর এটা আমার প্রাপ্য", "একবারে কিছু হবে না")।'
          ),
          l(
            'Permission-giving thoughts are the most dangerous, because they arrive just before using and sound reasonable. Learning to recognise them is like seeing a trap before you step in it.',
            'অনুমতি দেওয়া চিন্তাগুলো সবচেয়ে বিপজ্জনক, কারণ এগুলো নেশা করার ঠিক আগে আসে আর যুক্তিসঙ্গত শোনায়। এগুলো চিনতে শেখা মানে পা দেওয়ার আগেই ফাঁদটা দেখে ফেলা।'
          )
        ],
        keyPoints: [
          l('Thoughts are guesses, not facts.', 'চিন্তা অনুমান, সত্য নয়।'),
          l('Watch for permission-giving thoughts: "just one", "I deserve it", "nobody will know".', 'অনুমতি দেওয়া চিন্তা খেয়াল করুন: "শুধু একবার", "এটা আমার প্রাপ্য", "কেউ জানবে না"।')
        ]
      },
      {
        id: 'm4-l2',
        kind: 'lesson',
        minutes: 6,
        title: l('Common thinking traps', 'চিন্তার সাধারণ ফাঁদগুলো'),
        paragraphs: [
          l(
            'All-or-nothing: "I slipped once, so my recovery is ruined." Catastrophising: "If I don\'t use, I\'ll fall apart." Minimising: "It\'s not that bad, I only use on weekends." Fortune telling: "I\'ll never be able to stay clean." Emotional reasoning: "I feel hopeless, so it must be hopeless." Should statements: "I should be over this by now."',
            'সব-অথবা-কিছুই-না: "একবার পিছলে গেছি, তাই সব শেষ।" বিপর্যয় কল্পনা: "নেশা না করলে আমি ভেঙে পড়ব।" ছোট করে দেখা: "এত খারাপ না, শুধু ছুটির দিনে করি।" ভবিষ্যৎ বলা: "আমি কখনো ছাড়তে পারব না।" অনুভূতিকে যুক্তি ভাবা: "আশাহীন লাগছে, তাই সত্যিই আশা নেই।" "উচিত" চিন্তা: "এতদিনে তো ঠিক হয়ে যাওয়া উচিত ছিল।"'
          ),
          l(
            'Naming the trap ("that\'s all-or-nothing thinking") creates a small gap between you and the thought. In that gap you can choose a better response.',
            'ফাঁদটার নাম দিলে ("এটা সব-অথবা-কিছুই-না চিন্তা") আপনার আর চিন্তাটার মাঝে একটু ফাঁক তৈরি হয়। সেই ফাঁকে আপনি ভালো একটি প্রতিক্রিয়া বেছে নিতে পারেন।'
          )
        ],
        keyPoints: [
          l('Name the trap to loosen its grip.', 'ফাঁদের নাম দিন, এর শক্তি কমবে।'),
          l('Most traps are extreme words: always, never, ruined, can\'t.', 'বেশিরভাগ ফাঁদে চরম শব্দ থাকে: সবসময়, কখনো না, শেষ, পারব না।')
        ]
      },
      {
        id: 'm4-l3',
        kind: 'lesson',
        minutes: 5,
        title: l('Challenging a thought', 'চিন্তাকে প্রশ্ন করা'),
        paragraphs: [
          l(
            'Ask yourself: What is the evidence for this thought? What is the evidence against it? What would I tell a friend who had this thought? What is a more balanced way to see it? What happens if I play the tape forward?',
            'নিজেকে জিজ্ঞেস করুন: এই চিন্তার পক্ষে প্রমাণ কী? বিপক্ষে প্রমাণ কী? বন্ধুর মনে এই চিন্তা এলে তাকে কী বলতাম? আরও ভারসাম্যপূর্ণভাবে কীভাবে দেখা যায়? টেপটা সামনে চালালে কী হয়?'
          ),
          l(
            'The goal is not "positive thinking". It is accurate, fair thinking. A balanced thought might be: "Today was hard, and I can get through tonight without using. I\'ve done it before."',
            'লক্ষ্য "পজিটিভ থিংকিং" নয়। লক্ষ্য সঠিক ও ন্যায্য চিন্তা। একটি ভারসাম্যপূর্ণ চিন্তা হতে পারে: "আজকের দিনটা কঠিন ছিল, তবুও আজ রাতটা নেশা ছাড়াই পার করতে পারব। আগেও করেছি।"'
          )
        ],
        keyPoints: [
          l('Evidence for, evidence against, balanced view.', 'পক্ষে প্রমাণ, বিপক্ষে প্রমাণ, ভারসাম্যপূর্ণ দৃষ্টি।'),
          l('Aim for fair, not falsely positive.', 'মিথ্যা ইতিবাচক নয়, ন্যায্য হওয়ার চেষ্টা করুন।')
        ]
      },
      {
        id: 'm4-e1',
        kind: 'exercise',
        minutes: 10,
        repeatable: true,
        title: l('Thought record', 'থট রেকর্ড'),
        intro: l(
          'The classic CBT worksheet. Use it whenever a strong feeling or a thought about using shows up.',
          'CBT-র ক্লাসিক ওয়ার্কশিট। যখনই তীব্র অনুভূতি বা নেশার চিন্তা আসে, এটি ব্যবহার করুন।'
        ),
        fields: [
          { id: 'situation', type: 'textarea', label: l('Situation', 'পরিস্থিতি') },
          { id: 'thought', type: 'textarea', label: l('Automatic thought', 'স্বয়ংক্রিয় চিন্তা') },
          { id: 'emotionBefore', type: 'scale', label: l('How strong is the feeling? (0-10)', 'অনুভূতিটা কতটা তীব্র? (০-১০)') },
          { id: 'trap', type: 'text', label: l('Thinking trap (if any)', 'চিন্তার ফাঁদ (যদি থাকে)') },
          { id: 'for', type: 'textarea', label: l('Evidence for the thought', 'চিন্তার পক্ষে প্রমাণ') },
          { id: 'against', type: 'textarea', label: l('Evidence against the thought', 'চিন্তার বিপক্ষে প্রমাণ') },
          { id: 'balanced', type: 'textarea', label: l('Balanced thought', 'ভারসাম্যপূর্ণ চিন্তা') },
          { id: 'emotionAfter', type: 'scale', label: l('Feeling strength now (0-10)', 'এখন অনুভূতির তীব্রতা (০-১০)') }
        ]
      },
      {
        id: 'm4-e2',
        kind: 'exercise',
        minutes: 8,
        title: l('Answers to my permission-giving thoughts', 'আমার অনুমতি দেওয়া চিন্তার উত্তর'),
        intro: l(
          'Write the excuses your mind uses most, and a strong answer to each. Prepare the answer now, while you are calm.',
          'মন সবচেয়ে বেশি যে অজুহাতগুলো দেয় সেগুলো লিখুন, আর প্রতিটির একটি শক্ত উত্তর লিখুন। শান্ত থাকতেই উত্তরটা তৈরি রাখুন।'
        ),
        fields: [
          { id: 'thoughts', type: 'list', rows: 3, label: l('Permission-giving thoughts', 'অনুমতি দেওয়া চিন্তা') },
          { id: 'answers', type: 'list', rows: 3, label: l('My answers', 'আমার উত্তর') }
        ]
      }
    ],
    practice: [
      l('Fill one thought record today, about anything that upset you.', 'আজ যা মন খারাপ করেছে এমন কিছু নিয়ে একটি থট রেকর্ড পূরণ করুন।'),
      l('Catch one thinking trap today and name it.', 'আজ একটি চিন্তার ফাঁদ ধরে তার নাম দিন।'),
      l('When you hear "just one", answer it out loud with your prepared reply.', '"শুধু একবার" শুনলে তৈরি রাখা উত্তরটা জোরে বলুন।')
    ]
  },

  // ---------------------------------------------------------------- Module 5
  {
    id: 'm5',
    number: 5,
    color: 'emerald',
    title: l('Managing Emotions and Stress', 'আবেগ ও চাপ সামলানো'),
    subtitle: l('Calm the body, lift the mood, fill the empty time', 'শরীর শান্ত করা, মন ভালো করা, ফাঁকা সময় পূরণ'),
    goal: l(
      'Learn body-calming skills and plan rewarding activities so you do not need a substance to feel okay.',
      'শরীর শান্ত করার দক্ষতা শেখা এবং আনন্দদায়ক কাজের পরিকল্পনা করা, যাতে ভালো থাকতে নেশার দরকার না হয়।'
    ),
    items: [
      {
        id: 'm5-l1',
        kind: 'lesson',
        minutes: 5,
        title: l('Calming the body', 'শরীর শান্ত করা'),
        paragraphs: [
          l(
            'Strong emotions live in the body: a fast heart, tight chest, shallow breath. When the body calms down, thinking clears and cravings weaken. Three tools help: slow breathing (exhale longer than inhale), progressive muscle relaxation (tense and release each muscle group), and grounding (5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste).',
            'তীব্র আবেগ শরীরে থাকে: দ্রুত হৃৎস্পন্দন, বুক চেপে আসা, ছোট শ্বাস। শরীর শান্ত হলে চিন্তা পরিষ্কার হয় আর ক্রেভিং দুর্বল হয়। তিনটি কৌশল কাজে লাগে: ধীর শ্বাস (শ্বাস নেওয়ার চেয়ে ছাড়া লম্বা), প্রগ্রেসিভ মাসল রিল্যাক্সেশন (প্রতিটি পেশি শক্ত করে ছেড়ে দেওয়া), এবং গ্রাউন্ডিং (৫টি জিনিস দেখুন, ৪টি ছুঁয়ে দেখুন, ৩টি শব্দ শুনুন, ২টি গন্ধ, ১টি স্বাদ)।'
          ),
          l(
            'Practise these when you are calm, so they work automatically when you are not.',
            'শান্ত অবস্থায় অনুশীলন করুন, যাতে অশান্ত অবস্থায় এগুলো আপনা থেকেই কাজ করে।'
          )
        ],
        keyPoints: [
          l('Long slow exhales calm the nervous system.', 'লম্বা ধীর শ্বাস ছাড়া স্নায়ুতন্ত্র শান্ত করে।'),
          l('Grounding brings you back to the present moment.', 'গ্রাউন্ডিং আপনাকে বর্তমান মুহূর্তে ফিরিয়ে আনে।')
        ]
      },
      {
        id: 'm5-l2',
        kind: 'lesson',
        minutes: 5,
        title: l('Behavioural activation: rebuilding enjoyment', 'বিহেভিওরাল অ্যাক্টিভেশন: আনন্দ ফিরিয়ে আনা'),
        paragraphs: [
          l(
            'When substances take up a lot of life, other sources of enjoyment fade. In early recovery, life can feel empty and boring, which is a major trigger. Behavioural activation means scheduling small pleasant and meaningful activities on purpose, even before you feel like doing them.',
            'নেশা যখন জীবনের অনেকটা দখল করে নেয়, আনন্দের অন্য উৎসগুলো হারিয়ে যায়। সুস্থতার শুরুতে জীবন ফাঁকা আর একঘেয়ে লাগতে পারে, যা একটি বড় ট্রিগার। বিহেভিওরাল অ্যাক্টিভেশন মানে ইচ্ছা না হলেও আগে থেকে ছোট ছোট আনন্দদায়ক ও অর্থবহ কাজ সময় ধরে রাখা।'
          ),
          l(
            'Motivation often follows action, not the other way round. Mix three kinds of activities: pleasure (music, cricket, cooking), mastery (learning a skill, finishing a task) and connection (family, friends, prayer or community).',
            'প্রায়ই কাজ করার পরে উৎসাহ আসে, আগে নয়। তিন ধরনের কাজ মেশান: আনন্দ (গান, ক্রিকেট, রান্না), দক্ষতা (কিছু শেখা, কাজ শেষ করা) এবং সম্পর্ক (পরিবার, বন্ধু, নামাজ/প্রার্থনা বা সমাজ)।'
          )
        ],
        keyPoints: [
          l('Empty time is a trigger. Plan it.', 'ফাঁকা সময় একটি ট্রিগার। এর পরিকল্পনা করুন।'),
          l('Act first, motivation follows.', 'আগে কাজ, তারপর উৎসাহ।'),
          l('Mix pleasure, mastery and connection.', 'আনন্দ, দক্ষতা আর সম্পর্ক মেশান।')
        ]
      },
      {
        id: 'm5-e1',
        kind: 'exercise',
        minutes: 10,
        title: l('My pleasant activity plan', 'আমার আনন্দদায়ক কাজের পরিকল্পনা'),
        intro: l(
          'List activities that give you pleasure, a sense of achievement, or connection, and when you will do them this week.',
          'যে কাজগুলো আনন্দ, অর্জনের অনুভূতি বা সম্পর্ক দেয় সেগুলোর তালিকা করুন, এবং এই সপ্তাহে কখন করবেন লিখুন।'
        ),
        fields: [
          { id: 'activities', type: 'list', rows: 5, label: l('Activities I enjoy or value', 'যে কাজগুলো আমি উপভোগ করি বা মূল্য দিই') },
          { id: 'schedule', type: 'textarea', label: l('When I will do them this week', 'এই সপ্তাহে কখন করব') },
          { id: 'riskyTime', type: 'text', label: l('My most empty or risky time of day, and what I will do then', 'দিনের সবচেয়ে ফাঁকা বা ঝুঁকিপূর্ণ সময়, আর তখন কী করব') }
        ]
      }
    ],
    practice: [
      l('Do one pleasant activity today, even for 15 minutes, and rate your mood before and after.', 'আজ ১৫ মিনিট হলেও একটি আনন্দদায়ক কাজ করুন, আর আগে-পরে মন কেমন ছিল রেট করুন।'),
      l('Practise 5-4-3-2-1 grounding once today.', 'আজ একবার ৫-৪-৩-২-১ গ্রাউন্ডিং অনুশীলন করুন।'),
      l('Plan your riskiest hour of the day in advance.', 'দিনের সবচেয়ে ঝুঁকিপূর্ণ ঘণ্টাটার পরিকল্পনা আগেই করুন।')
    ]
  },

  // ---------------------------------------------------------------- Module 6
  {
    id: 'm6',
    number: 6,
    color: 'cyan',
    title: l('Refusal Skills and Support', 'না বলার দক্ষতা ও সাপোর্ট'),
    subtitle: l('Saying no with confidence, and building your support team', 'আত্মবিশ্বাস নিয়ে না বলা এবং নিজের সাপোর্ট টিম তৈরি'),
    goal: l(
      'Practise a clear way to refuse offers, and identify who supports your recovery and who puts it at risk.',
      'অফার ফিরিয়ে দেওয়ার একটি পরিষ্কার উপায় অনুশীলন করা, এবং কে সুস্থতায় সাহায্য করে আর কে ঝুঁকিতে ফেলে তা চিহ্নিত করা।'
    ),
    items: [
      {
        id: 'm6-l1',
        kind: 'lesson',
        minutes: 5,
        title: l('How to say no', 'কীভাবে না বলবেন'),
        paragraphs: [
          l(
            'Being offered a substance is one of the most common high-risk moments. A good refusal is quick and clear: say "No" first, keep eye contact, use a firm and calm voice, and do not over-explain or make excuses that invite argument ("maybe later").',
            'কেউ নেশার জিনিস অফার করা সবচেয়ে সাধারণ ঝুঁকিপূর্ণ মুহূর্তগুলোর একটি। ভালোভাবে না বলা মানে দ্রুত ও পরিষ্কার হওয়া: প্রথমেই "না" বলুন, চোখে চোখ রাখুন, শান্ত ও দৃঢ় গলায় বলুন, আর বেশি ব্যাখ্যা বা তর্কের সুযোগ দেয় এমন অজুহাত দেবেন না ("পরে দেখি")।'
          ),
          l(
            'Then suggest something else or change the subject. If the person keeps pushing, ask them to stop, and leave if you need to. A real friend will respect your recovery.',
            'তারপর অন্য কিছু করার প্রস্তাব দিন বা কথা ঘুরিয়ে দিন। কেউ বারবার চাপ দিলে থামতে বলুন, দরকার হলে চলে যান। সত্যিকারের বন্ধু আপনার সুস্থতাকে সম্মান করবে।'
          )
        ],
        keyPoints: [
          l('Say "No" first, clearly and calmly.', 'প্রথমেই পরিষ্কার ও শান্তভাবে "না" বলুন।'),
          l('Don\'t leave the door open with "maybe later".', '"পরে দেখি" বলে দরজা খোলা রাখবেন না।'),
          l('Offer an alternative, change the subject, or leave.', 'বিকল্প প্রস্তাব দিন, কথা ঘোরান, বা চলে যান।')
        ]
      },
      {
        id: 'm6-e1',
        kind: 'exercise',
        minutes: 8,
        title: l('My refusal script', 'আমার না বলার স্ক্রিপ্ট'),
        intro: l(
          'Prepare what you will say, then practise it out loud or in front of a mirror until it feels natural.',
          'কী বলবেন তা তৈরি করুন, তারপর স্বাভাবিক না লাগা পর্যন্ত জোরে বা আয়নার সামনে অনুশীলন করুন।'
        ),
        fields: [
          { id: 'who', type: 'text', label: l('Who is most likely to offer?', 'কে অফার করার সম্ভাবনা সবচেয়ে বেশি?') },
          { id: 'line', type: 'text', label: l('What I will say', 'আমি যা বলব') },
          { id: 'alternative', type: 'text', label: l('What I will suggest instead', 'বদলে যা প্রস্তাব দেব') },
          { id: 'exit', type: 'text', label: l('How I will leave if they keep pushing', 'চাপ দিতে থাকলে কীভাবে চলে যাব') }
        ]
      },
      {
        id: 'm6-e2',
        kind: 'exercise',
        minutes: 8,
        title: l('My support network', 'আমার সাপোর্ট নেটওয়ার্ক'),
        intro: l(
          'Recovery is easier with people on your side. Think honestly about the people around you.',
          'পাশে মানুষ থাকলে সুস্থ হওয়া সহজ হয়। চারপাশের মানুষদের নিয়ে সৎভাবে ভাবুন।'
        ),
        fields: [
          { id: 'supporters', type: 'list', rows: 3, label: l('People who support my recovery', 'যারা আমার সুস্থতায় সাহায্য করে') },
          { id: 'risky', type: 'textarea', label: l('People I need distance or boundaries with', 'যাদের থেকে দূরত্ব বা সীমা রাখা দরকার') },
          { id: 'ask', type: 'text', label: l('One kind of help I will ask for this week', 'এই সপ্তাহে যে একটি সাহায্য চাইব') }
        ]
      }
    ],
    practice: [
      l('Say your refusal line out loud 5 times today.', 'আজ ৫ বার জোরে আপনার না বলার লাইনটি বলুন।'),
      l('Reach out to one supportive person today, even with a short message.', 'আজ একজন সহায়ক মানুষের সাথে যোগাযোগ করুন, ছোট একটি মেসেজ হলেও।'),
      l('Delete or block one contact who only connects you with using.', 'শুধু নেশার সাথে যুক্ত করে এমন একটি কন্টাক্ট ডিলিট বা ব্লক করুন।')
    ]
  },

  // ---------------------------------------------------------------- Module 7
  {
    id: 'm7',
    number: 7,
    color: 'orange',
    title: l('Problem Solving and Hidden Decisions', 'সমস্যা সমাধান ও লুকানো সিদ্ধান্ত'),
    subtitle: l('Solve problems step by step, and spot "seemingly irrelevant decisions"', 'ধাপে ধাপে সমস্যা সমাধান, আর "আপাত অপ্রাসঙ্গিক সিদ্ধান্ত" চেনা'),
    goal: l(
      'Use a clear 5-step method for life problems, and catch the small choices that quietly lead you toward using.',
      'জীবনের সমস্যার জন্য ৫ ধাপের একটি পরিষ্কার পদ্ধতি ব্যবহার করা, এবং যে ছোট সিদ্ধান্তগুলো চুপচাপ নেশার দিকে নিয়ে যায় সেগুলো ধরা।'
    ),
    items: [
      {
        id: 'm7-l1',
        kind: 'lesson',
        minutes: 5,
        title: l('Five steps to solve a problem', 'সমস্যা সমাধানের পাঁচ ধাপ'),
        paragraphs: [
          l(
            'Unsolved problems (money, work, family conflict) create stress, and stress is a trigger. A simple CBT method: 1) Define the problem clearly. 2) Brainstorm every possible solution without judging. 3) List pros and cons of the best few. 4) Choose one and plan the steps. 5) Try it, then review what happened.',
            'সমাধান না হওয়া সমস্যা (টাকা, কাজ, পারিবারিক ঝামেলা) চাপ তৈরি করে, আর চাপ একটি ট্রিগার। CBT-র একটি সহজ পদ্ধতি: ১) সমস্যাটি পরিষ্কারভাবে বলুন। ২) বিচার না করে সম্ভাব্য সব সমাধান লিখুন। ৩) সেরা কয়েকটির ভালো-মন্দ লিখুন। ৪) একটি বেছে নিয়ে ধাপগুলো ঠিক করুন। ৫) চেষ্টা করুন, তারপর কী হলো দেখুন।'
          )
        ],
        keyPoints: [
          l('Define, brainstorm, weigh, choose, review.', 'সংজ্ঞা, ভাবনা, ওজন, বাছাই, পর্যালোচনা।'),
          l('Big problems become manageable in small steps.', 'বড় সমস্যা ছোট ধাপে সামলানো যায়।')
        ]
      },
      {
        id: 'm7-e1',
        kind: 'exercise',
        minutes: 12,
        repeatable: true,
        title: l('Problem-solving worksheet', 'সমস্যা সমাধান ওয়ার্কশিট'),
        intro: l('Pick one real problem that is stressing you right now.', 'এখন চাপ দিচ্ছে এমন একটি বাস্তব সমস্যা বেছে নিন।'),
        fields: [
          { id: 'problem', type: 'textarea', label: l('The problem, in one or two sentences', 'সমস্যাটি, এক-দুই বাক্যে') },
          { id: 'options', type: 'list', rows: 4, label: l('Possible solutions', 'সম্ভাব্য সমাধান') },
          { id: 'choice', type: 'textarea', label: l('Best option and why', 'সেরা উপায় এবং কেন') },
          { id: 'steps', type: 'textarea', label: l('First steps and when', 'প্রথম ধাপগুলো এবং কখন') }
        ]
      },
      {
        id: 'm7-l2',
        kind: 'lesson',
        minutes: 5,
        title: l('Seemingly irrelevant decisions', 'আপাত অপ্রাসঙ্গিক সিদ্ধান্ত'),
        paragraphs: [
          l(
            'Many relapses do not start with a decision to use. They start with small choices that seem unrelated: "I\'ll just take the shortcut past the old place", "I\'ll keep some cash on me", "I\'ll say hi to my old friend, just to chat". Each step moves you closer to a high-risk situation.',
            'অনেক রিল্যাপস নেশা করার সিদ্ধান্ত দিয়ে শুরু হয় না। শুরু হয় ছোট ছোট সিদ্ধান্ত দিয়ে যা সম্পর্কহীন মনে হয়: "পুরোনো জায়গার পাশ দিয়ে শর্টকাটে যাই", "কিছু নগদ টাকা সাথে রাখি", "পুরোনো বন্ধুকে একটু হাই বলি, শুধু গল্প"। প্রতিটি ধাপ আপনাকে ঝুঁকিপূর্ণ পরিস্থিতির আরও কাছে নিয়ে যায়।'
          ),
          l(
            'At each choice, ask: "Does this move me toward or away from using?" Pick the safer option early, when it is still easy.',
            'প্রতিটি সিদ্ধান্তে জিজ্ঞেস করুন: "এটা কি আমাকে নেশার কাছে নিচ্ছে নাকি দূরে?" আগেভাগেই, যখন সহজ, নিরাপদ পথটা বেছে নিন।'
          )
        ],
        keyPoints: [
          l('Relapse often begins with "harmless" small choices.', 'রিল্যাপস প্রায়ই "নিরীহ" ছোট সিদ্ধান্ত দিয়ে শুরু হয়।'),
          l('Ask: toward or away from using?', 'জিজ্ঞেস করুন: নেশার দিকে নাকি দূরে?')
        ]
      },
      {
        id: 'm7-e2',
        kind: 'exercise',
        minutes: 8,
        title: l('Decision chain review', 'সিদ্ধান্তের চেইন পর্যালোচনা'),
        intro: l(
          'Look back at a past lapse or near-miss and find the small decisions along the way.',
          'অতীতের একটি পিছলে যাওয়া বা প্রায় ঘটে যাওয়া ঘটনা দেখুন, আর পথে ছোট সিদ্ধান্তগুলো খুঁজে বের করুন।'
        ),
        fields: [
          { id: 'decisions', type: 'list', rows: 4, label: l('The small decisions, in order', 'ছোট সিদ্ধান্তগুলো, ক্রমানুসারে') },
          { id: 'safer', type: 'textarea', label: l('A safer choice I could have made at the first step', 'প্রথম ধাপে যে নিরাপদ সিদ্ধান্ত নিতে পারতাম') }
        ]
      }
    ],
    practice: [
      l('Use the 5 steps on one small problem today.', 'আজ একটি ছোট সমস্যায় ৫টি ধাপ ব্যবহার করুন।'),
      l('Before each plan today, ask "toward or away from using?"', 'আজ প্রতিটি পরিকল্পনার আগে জিজ্ঞেস করুন "নেশার দিকে নাকি দূরে?"'),
      l('Remove one easy access point: extra cash, a stash, or an old route.', 'সহজে হাতে পাওয়ার একটি পথ সরান: বাড়তি টাকা, লুকানো জিনিস বা পুরোনো রাস্তা।')
    ]
  },

  // ---------------------------------------------------------------- Module 8
  {
    id: 'm8',
    number: 8,
    color: 'teal',
    title: l('Relapse Prevention Plan', 'রিল্যাপস প্রতিরোধ পরিকল্পনা'),
    subtitle: l('Warning signs, lapses, and a balanced life', 'সতর্কসংকেত, পিছলে যাওয়া, আর ভারসাম্যপূর্ণ জীবন'),
    goal: l(
      'Bring everything together into your personal plan for staying well and for what to do if you slip.',
      'সবকিছু একসাথে করে ভালো থাকার এবং পিছলে গেলে কী করবেন তার ব্যক্তিগত পরিকল্পনা তৈরি করা।'
    ),
    items: [
      {
        id: 'm8-l1',
        kind: 'lesson',
        minutes: 6,
        title: l('Lapse is not relapse', 'পিছলে যাওয়া মানেই রিল্যাপস নয়'),
        paragraphs: [
          l(
            'A lapse is a single slip. A relapse is a return to the old pattern. What turns a lapse into a relapse is often the "abstinence violation effect": thinking "I\'ve ruined everything, so I may as well keep going". This is all-or-nothing thinking.',
            'ল্যাপস হলো একবার পিছলে যাওয়া। রিল্যাপস হলো পুরোনো অভ্যাসে ফিরে যাওয়া। একবারের পিছলানোকে রিল্যাপসে পরিণত করে প্রায়ই এই চিন্তা: "সব নষ্ট করে ফেলেছি, তাহলে চালিয়েই যাই"। এটা সব-অথবা-কিছুই-না চিন্তা।'
          ),
          l(
            'If you slip: stop as soon as you can, get somewhere safe, reach out to someone, and treat it as information, not proof of failure. Ask what triggered it and what you will do differently. Your days of recovery still count.',
            'পিছলে গেলে: যত দ্রুত সম্ভব থামুন, নিরাপদ জায়গায় যান, কারো সাথে যোগাযোগ করুন, আর একে ব্যর্থতার প্রমাণ নয়, তথ্য হিসেবে দেখুন। কী ট্রিগার করেছিল আর পরের বার কী ভিন্নভাবে করবেন ভাবুন। সুস্থ থাকার দিনগুলো এখনো গণনায় আছে।'
          )
        ],
        keyPoints: [
          l('One slip does not erase your progress.', 'একবার পিছলানো আপনার অগ্রগতি মুছে দেয় না।'),
          l('Stop, get safe, reach out, learn.', 'থামুন, নিরাপদ হন, যোগাযোগ করুন, শিখুন।')
        ]
      },
      {
        id: 'm8-l2',
        kind: 'lesson',
        minutes: 5,
        title: l('Warning signs and lifestyle balance', 'সতর্কসংকেত ও জীবনের ভারসাম্য'),
        paragraphs: [
          l(
            'Relapse usually builds slowly: skipping routines, isolating, poor sleep, romanticising past use, stopping the skills that helped. Knowing your own early warning signs lets you act early.',
            'রিল্যাপস সাধারণত ধীরে ধীরে তৈরি হয়: রুটিন বাদ দেওয়া, একা হয়ে যাওয়া, ঘুম খারাপ, পুরোনো নেশার দিনগুলো মধুর মনে হওয়া, কাজে আসা দক্ষতাগুলো বন্ধ করা। নিজের শুরুর সতর্কসংকেতগুলো জানলে আগেভাগে ব্যবস্থা নেওয়া যায়।'
          ),
          l(
            'A balanced life protects recovery. When life is all "shoulds" (duties) and no "wants" (rest, joy), the urge to reward yourself with a substance grows. Plan for both every week.',
            'ভারসাম্যপূর্ণ জীবন সুস্থতাকে রক্ষা করে। জীবন যখন শুধু "করতে হবে" (দায়িত্ব) আর কোনো "করতে চাই" (বিশ্রাম, আনন্দ) থাকে না, তখন নেশা দিয়ে নিজেকে পুরস্কৃত করার ইচ্ছা বাড়ে। প্রতি সপ্তাহে দুটোরই পরিকল্পনা করুন।'
          )
        ],
        keyPoints: [
          l('Relapse is a process with early warning signs.', 'রিল্যাপস একটি প্রক্রিয়া, যার শুরুর সতর্কসংকেত থাকে।'),
          l('Balance duties with rest and enjoyment.', 'দায়িত্বের সাথে বিশ্রাম ও আনন্দের ভারসাম্য রাখুন।')
        ]
      },
      {
        id: 'm8-e1',
        kind: 'exercise',
        minutes: 15,
        title: l('My relapse prevention plan', 'আমার রিল্যাপস প্রতিরোধ পরিকল্পনা'),
        intro: l(
          'This is your personal plan. Share it with your doctor or a trusted person, and review it every month.',
          'এটি আপনার ব্যক্তিগত পরিকল্পনা। আপনার ডাক্তার বা বিশ্বস্ত কারো সাথে শেয়ার করুন, আর প্রতি মাসে দেখে নিন।'
        ),
        fields: [
          { id: 'warning', type: 'list', rows: 4, label: l('My early warning signs', 'আমার শুরুর সতর্কসংকেত') },
          { id: 'highRisk', type: 'textarea', label: l('My high-risk situations', 'আমার ঝুঁকিপূর্ণ পরিস্থিতি') },
          { id: 'coping', type: 'textarea', label: l('Skills that work best for me', 'যে দক্ষতাগুলো আমার জন্য সবচেয়ে ভালো কাজ করে') },
          { id: 'contacts', type: 'list', rows: 3, label: l('People I will contact (name and number)', 'যাদের সাথে যোগাযোগ করব (নাম ও নম্বর)') },
          { id: 'ifSlip', type: 'textarea', label: l('If I slip, I will...', 'যদি পিছলে যাই, আমি...') },
          { id: 'balance', type: 'textarea', label: l('What I will do every week for rest and joy', 'বিশ্রাম ও আনন্দের জন্য প্রতি সপ্তাহে যা করব') }
        ]
      },
      {
        id: 'm8-e2',
        kind: 'exercise',
        minutes: 6,
        title: l('Letter to my future self', 'ভবিষ্যতের আমাকে চিঠি'),
        intro: l(
          'Write a short letter to yourself to read on a hard day. Remind yourself what you have learned and how far you have come.',
          'কঠিন দিনে পড়ার জন্য নিজেকে একটি ছোট চিঠি লিখুন। কী শিখেছেন আর কতদূর এসেছেন তা মনে করিয়ে দিন।'
        ),
        fields: [{ id: 'letter', type: 'textarea', label: l('Dear me...', 'প্রিয় আমি...') }]
      }
    ],
    practice: [
      l('Read your relapse prevention plan once today.', 'আজ একবার আপনার রিল্যাপস প্রতিরোধ পরিকল্পনা পড়ুন।'),
      l('Check yourself against your warning-sign list tonight.', 'আজ রাতে সতর্কসংকেতের তালিকার সাথে নিজেকে মিলিয়ে দেখুন।'),
      l('Do one "want" activity today, just for you.', 'আজ শুধু নিজের জন্য একটি "করতে চাই" কাজ করুন।')
    ]
  }
];

export const ALL_PROGRAM_ITEMS: { module: CbtModule; item: ProgramItem }[] = CBT_MODULES.flatMap((module) =>
  module.items.map((item) => ({ module, item }))
);

export function findProgramItem(itemId: string) {
  return ALL_PROGRAM_ITEMS.find((x) => x.item.id === itemId);
}
