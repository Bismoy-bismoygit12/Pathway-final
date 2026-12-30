/**
 * Pathway training: the learning paths, the talent questions and every lesson.
 *
 * The AI trainer never writes lessons. It only teaches from what is written in this file,
 * so a person can read and correct every lesson here before it reaches a user.
 * Each path has 4 levels with 2 short lessons each (8 days). A lesson is meant to take 10 to 20 minutes.
 * `answer` is the position of the right option, counted from 0. It is never sent to the browser.
 */

const b = (en, bn) => ({ en, bn });

export const TRACKS = [
    {
        key: "writing",
        kind: "online",
        title: b("Writing", "লেখালেখি"),
        blurb: b(
            "Learn to put your thoughts into clear words: short notes, stories and posts.",
            "নিজের ভাবনা পরিষ্কার ভাষায় লিখতে শিখুন: ছোট লেখা, গল্প ও পোস্ট।"
        ),
        why: b(
            "You like words, stories and explaining things.",
            "আপনি শব্দ, গল্প আর বুঝিয়ে বলা পছন্দ করেন।"
        )
    },
    {
        key: "design",
        kind: "online",
        title: b("Graphic design", "গ্রাফিক ডিজাইন"),
        blurb: b(
            "Learn colour, layout and fonts, and make a simple poster on your phone.",
            "রং, সাজানো ও ফন্ট শিখুন, আর ফোনেই একটি সহজ পোস্টার বানান।"
        ),
        why: b(
            "You notice how things look and enjoy making them look better.",
            "জিনিস দেখতে কেমন তা আপনি খেয়াল করেন এবং সুন্দর করে সাজাতে ভালোবাসেন।"
        )
    },
    {
        key: "computer",
        kind: "online",
        title: b("Computer skills", "কম্পিউটার দক্ষতা"),
        blurb: b(
            "Learn typing, files, documents, simple sheets and safe use of the internet.",
            "টাইপিং, ফাইল, ডকুমেন্ট, সহজ শিট এবং ইন্টারনেটের নিরাপদ ব্যবহার শিখুন।"
        ),
        why: b(
            "You like order and getting everyday tasks done properly.",
            "আপনি গোছানো কাজ এবং রোজকার কাজ ঠিকভাবে শেষ করা পছন্দ করেন।"
        )
    },
    {
        key: "coding",
        kind: "online",
        title: b("Coding basics", "কোডিং এর শুরু"),
        blurb: b(
            "Learn how a web page is built with HTML and CSS, one small step a day.",
            "HTML ও CSS দিয়ে ওয়েব পেজ কীভাবে তৈরি হয় তা শিখুন, প্রতিদিন একটি ছোট ধাপে।"
        ),
        why: b(
            "You enjoy puzzles and finding out how things work.",
            "আপনি ধাঁধা মেলাতে এবং জিনিস কীভাবে কাজ করে তা বুঝতে ভালোবাসেন।"
        )
    },
    {
        key: "fitness",
        kind: "offline",
        title: b("Sports and fitness practice", "খেলাধুলা ও ফিটনেস অনুশীলন"),
        blurb: b(
            "The app does not coach a sport. It helps you plan, keep a routine and count your practice.",
            "অ্যাপ খেলা শেখায় না। এটি আপনাকে পরিকল্পনা করতে, রুটিন ধরে রাখতে ও অনুশীলনের হিসাব রাখতে সাহায্য করে।"
        ),
        why: b(
            "You feel best when your body is moving.",
            "শরীর নড়াচড়ায় থাকলে আপনার সবচেয়ে ভালো লাগে।"
        )
    }
];

export const TRACK_KEYS = TRACKS.map((t) => t.key);

const opt = (id, en, bn, scores) => ({ id, label: b(en, bn), scores });

export const DISCOVERY_QUESTIONS = [
    {
        id: "q1",
        text: b("With a free hour, what would you most like to do?", "এক ঘণ্টা ফাঁকা সময় পেলে কোনটি করতে সবচেয়ে ভালো লাগবে?"),
        options: [
            opt("a", "Write something down", "কিছু একটা লিখতে", { writing: 2 }),
            opt("b", "Draw or decorate something", "আঁকতে বা কিছু সাজাতে", { design: 2 }),
            opt("c", "Try out an app or a computer", "কোনো অ্যাপ বা কম্পিউটার ঘেঁটে দেখতে", { computer: 1, coding: 1 }),
            opt("d", "Go out and play or exercise", "বাইরে গিয়ে খেলতে বা ব্যায়াম করতে", { fitness: 2 })
        ]
    },
    {
        id: "q2",
        text: b("What do people ask you for help with?", "মানুষ আপনার কাছে কোন কাজে সাহায্য চায়?"),
        options: [
            opt("a", "Writing a message or an application", "মেসেজ বা দরখাস্ত লিখে দিতে", { writing: 2 }),
            opt("b", "Choosing colours or making something look nice", "রং বেছে দিতে বা কিছু সুন্দর করে দিতে", { design: 2 }),
            opt("c", "Fixing a phone or computer problem", "ফোন বা কম্পিউটারের সমস্যা ঠিক করতে", { computer: 2, coding: 1 }),
            opt("d", "Joining a game or a team", "খেলায় বা দলে যোগ দিতে", { fitness: 2 })
        ]
    },
    {
        id: "q3",
        text: b("How do you like to solve a problem?", "কোনো সমস্যা কীভাবে সমাধান করতে ভালো লাগে?"),
        options: [
            opt("a", "Think it through in words", "কথায় বা লিখে ভেবে", { writing: 2 }),
            opt("b", "Sketch it or picture it", "এঁকে বা ছবির মতো কল্পনা করে", { design: 2 }),
            opt("c", "Break it into small steps", "ছোট ছোট ধাপে ভাগ করে", { coding: 2, computer: 1 }),
            opt("d", "Get up and try it", "উঠে গিয়ে হাতে করে দেখে", { fitness: 2 })
        ]
    },
    {
        id: "q4",
        text: b("Which of these would you be proud to show someone?", "এর মধ্যে কোনটি কাউকে দেখাতে পারলে গর্ব হবে?"),
        options: [
            opt("a", "A story or post I wrote", "নিজের লেখা গল্প বা পোস্ট", { writing: 2 }),
            opt("b", "A poster or card I made", "নিজের বানানো পোস্টার বা কার্ড", { design: 2 }),
            opt("c", "A tidy document or sheet I prepared", "নিজের তৈরি গোছানো ডকুমেন্ট বা শিট", { computer: 2 }),
            opt("d", "A web page I built", "নিজের বানানো ওয়েব পেজ", { coding: 2 })
        ]
    },
    {
        id: "q5",
        text: b("Which sounds most like you?", "কোন কথাটি আপনার সঙ্গে সবচেয়ে মেলে?"),
        options: [
            opt("a", "I notice spelling and how sentences sound", "বানান আর বাক্য কেমন শোনায় তা আমার চোখে পড়ে", { writing: 2 }),
            opt("b", "I notice colours and shapes", "রং আর আকার আমার চোখে পড়ে", { design: 2 }),
            opt("c", "I like things in order", "গোছানো জিনিস আমার ভালো লাগে", { computer: 2, coding: 1 }),
            opt("d", "I cannot sit still for long", "বেশিক্ষণ এক জায়গায় বসে থাকতে পারি না", { fitness: 2 })
        ]
    },
    {
        id: "q6",
        text: b("What do you have to practise with?", "অনুশীলনের জন্য আপনার হাতে কী আছে?"),
        options: [
            opt("a", "Only a phone", "শুধু ফোন", { writing: 1, design: 1, fitness: 1 }),
            opt("b", "A phone, and sometimes a computer", "ফোন, মাঝে মাঝে কম্পিউটার", { computer: 1, coding: 1, writing: 1 }),
            opt("c", "A computer most days", "প্রায় প্রতিদিন কম্পিউটার", { coding: 2, computer: 2 }),
            opt("d", "An open field or space nearby", "কাছাকাছি মাঠ বা খোলা জায়গা", { fitness: 2 })
        ]
    },
    {
        id: "q7",
        text: b("Which task would you pick first?", "কোন কাজটি আগে বেছে নেবেন?"),
        options: [
            opt("a", "Write 5 lines about your day", "নিজের দিন নিয়ে ৫ লাইন লেখা", { writing: 2 }),
            opt("b", "Pick 3 colours that go well together", "একসঙ্গে মানায় এমন ৩টি রং বাছা", { design: 2 }),
            opt("c", "Put a list of numbers in order", "কিছু সংখ্যা সাজিয়ে তালিকা করা", { computer: 1, coding: 2 }),
            opt("d", "Do 10 minutes of stretching", "১০ মিনিট স্ট্রেচিং করা", { fitness: 2 })
        ]
    },
    {
        id: "q8",
        text: b("What would you like to be able to say in two months?", "দুই মাস পর কোন কথাটি বলতে পারলে ভালো লাগবে?"),
        options: [
            opt("a", "I write clearly now", "আমি এখন গুছিয়ে লিখতে পারি", { writing: 2 }),
            opt("b", "I can design a poster", "আমি পোস্টার ডিজাইন করতে পারি", { design: 2 }),
            opt("c", "I can work on a computer with confidence", "আমি নিশ্চিন্তে কম্পিউটারে কাজ করতে পারি", { computer: 2 }),
            opt("d", "I built my own web page", "আমি নিজের ওয়েব পেজ বানিয়েছি", { coding: 2 }),
            opt("e", "I practise regularly and feel fitter", "আমি নিয়মিত অনুশীলন করি এবং আগের চেয়ে ফিট", { fitness: 2 })
        ]
    }
];

/** The short hands-on task at the end of the talent questions. The answer is free text. */
export const TRYOUT_TASK = b(
    "A small try-out: in 2 to 4 lines, tell us about something you once made, fixed, wrote or played that you enjoyed. There is no right or wrong answer.",
    "একটি ছোট try-out: ২ থেকে ৪ লাইনে লিখুন, কখনো এমন কিছু বানিয়েছেন, ঠিক করেছেন, লিখেছেন বা খেলেছেন যা করতে ভালো লেগেছিল। এখানে ঠিক বা ভুল উত্তর নেই।"
);

const quiz = (qEn, qBn, optsEn, optsBn, answer) => ({ q: b(qEn, qBn), options: { en: optsEn, bn: optsBn }, answer });

const lesson = (level, title, intro, points, task, questions) => ({ level, title, intro, points, task, quiz: questions });

export const LESSONS = {
    writing: [
        lesson(
            1,
            b("Write like you talk", "যেভাবে বলেন, সেভাবেই লিখুন"),
            b("Good writing starts with simple, honest sentences.", "ভালো লেখা শুরু হয় সহজ ও সত্যি বাক্য দিয়ে।"),
            {
                en: ["Use short sentences. One idea in one sentence.", "Choose everyday words over difficult ones.", "Read it aloud. If you stumble, make it simpler."],
                bn: ["ছোট বাক্য লিখুন। এক বাক্যে একটি ভাবনা।", "কঠিন শব্দের বদলে রোজকার শব্দ বেছে নিন।", "জোরে পড়ুন। কোথাও আটকে গেলে আরও সহজ করুন।"]
            },
            b("Write 5 short sentences about what you saw this morning.", "আজ সকালে যা দেখেছেন তা নিয়ে ৫টি ছোট বাক্য লিখুন।"),
            [
                quiz("Which sentence is easier to read?", "কোন বাক্যটি পড়তে সহজ?", ["I drank tea in the morning.", "In the morning hours the consumption of tea was carried out by me.", "Tea, morning, I, consumption."], ["আমি সকালে চা খেয়েছি।", "প্রভাতকালে আমার দ্বারা চা পান কার্য সম্পাদিত হয়েছে।", "চা, সকাল, আমি, পান।"], 0),
                quiz("What is a good way to check your writing?", "লেখা ঠিক আছে কিনা দেখার ভালো উপায় কোনটি?", ["Add more difficult words", "Read it aloud", "Make every sentence longer"], ["আরও কঠিন শব্দ যোগ করা", "জোরে পড়ে দেখা", "প্রতিটি বাক্য লম্বা করা"], 1)
            ]
        ),
        lesson(
            1,
            b("One paragraph, one idea", "এক অনুচ্ছেদে একটি ভাবনা"),
            b("A paragraph is a small group of sentences about the same thing.", "অনুচ্ছেদ হলো একই বিষয়ের কয়েকটি বাক্য।"),
            {
                en: ["Start with a sentence that says what the paragraph is about.", "Add 2 or 3 sentences that explain or give an example.", "When the idea changes, start a new paragraph."],
                bn: ["প্রথম বাক্যে বলুন অনুচ্ছেদটি কী নিয়ে।", "তারপর ২-৩টি বাক্যে ব্যাখ্যা বা উদাহরণ দিন।", "ভাবনা বদলালে নতুন অনুচ্ছেদ শুরু করুন।"]
            },
            b("Write one paragraph of 4 sentences about your favourite food.", "আপনার প্রিয় খাবার নিয়ে ৪ বাক্যের একটি অনুচ্ছেদ লিখুন।"),
            [
                quiz("What does the first sentence of a paragraph do?", "অনুচ্ছেদের প্রথম বাক্যের কাজ কী?", ["Says what the paragraph is about", "Ends the story", "Lists all the details"], ["অনুচ্ছেদটি কী নিয়ে তা বলা", "গল্প শেষ করা", "সব খুঁটিনাটি লেখা"], 0),
                quiz("When do you start a new paragraph?", "নতুন অনুচ্ছেদ কখন শুরু করবেন?", ["After every sentence", "When the idea changes", "Never"], ["প্রতিটি বাক্যের পর", "ভাবনা বদলালে", "কখনোই না"], 1)
            ]
        ),
        lesson(
            2,
            b("Describe with the senses", "ইন্দ্রিয় দিয়ে বর্ণনা"),
            b("Readers enjoy writing that lets them see, hear and feel.", "যে লেখা পড়ে দেখা, শোনা ও অনুভব করা যায়, পাঠক সেটি পছন্দ করে।"),
            {
                en: ["Say what you see, hear, smell, taste or touch.", "Show, do not only tell: 'his hands were shaking' says more than 'he was nervous'.", "Two good details are better than ten weak ones."],
                bn: ["কী দেখছেন, শুনছেন, গন্ধ পাচ্ছেন, স্বাদ বা ছোঁয়া পাচ্ছেন তা লিখুন।", "শুধু বলবেন না, দেখান: 'সে ভয় পেয়েছিল' এর চেয়ে 'তার হাত কাঁপছিল' বেশি বলে।", "দশটি দুর্বল বর্ণনার চেয়ে দুটি ভালো বর্ণনা বেশি কাজের।"]
            },
            b("Describe a tea stall or a place near you in 5 sentences, using at least 3 senses.", "কাছের একটি চায়ের দোকান বা জায়গা ৫ বাক্যে বর্ণনা করুন, অন্তত ৩টি ইন্দ্রিয় ব্যবহার করে।"),
            [
                quiz("Which line shows instead of tells?", "কোন লাইনটি শুধু না বলে দেখাচ্ছে?", ["She was happy.", "She laughed and clapped her hands.", "She had a feeling."], ["সে খুশি ছিল।", "সে হেসে উঠে হাততালি দিল।", "তার একটা অনুভূতি হলো।"], 1),
                quiz("How many details does a good description need?", "ভালো বর্ণনায় কতগুলো খুঁটিনাটি লাগে?", ["As many as possible", "A few well chosen ones", "None"], ["যত বেশি সম্ভব", "বেছে নেওয়া অল্প কয়েকটি", "একটিও না"], 1)
            ]
        ),
        lesson(
            2,
            b("A beginning, a middle and an end", "শুরু, মাঝখান ও শেষ"),
            b("Even a very short story needs three parts.", "খুব ছোট গল্পেও তিনটি অংশ লাগে।"),
            {
                en: ["Beginning: who is it about and where are they?", "Middle: something happens or changes.", "End: how does it settle? Keep it short."],
                bn: ["শুরু: কাকে নিয়ে গল্প, সে কোথায়?", "মাঝখান: কিছু একটা ঘটে বা বদলায়।", "শেষ: ব্যাপারটি কীভাবে মেটে? ছোট রাখুন।"]
            },
            b("Write a story of 6 to 8 sentences about someone who finds something on the road.", "রাস্তায় কিছু একটা কুড়িয়ে পাওয়া একজনকে নিয়ে ৬-৮ বাক্যের একটি গল্প লিখুন।"),
            [
                quiz("What happens in the middle of a story?", "গল্পের মাঝখানে কী হয়?", ["Nothing", "Something happens or changes", "The story is introduced"], ["কিছুই না", "কিছু একটা ঘটে বা বদলায়", "গল্পের পরিচয় দেওয়া হয়"], 1),
                quiz("Which part tells us who the story is about?", "গল্পটি কাকে নিয়ে তা কোন অংশে জানা যায়?", ["Beginning", "Middle", "End"], ["শুরু", "মাঝখান", "শেষ"], 0)
            ]
        ),
        lesson(
            3,
            b("Writing for a reader", "পাঠকের জন্য লেখা"),
            b("Before you write, ask who will read it.", "লেখার আগে ভাবুন, কে পড়বে।"),
            {
                en: ["A message to a friend and a letter to an office use different words.", "Put the most important thing first.", "Leave out what the reader does not need."],
                bn: ["বন্ধুকে মেসেজ আর অফিসে চিঠির ভাষা আলাদা।", "সবচেয়ে জরুরি কথাটি আগে লিখুন।", "পাঠকের যা দরকার নেই তা বাদ দিন।"]
            },
            b("Write a 4 line message asking a neighbour to lend you a ladder for one day.", "প্রতিবেশীর কাছে এক দিনের জন্য একটি মই চেয়ে ৪ লাইনের মেসেজ লিখুন।"),
            [
                quiz("What should come first in a message?", "মেসেজে কোনটি আগে আসা উচিত?", ["The most important thing", "A long greeting", "The date"], ["সবচেয়ে জরুরি কথা", "লম্বা শুভেচ্ছা", "তারিখ"], 0),
                quiz("Why think about the reader?", "পাঠকের কথা ভাবা কেন দরকার?", ["To choose the right words and tone", "To make it longer", "It is not needed"], ["ঠিক শব্দ ও সুর বেছে নিতে", "লেখা লম্বা করতে", "দরকার নেই"], 0)
            ]
        ),
        lesson(
            3,
            b("Editing your own work", "নিজের লেখা সম্পাদনা"),
            b("The first draft is never the last. Good writers rewrite.", "প্রথম খসড়াই শেষ লেখা নয়। ভালো লেখকেরা বারবার ঠিক করেন।"),
            {
                en: ["Rest a little, then read it again with fresh eyes.", "Cut words that add nothing.", "Check spelling, full stops and names last."],
                bn: ["একটু বিরতি নিয়ে নতুন চোখে আবার পড়ুন।", "যে শব্দ কিছু যোগ করে না তা কেটে দিন।", "সবশেষে বানান, দাঁড়ি ও নাম মিলিয়ে নিন।"]
            },
            b("Take your paragraph from an earlier day and rewrite it shorter and clearer. Paste the new version.", "আগের কোনো দিনের অনুচ্ছেদ নিয়ে সেটি আরও ছোট ও পরিষ্কার করে আবার লিখুন। নতুন লেখাটি দিন।"),
            [
                quiz("What do you check last when editing?", "সম্পাদনায় সবশেষে কী দেখবেন?", ["Spelling and punctuation", "The main idea", "Whether to write at all"], ["বানান ও যতিচিহ্ন", "মূল ভাবনা", "লিখবেন কিনা"], 0),
                quiz("What should you do with words that add nothing?", "যে শব্দ কিছু যোগ করে না তা নিয়ে কী করবেন?", ["Keep them", "Cut them", "Repeat them"], ["রেখে দেবেন", "কেটে দেবেন", "আবার লিখবেন"], 1)
            ]
        ),
        lesson(
            4,
            b("A short post that people finish", "ছোট পোস্ট, যা মানুষ শেষ পর্যন্ত পড়ে"),
            b("Online, people decide in the first line whether to keep reading.", "অনলাইনে মানুষ প্রথম লাইন দেখেই ঠিক করে পড়বে কিনা।"),
            {
                en: ["Open with a line that makes the reader curious.", "Keep to one topic and short paragraphs.", "End with one clear thought, not a list."],
                bn: ["এমন লাইন দিয়ে শুরু করুন যা কৌতূহল জাগায়।", "একটি বিষয়ে থাকুন, অনুচ্ছেদ ছোট রাখুন।", "শেষে একটি পরিষ্কার কথা রাখুন, তালিকা নয়।"]
            },
            b("Write a post of 6 to 8 sentences about a small thing you learned this week.", "এই সপ্তাহে শেখা একটি ছোট বিষয় নিয়ে ৬-৮ বাক্যের একটি পোস্ট লিখুন।"),
            [
                quiz("What is the job of the first line?", "প্রথম লাইনের কাজ কী?", ["To make the reader want to go on", "To say thank you", "To list everything"], ["পাঠককে পড়তে আগ্রহী করা", "ধন্যবাদ দেওয়া", "সব কিছুর তালিকা দেওয়া"], 0),
                quiz("How many topics should a short post have?", "একটি ছোট পোস্টে কয়টি বিষয় থাকা ভালো?", ["One", "Five", "As many as possible"], ["একটি", "পাঁচটি", "যত বেশি সম্ভব"], 0)
            ]
        ),
        lesson(
            4,
            b("Your final piece", "আপনার শেষ লেখা"),
            b("Bring together everything: simple words, clear paragraphs, details and editing.", "যা শিখেছেন সব একসঙ্গে আনুন: সহজ শব্দ, পরিষ্কার অনুচ্ছেদ, বর্ণনা ও সম্পাদনা।"),
            {
                en: ["Choose a topic you care about.", "Plan three parts before you write.", "Write, rest, then edit once."],
                bn: ["এমন বিষয় বেছে নিন যা আপনার কাছে গুরুত্বপূর্ণ।", "লেখার আগে তিনটি অংশ ঠিক করে নিন।", "লিখুন, বিরতি নিন, তারপর একবার সম্পাদনা করুন।"]
            },
            b("Write a piece of 10 to 15 sentences on any topic you choose. This is your final work.", "নিজের পছন্দের যেকোনো বিষয়ে ১০-১৫ বাক্যের একটি লেখা লিখুন। এটিই আপনার শেষ কাজ।"),
            [
                quiz("What do you do before you start writing a longer piece?", "বড় লেখা শুরুর আগে কী করবেন?", ["Plan its parts", "Count the words", "Nothing"], ["অংশগুলো ঠিক করে নেবেন", "শব্দ গুনবেন", "কিছুই না"], 0),
                quiz("What comes after the first draft?", "প্রথম খসড়ার পর কী আসে?", ["Editing", "Deleting everything", "Nothing more"], ["সম্পাদনা", "সব মুছে ফেলা", "আর কিছু না"], 0)
            ]
        )
    ],

    design: [
        lesson(
            1,
            b("What design is for", "ডিজাইন কেন"),
            b("Design is not decoration. It helps people understand something quickly.", "ডিজাইন মানে সাজসজ্জা নয়। এর কাজ মানুষকে দ্রুত বোঝানো।"),
            {
                en: ["Every design has one main message.", "The eye should find that message first.", "Less on the page usually works better."],
                bn: ["প্রতিটি ডিজাইনে একটি মূল বার্তা থাকে।", "চোখ যেন সবার আগে সেই বার্তাটি পায়।", "পাতায় কম জিনিস থাকলে সাধারণত বেশি কাজ হয়।"]
            },
            b("Look at a poster or a shop sign near you. Write what its main message is and what you would remove.", "কাছের একটি পোস্টার বা দোকানের সাইনবোর্ড দেখুন। লিখুন এর মূল বার্তা কী এবং আপনি কী বাদ দিতেন।"),
            [
                quiz("What is the main job of a design?", "ডিজাইনের মূল কাজ কী?", ["To use many colours", "To help people understand quickly", "To fill the page"], ["অনেক রং ব্যবহার করা", "মানুষকে দ্রুত বোঝানো", "পাতা ভরে ফেলা"], 1),
                quiz("How many main messages should one poster have?", "একটি পোস্টারে কয়টি মূল বার্তা থাকা উচিত?", ["One", "Four", "As many as fit"], ["একটি", "চারটি", "যতগুলো ধরে"], 0)
            ]
        ),
        lesson(
            1,
            b("Colours that work together", "যে রংগুলো একসঙ্গে মানায়"),
            b("A few colours used well look better than many.", "অনেক রঙের চেয়ে অল্প রং ঠিকভাবে ব্যবহার করলে বেশি ভালো দেখায়।"),
            {
                en: ["Pick one main colour, one helper colour and one for small highlights.", "Dark text on a light background is the easiest to read.", "Warm colours (red, orange) feel lively. Cool colours (blue, green) feel calm."],
                bn: ["একটি মূল রং, একটি সহায়ক রং আর ছোট হাইলাইটের জন্য একটি রং বেছে নিন।", "হালকা পটভূমিতে গাঢ় লেখা সবচেয়ে সহজে পড়া যায়।", "উষ্ণ রং (লাল, কমলা) প্রাণবন্ত লাগে। শীতল রং (নীল, সবুজ) শান্ত লাগে।"]
            },
            b("Choose 3 colours for a poster about a blood donation camp. Name them and say why you chose each.", "রক্তদান ক্যাম্পের পোস্টারের জন্য ৩টি রং বেছে নিন। রংগুলোর নাম ও প্রতিটি বেছে নেওয়ার কারণ লিখুন।"),
            [
                quiz("Which is easiest to read?", "কোনটি সবচেয়ে সহজে পড়া যায়?", ["Yellow text on white", "Dark text on a light background", "Red text on green"], ["সাদার উপর হলুদ লেখা", "হালকা পটভূমিতে গাঢ় লেখা", "সবুজের উপর লাল লেখা"], 1),
                quiz("Which colours feel calm?", "কোন রংগুলো শান্ত লাগে?", ["Red and orange", "Blue and green", "All colours the same"], ["লাল ও কমলা", "নীল ও সবুজ", "সব রং একই রকম"], 1)
            ]
        ),
        lesson(
            2,
            b("Fonts and reading", "ফন্ট ও পড়া"),
            b("The letters you choose change how a message feels.", "অক্ষরের ধরন বদলালে বার্তার অনুভূতিও বদলায়।"),
            {
                en: ["Use at most two fonts in one design.", "Make the heading clearly bigger than the rest.", "Fancy fonts are for a few words only, never for long text."],
                bn: ["এক ডিজাইনে বড়জোর দুটি ফন্ট ব্যবহার করুন।", "শিরোনাম বাকি লেখার চেয়ে স্পষ্টভাবে বড় রাখুন।", "নকশাদার ফন্ট শুধু অল্প কয়েকটি শব্দের জন্য, লম্বা লেখায় নয়।"]
            },
            b("Write the heading and two lines of text for a poster for a free tuition class. Say which should be biggest and why.", "একটি বিনামূল্যের টিউশন ক্লাসের পোস্টারের শিরোনাম ও দুই লাইন লেখা লিখুন। কোনটি সবচেয়ে বড় হবে ও কেন, তা বলুন।"),
            [
                quiz("How many fonts should one design use at most?", "এক ডিজাইনে বড়জোর কয়টি ফন্ট?", ["Two", "Five", "Eight"], ["দুটি", "পাঁচটি", "আটটি"], 0),
                quiz("Where do fancy fonts fit?", "নকশাদার ফন্ট কোথায় মানায়?", ["Long paragraphs", "A few words only", "Everywhere"], ["লম্বা অনুচ্ছেদে", "শুধু অল্প কয়েকটি শব্দে", "সব জায়গায়"], 1)
            ]
        ),
        lesson(
            2,
            b("Layout and empty space", "সাজানো ও ফাঁকা জায়গা"),
            b("Where you place things matters as much as the things themselves.", "জিনিসগুলো কোথায় বসাবেন তা জিনিসগুলোর মতোই জরুরি।"),
            {
                en: ["Line things up along the same edge.", "Keep related things close and unrelated things apart.", "Empty space is not waste. It lets the eye rest."],
                bn: ["জিনিসগুলো একই রেখা বরাবর সাজান।", "সম্পর্কিত জিনিস কাছাকাছি, আলাদা জিনিস দূরে রাখুন।", "ফাঁকা জায়গা অপচয় নয়। এতে চোখ বিশ্রাম পায়।"]
            },
            b("Describe in words how you would lay out a poster with a heading, one picture, a date and a phone number: what goes on top, middle and bottom.", "শিরোনাম, একটি ছবি, তারিখ ও ফোন নম্বর দিয়ে একটি পোস্টার কীভাবে সাজাবেন তা লিখে বর্ণনা করুন: উপরে, মাঝখানে ও নিচে কী থাকবে।"),
            [
                quiz("What is empty space for?", "ফাঁকা জায়গার কাজ কী?", ["It is wasted", "It lets the eye rest", "It must be filled"], ["এটি অপচয়", "চোখকে বিশ্রাম দেয়", "এটি ভরতেই হবে"], 1),
                quiz("Where do related things go?", "সম্পর্কিত জিনিস কোথায় রাখবেন?", ["Close together", "In opposite corners", "Anywhere"], ["কাছাকাছি", "উল্টো কোণে", "যেখানে খুশি"], 0)
            ]
        ),
        lesson(
            3,
            b("Your first poster on a phone", "ফোনে আপনার প্রথম পোস্টার"),
            b("Free tools such as Canva let you design on a phone.", "Canva এর মতো ফ্রি টুল দিয়ে ফোনেই ডিজাইন করা যায়।"),
            {
                en: ["Start from a blank page, not a busy template.", "Add the heading first, then the details.", "Use your 3 colours and at most 2 fonts."],
                bn: ["ভরা টেমপ্লেট নয়, ফাঁকা পাতা দিয়ে শুরু করুন।", "আগে শিরোনাম বসান, পরে বাকি তথ্য।", "আপনার ৩টি রং ও বড়জোর ২টি ফন্ট ব্যবহার করুন।"]
            },
            b("Make a simple poster for a local cricket match, on a phone or on paper. Then describe it: colours, fonts and where each thing sits.", "ফোনে বা কাগজে পাড়ার ক্রিকেট ম্যাচের একটি সহজ পোস্টার বানান। তারপর বর্ণনা করুন: রং, ফন্ট এবং কোন জিনিস কোথায়।"),
            [
                quiz("What do you place first?", "সবার আগে কী বসাবেন?", ["The heading", "The phone number", "A border"], ["শিরোনাম", "ফোন নম্বর", "বর্ডার"], 0),
                quiz("What is a good starting point?", "কোনটি দিয়ে শুরু করা ভালো?", ["A blank page", "The busiest template", "Ten pictures"], ["ফাঁকা পাতা", "সবচেয়ে ভরা টেমপ্লেট", "দশটি ছবি"], 0)
            ]
        ),
        lesson(
            3,
            b("Pictures and icons", "ছবি ও আইকন"),
            b("One strong picture says more than many small ones.", "অনেক ছোট ছবির চেয়ে একটি জোরালো ছবি বেশি বলে।"),
            {
                en: ["Use a clear, sharp picture that matches the message.", "Use only pictures you are allowed to use, such as your own or free ones.", "Do not stretch a picture out of shape."],
                bn: ["বার্তার সঙ্গে মেলে এমন পরিষ্কার, ঝকঝকে ছবি ব্যবহার করুন।", "শুধু সেই ছবি নিন যা ব্যবহারের অনুমতি আছে, যেমন নিজের তোলা বা ফ্রি ছবি।", "ছবি টেনে বিকৃত করবেন না।"]
            },
            b("Choose one picture idea for a poster about keeping your street clean. Describe the picture and why it fits.", "নিজের রাস্তা পরিষ্কার রাখা নিয়ে পোস্টারের জন্য একটি ছবির আইডিয়া ঠিক করুন। ছবিটি বর্ণনা করুন এবং কেন মানায় তা লিখুন।"),
            [
                quiz("Which pictures may you use?", "কোন ছবি ব্যবহার করা যাবে?", ["Any picture from the internet", "Your own or free to use pictures", "Only famous ones"], ["ইন্টারনেটের যেকোনো ছবি", "নিজের তোলা বা ফ্রি ব্যবহারের ছবি", "শুধু বিখ্যাত ছবি"], 1),
                quiz("What is better on a poster?", "পোস্টারে কোনটি ভালো?", ["One strong picture", "Twelve small pictures", "No message"], ["একটি জোরালো ছবি", "বারোটি ছোট ছবি", "কোনো বার্তা না থাকা"], 0)
            ]
        ),
        lesson(
            4,
            b("Checking your own design", "নিজের ডিজাইন যাচাই"),
            b("Step back and look at your work like a stranger would.", "একটু দূর থেকে অচেনা মানুষের চোখে নিজের কাজ দেখুন।"),
            {
                en: ["Can you read the main message in 3 seconds?", "Is anything too small, too close to the edge or hard to read?", "Ask one person what they noticed first."],
                bn: ["৩ সেকেন্ডে মূল বার্তাটি পড়া যায় কি?", "কিছু কি খুব ছোট, কিনারার খুব কাছে বা পড়তে কঠিন?", "একজনকে জিজ্ঞেস করুন, সে প্রথমে কী খেয়াল করল।"]
            },
            b("Look at your cricket poster again. List 3 things you would improve and why.", "আপনার ক্রিকেট পোস্টারটি আবার দেখুন। কোন ৩টি জিনিস আরও ভালো করবেন ও কেন, তা লিখুন।"),
            [
                quiz("How quickly should the main message be readable?", "মূল বার্তা কত দ্রুত পড়া যাওয়া উচিত?", ["In about 3 seconds", "In a minute", "It does not matter"], ["প্রায় ৩ সেকেন্ডে", "এক মিনিটে", "কোনো ব্যাপার না"], 0),
                quiz("What is a useful question to ask someone?", "কাউকে কোন প্রশ্নটি করা কাজে দেয়?", ["What did you notice first?", "Do you like me?", "How much does it cost?"], ["প্রথমে কী খেয়াল করলে?", "আমাকে পছন্দ করো?", "এর দাম কত?"], 0)
            ]
        ),
        lesson(
            4,
            b("Your final design", "আপনার শেষ ডিজাইন"),
            b("Use message, colour, fonts, layout and a picture together.", "বার্তা, রং, ফন্ট, সাজানো ও ছবি একসঙ্গে ব্যবহার করুন।"),
            {
                en: ["Write the main message in one line first.", "Plan the layout on paper before you open any tool.", "Check it with the 3 second test."],
                bn: ["আগে মূল বার্তাটি এক লাইনে লিখুন।", "টুল খোলার আগে কাগজে লেআউট এঁকে নিন।", "৩ সেকেন্ডের পরীক্ষা দিয়ে মিলিয়ে নিন।"]
            },
            b("Design a poster for an event of your choice. Describe the message, colours, fonts, layout and picture. This is your final work.", "নিজের পছন্দের একটি অনুষ্ঠানের পোস্টার ডিজাইন করুন। বার্তা, রং, ফন্ট, লেআউট ও ছবি বর্ণনা করুন। এটিই আপনার শেষ কাজ।"),
            [
                quiz("What do you write first?", "সবার আগে কী লিখবেন?", ["The main message in one line", "The smallest detail", "Your name"], ["এক লাইনে মূল বার্তা", "সবচেয়ে ছোট তথ্য", "নিজের নাম"], 0),
                quiz("Where do you plan the layout first?", "লেআউট আগে কোথায় ঠিক করবেন?", ["On paper", "Nowhere", "After printing"], ["কাগজে", "কোথাও না", "ছাপানোর পর"], 0)
            ]
        )
    ],

    computer: [
        lesson(
            1,
            b("Getting comfortable", "স্বচ্ছন্দ হওয়া"),
            b("A computer or phone follows clear rules. Once you know a few, the rest gets easier.", "কম্পিউটার বা ফোন পরিষ্কার নিয়মে চলে। কয়েকটি জানলে বাকিটা সহজ হয়ে যায়।"),
            {
                en: ["A file is one thing you saved: a photo, a document, a song.", "A folder is a box that holds files.", "Give files clear names, such as 'Electric bill March'."],
                bn: ["ফাইল হলো আপনার সেভ করা একটি জিনিস: ছবি, ডকুমেন্ট বা গান।", "ফোল্ডার হলো ফাইল রাখার বাক্স।", "ফাইলের পরিষ্কার নাম দিন, যেমন 'বিদ্যুৎ বিল মার্চ'।"]
            },
            b("Think of 6 files you have or might have. Write the names of 3 folders you would make and which files go in each.", "আপনার আছে বা থাকতে পারে এমন ৬টি ফাইলের কথা ভাবুন। কোন ৩টি ফোল্ডার বানাবেন ও কোন ফাইল কোথায় রাখবেন, তা লিখুন।"),
            [
                quiz("What is a folder?", "ফোল্ডার কী?", ["A box that holds files", "A kind of virus", "A password"], ["ফাইল রাখার বাক্স", "এক ধরনের ভাইরাস", "একটি পাসওয়ার্ড"], 0),
                quiz("Which file name is clearest?", "কোন ফাইলের নাম সবচেয়ে পরিষ্কার?", ["doc1", "Electric bill March", "aaaa"], ["doc1", "বিদ্যুৎ বিল মার্চ", "aaaa"], 1)
            ]
        ),
        lesson(
            1,
            b("Typing without fear", "ভয় ছাড়া টাইপিং"),
            b("Typing gets faster with a little daily practice, not with force.", "টাইপিং জোর করে নয়, রোজ একটু অনুশীলনে দ্রুত হয়।"),
            {
                en: ["Accuracy first, speed later.", "Practise 10 minutes a day rather than one hour a week.", "Learn the basics: space, enter, backspace and shift for capital letters."],
                bn: ["আগে নির্ভুলতা, পরে গতি।", "সপ্তাহে এক ঘণ্টার চেয়ে রোজ ১০ মিনিট অনুশীলন ভালো।", "মূল বোতামগুলো শিখুন: space, enter, backspace এবং বড় হাতের অক্ষরের জন্য shift।"]
            },
            b("Type 5 sentences about your neighbourhood here, slowly and without mistakes.", "আপনার এলাকা নিয়ে ৫টি বাক্য এখানে টাইপ করুন, ধীরে এবং ভুল ছাড়া।"),
            [
                quiz("What matters first in typing?", "টাইপিংয়ে আগে কোনটি জরুরি?", ["Speed", "Accuracy", "Loud keys"], ["গতি", "নির্ভুলতা", "জোরে চাপ দেওয়া"], 1),
                quiz("Which practice plan works better?", "কোন অনুশীলন বেশি কাজের?", ["10 minutes every day", "One hour once a week", "Only when in a hurry"], ["প্রতিদিন ১০ মিনিট", "সপ্তাহে একবার এক ঘণ্টা", "শুধু তাড়ার সময়"], 0)
            ]
        ),
        lesson(
            2,
            b("Writing a document", "ডকুমেন্ট লেখা"),
            b("Apps such as Google Docs or Word let you write, correct and share a page.", "Google Docs বা Word এর মতো অ্যাপে একটি পাতা লেখা, ঠিক করা ও শেয়ার করা যায়।"),
            {
                en: ["Give the document a title at the top.", "Use headings and short paragraphs.", "Save often, or use an app that saves by itself."],
                bn: ["উপরে ডকুমেন্টের একটি শিরোনাম দিন।", "উপশিরোনাম ও ছোট অনুচ্ছেদ ব্যবহার করুন।", "বারবার সেভ করুন, বা এমন অ্যাপ নিন যা নিজে সেভ করে।"]
            },
            b("Write a short notice for your building about a water tank cleaning day: a title, the date and 3 lines.", "আপনার ভবনের জন্য পানির ট্যাংক পরিষ্কারের দিন নিয়ে একটি ছোট নোটিশ লিখুন: শিরোনাম, তারিখ ও ৩ লাইন।"),
            [
                quiz("What goes at the top of a document?", "ডকুমেন্টের উপরে কী থাকে?", ["A title", "The page number only", "Nothing"], ["শিরোনাম", "শুধু পাতার নম্বর", "কিছুই না"], 0),
                quiz("Why save often?", "বারবার সেভ কেন করবেন?", ["So work is not lost", "To make it longer", "It slows the computer"], ["যাতে কাজ হারিয়ে না যায়", "লেখা লম্বা করতে", "এতে কম্পিউটার ধীর হয়"], 0)
            ]
        ),
        lesson(
            2,
            b("A simple sheet", "একটি সহজ শিট"),
            b("A sheet is a table of rows and columns that can add up numbers for you.", "শিট হলো সারি ও কলামের টেবিল, যা আপনার হয়ে সংখ্যা যোগ করে দিতে পারে।"),
            {
                en: ["Each column holds one kind of thing: date, item, amount.", "Each row is one entry.", "A total at the bottom adds the amounts for you."],
                bn: ["প্রতিটি কলামে এক ধরনের তথ্য থাকে: তারিখ, জিনিস, টাকা।", "প্রতিটি সারি একটি এন্ট্রি।", "নিচের মোট ঘরটি টাকার অঙ্ক নিজে যোগ করে দেয়।"]
            },
            b("Plan a sheet for one week of household shopping. Write the column names and 3 example rows.", "এক সপ্তাহের বাজারের হিসাবের একটি শিট পরিকল্পনা করুন। কলামের নাম ও ৩টি উদাহরণ সারি লিখুন।"),
            [
                quiz("What does one row hold?", "একটি সারিতে কী থাকে?", ["One entry", "All the totals", "The file name"], ["একটি এন্ট্রি", "সব মোট হিসাব", "ফাইলের নাম"], 0),
                quiz("What does a column hold?", "একটি কলামে কী থাকে?", ["One kind of thing", "Everything mixed", "Only pictures"], ["এক ধরনের তথ্য", "সব কিছু মিশিয়ে", "শুধু ছবি"], 0)
            ]
        ),
        lesson(
            3,
            b("Searching well", "ভালোভাবে খোঁজা"),
            b("Finding good information is a skill of its own.", "ভালো তথ্য খুঁজে পাওয়াও একটি আলাদা দক্ষতা।"),
            {
                en: ["Use a few exact words, not a long sentence.", "Look at who wrote the page before you trust it.", "Check an important fact in a second place."],
                bn: ["লম্বা বাক্য নয়, কয়েকটি নির্দিষ্ট শব্দ লিখুন।", "বিশ্বাস করার আগে দেখুন পাতাটি কে লিখেছে।", "জরুরি তথ্য আরেক জায়গায় মিলিয়ে নিন।"]
            },
            b("Write the search words you would use to find train times from Dhaka to Chattogram, and how you would check the answer is right.", "ঢাকা থেকে চট্টগ্রামের ট্রেনের সময় খুঁজতে কোন শব্দগুলো লিখবেন, আর উত্তর ঠিক কিনা কীভাবে মিলিয়ে নেবেন, তা লিখুন।"),
            [
                quiz("What is a good search?", "ভালো সার্চ কোনটি?", ["A few exact words", "A whole paragraph", "One letter"], ["কয়েকটি নির্দিষ্ট শব্দ", "পুরো একটি অনুচ্ছেদ", "একটি অক্ষর"], 0),
                quiz("How do you check an important fact?", "জরুরি তথ্য কীভাবে যাচাই করবেন?", ["Look in a second place", "Believe the first page", "Ask no one"], ["আরেক জায়গায় দেখে", "প্রথম পাতাই বিশ্বাস করে", "কাউকে না জিজ্ঞেস করে"], 0)
            ]
        ),
        lesson(
            3,
            b("Staying safe online", "অনলাইনে নিরাপদ থাকা"),
            b("A few habits protect your accounts and your money.", "কয়েকটি অভ্যাস আপনার অ্যাকাউন্ট ও টাকা সুরক্ষিত রাখে।"),
            {
                en: ["Use a long password and a different one for important accounts.", "Never share a PIN or an OTP code with anyone, even if they say they are from the bank.", "Do not open links from people you do not know."],
                bn: ["লম্বা পাসওয়ার্ড দিন, জরুরি অ্যাকাউন্টে আলাদা পাসওয়ার্ড রাখুন।", "PIN বা OTP কোড কাউকে দেবেন না, ব্যাংকের লোক পরিচয় দিলেও না।", "অচেনা কারও পাঠানো লিংক খুলবেন না।"]
            },
            b("Someone calls saying your mobile banking account will close unless you tell them the code you just received. Write what you would do and why.", "কেউ ফোন করে বলল, এইমাত্র আসা কোডটি না বললে আপনার মোবাইল ব্যাংকিং অ্যাকাউন্ট বন্ধ হয়ে যাবে। আপনি কী করবেন ও কেন, তা লিখুন।"),
            [
                quiz("Who may you share an OTP code with?", "OTP কোড কাকে দেওয়া যাবে?", ["No one", "Anyone who calls from the bank", "A friend online"], ["কাউকেই না", "ব্যাংক পরিচয়ে যে ফোন করে", "অনলাইনের বন্ধুকে"], 0),
                quiz("What do you do with a link from a stranger?", "অচেনা কারও পাঠানো লিংক নিয়ে কী করবেন?", ["Do not open it", "Open it quickly", "Forward it"], ["খুলবেন না", "তাড়াতাড়ি খুলবেন", "অন্যদের পাঠাবেন"], 0)
            ]
        ),
        lesson(
            4,
            b("Email that gets answered", "যে ইমেইলের উত্তর আসে"),
            b("A clear email saves time for you and the reader.", "পরিষ্কার ইমেইল আপনার ও পাঠকের দুজনেরই সময় বাঁচায়।"),
            {
                en: ["Write a subject line that says what the email is about.", "Greet, say what you need in the first two lines, then thank.", "Read it once before you send."],
                bn: ["বিষয়ের ঘরে লিখুন ইমেইলটি কী নিয়ে।", "সম্ভাষণ দিন, প্রথম দুই লাইনে কী দরকার বলুন, তারপর ধন্যবাদ দিন।", "পাঠানোর আগে একবার পড়ে নিন।"]
            },
            b("Write an email with a subject line asking a school office for a copy of a certificate.", "স্কুল অফিসের কাছে একটি সার্টিফিকেটের কপি চেয়ে বিষয়সহ একটি ইমেইল লিখুন।"),
            [
                quiz("What does the subject line do?", "বিষয়ের ঘরের কাজ কী?", ["Says what the email is about", "Holds your password", "Is always empty"], ["ইমেইলটি কী নিয়ে তা বলে", "পাসওয়ার্ড রাখে", "সবসময় ফাঁকা থাকে"], 0),
                quiz("Where do you say what you need?", "কী দরকার তা কোথায় বলবেন?", ["In the first two lines", "Only at the very end", "Nowhere"], ["প্রথম দুই লাইনে", "শুধু একদম শেষে", "কোথাও না"], 0)
            ]
        ),
        lesson(
            4,
            b("Your final work", "আপনার শেষ কাজ"),
            b("Put documents, sheets, search and safety to use in one small project.", "ডকুমেন্ট, শিট, সার্চ ও নিরাপত্তা একটি ছোট প্রজেক্টে কাজে লাগান।"),
            {
                en: ["Choose something real from your life to organise.", "Plan the folders, the document and the sheet you need.", "Keep it small enough to finish."],
                bn: ["নিজের জীবনের বাস্তব কিছু গোছানোর জন্য বেছে নিন।", "কোন ফোল্ডার, ডকুমেন্ট ও শিট লাগবে তা ঠিক করুন।", "এমন ছোট রাখুন যাতে শেষ করা যায়।"]
            },
            b("Plan a small project, such as a monthly budget or a family contact list. Describe the folder, the document, the sheet columns and how you keep it safe. This is your final work.", "একটি ছোট প্রজেক্ট পরিকল্পনা করুন, যেমন মাসের বাজেট বা পরিবারের ফোন নম্বরের তালিকা। ফোল্ডার, ডকুমেন্ট, শিটের কলাম ও কীভাবে নিরাপদ রাখবেন তা বর্ণনা করুন। এটিই আপনার শেষ কাজ।"),
            [
                quiz("How big should a first project be?", "প্রথম প্রজেক্ট কত বড় হওয়া উচিত?", ["Small enough to finish", "As big as possible", "It does not matter"], ["শেষ করা যায় এমন ছোট", "যত বড় সম্ভব", "কোনো ব্যাপার না"], 0),
                quiz("What do you plan first?", "আগে কী ঠিক করবেন?", ["What you need to organise", "The font colour", "Nothing"], ["কী গোছাতে হবে", "ফন্টের রং", "কিছুই না"], 0)
            ]
        )
    ],

    coding: [
        lesson(
            1,
            b("What a web page is", "ওয়েব পেজ কী"),
            b("Every web page is a text file that a browser reads and draws.", "প্রতিটি ওয়েব পেজ একটি টেক্সট ফাইল, যা ব্রাউজার পড়ে ও এঁকে দেখায়।"),
            {
                en: ["HTML says what is on the page: headings, text, pictures.", "CSS says how it looks: colours, sizes, spacing.", "You can write both in a free online editor, even on a phone."],
                bn: ["HTML বলে পাতায় কী আছে: শিরোনাম, লেখা, ছবি।", "CSS বলে দেখতে কেমন হবে: রং, আকার, ফাঁক।", "দুটোই ফ্রি অনলাইন এডিটরে লেখা যায়, ফোনেও।"]
            },
            b("In your own words, explain to a friend the difference between HTML and CSS in 3 or 4 sentences.", "নিজের ভাষায় ৩-৪ বাক্যে একজন বন্ধুকে HTML ও CSS এর পার্থক্য বুঝিয়ে লিখুন।"),
            [
                quiz("What does HTML describe?", "HTML কী বর্ণনা করে?", ["What is on the page", "How fast the internet is", "The price of a phone"], ["পাতায় কী আছে", "ইন্টারনেট কত দ্রুত", "ফোনের দাম"], 0),
                quiz("What does CSS describe?", "CSS কী বর্ণনা করে?", ["How the page looks", "Who made the page", "The password"], ["পাতা দেখতে কেমন", "পাতাটি কে বানিয়েছে", "পাসওয়ার্ড"], 0)
            ]
        ),
        lesson(
            1,
            b("Your first tags", "আপনার প্রথম ট্যাগ"),
            b("HTML uses tags. Most tags open and close around their content.", "HTML ট্যাগ দিয়ে লেখা হয়। বেশিরভাগ ট্যাগ লেখার দুই পাশে খোলে ও বন্ধ হয়।"),
            {
                en: ["<h1>Hello</h1> makes a big heading.", "<p>Some text</p> makes a paragraph.", "A closing tag has a slash: </p>."],
                bn: ["<h1>Hello</h1> একটি বড় শিরোনাম বানায়।", "<p>Some text</p> একটি অনুচ্ছেদ বানায়।", "বন্ধ করার ট্যাগে একটি স্ল্যাশ থাকে: </p>।"]
            },
            b("Write HTML with one heading holding your name and two paragraphs about yourself.", "নিজের নাম দিয়ে একটি শিরোনাম এবং নিজের সম্পর্কে দুটি অনুচ্ছেদসহ HTML লিখুন।"),
            [
                quiz("Which tag makes a paragraph?", "কোন ট্যাগ অনুচ্ছেদ বানায়?", ["<p>", "<h1>", "<img>"], ["<p>", "<h1>", "<img>"], 0),
                quiz("How does a closing tag look?", "বন্ধ করার ট্যাগ দেখতে কেমন?", ["</p>", "<p/>>", "(p)"], ["</p>", "<p/>>", "(p)"], 0)
            ]
        ),
        lesson(
            2,
            b("Lists and links", "তালিকা ও লিংক"),
            b("Lists organise things. Links connect pages.", "তালিকা জিনিস গুছিয়ে রাখে। লিংক পাতাগুলোকে জোড়ে।"),
            {
                en: ["<ul> holds a list and each <li> is one item.", "<a href=\"https://example.com\">Visit</a> makes a link.", "The href part holds the address the link opens."],
                bn: ["<ul> একটি তালিকা ধরে রাখে, প্রতিটি <li> একটি আইটেম।", "<a href=\"https://example.com\">Visit</a> একটি লিংক বানায়।", "href অংশে থাকে সেই ঠিকানা যা লিংকটি খোলে।"]
            },
            b("Write HTML for a list of 3 things you like, and one link to any website.", "আপনার পছন্দের ৩টি জিনিসের একটি তালিকা এবং যেকোনো ওয়েবসাইটের একটি লিংকসহ HTML লিখুন।"),
            [
                quiz("Which tag is one list item?", "কোন ট্যাগ তালিকার একটি আইটেম?", ["<li>", "<ul>", "<a>"], ["<li>", "<ul>", "<a>"], 0),
                quiz("What does href hold?", "href এ কী থাকে?", ["The address the link opens", "The colour", "The font size"], ["লিংক যে ঠিকানা খোলে", "রং", "ফন্টের আকার"], 0)
            ]
        ),
        lesson(
            2,
            b("Pictures on a page", "পাতায় ছবি"),
            b("The img tag shows a picture and needs no closing tag.", "img ট্যাগ ছবি দেখায় এবং এর বন্ধ করার ট্যাগ লাগে না।"),
            {
                en: ["<img src=\"cat.jpg\" alt=\"A sleeping cat\"> shows a picture.", "src is where the picture file is.", "alt is a short description for people who cannot see the picture."],
                bn: ["<img src=\"cat.jpg\" alt=\"A sleeping cat\"> একটি ছবি দেখায়।", "src হলো ছবির ফাইল কোথায় আছে।", "alt হলো ছোট বর্ণনা, যারা ছবি দেখতে পায় না তাদের জন্য।"]
            },
            b("Write an img tag for a picture of your favourite place, with a good alt description.", "আপনার প্রিয় জায়গার ছবির জন্য একটি ভালো alt বর্ণনাসহ img ট্যাগ লিখুন।"),
            [
                quiz("What is alt for?", "alt কীসের জন্য?", ["Describing the picture", "Making it bigger", "Changing the colour"], ["ছবির বর্ণনা দিতে", "ছবি বড় করতে", "রং বদলাতে"], 0),
                quiz("What does src hold?", "src এ কী থাকে?", ["Where the picture file is", "The heading", "The list"], ["ছবির ফাইল কোথায় আছে", "শিরোনাম", "তালিকা"], 0)
            ]
        ),
        lesson(
            3,
            b("First steps in CSS", "CSS এর প্রথম ধাপ"),
            b("A CSS rule picks something on the page and says how it should look.", "একটি CSS নিয়ম পাতার কিছু একটা বেছে নেয় এবং বলে সেটি কেমন দেখাবে।"),
            {
                en: ["h1 { color: blue; } makes every big heading blue.", "The part before the braces chooses what to style.", "Each line inside ends with a semicolon."],
                bn: ["h1 { color: blue; } সব বড় শিরোনাম নীল করে।", "ব্র্যাকেটের আগের অংশ ঠিক করে কোনটিকে সাজানো হবে।", "ভেতরের প্রতিটি লাইন সেমিকোলন দিয়ে শেষ হয়।"]
            },
            b("Write CSS that makes headings green and paragraphs a size of 18px.", "এমন CSS লিখুন যা শিরোনাম সবুজ করে এবং অনুচ্ছেদের আকার 18px করে।"),
            [
                quiz("What ends each line inside a CSS rule?", "CSS নিয়মের ভেতরে প্রতিটি লাইন কী দিয়ে শেষ হয়?", ["A semicolon", "A comma", "A question mark"], ["সেমিকোলন", "কমা", "প্রশ্নবোধক চিহ্ন"], 0),
                quiz("What does 'h1 { color: blue; }' do?", "'h1 { color: blue; }' কী করে?", ["Makes big headings blue", "Deletes headings", "Adds a picture"], ["বড় শিরোনাম নীল করে", "শিরোনাম মুছে দেয়", "একটি ছবি যোগ করে"], 0)
            ]
        ),
        lesson(
            3,
            b("Space and boxes", "ফাঁক ও বাক্স"),
            b("Every element on a page is a box. CSS controls the space in and around it.", "পাতার প্রতিটি উপাদান একটি বাক্স। CSS এর ভেতরের ও চারপাশের ফাঁক নিয়ন্ত্রণ করে।"),
            {
                en: ["padding is space inside the box, around the content.", "margin is space outside the box, between it and its neighbours.", "background-color fills the box with a colour."],
                bn: ["padding হলো বাক্সের ভেতরের ফাঁক, লেখার চারপাশে।", "margin হলো বাক্সের বাইরের ফাঁক, পাশের জিনিসের সঙ্গে দূরত্ব।", "background-color বাক্সটি রং দিয়ে ভরে।"]
            },
            b("Write CSS for a paragraph with a light yellow background, 16px padding and 20px margin.", "হালকা হলুদ পটভূমি, 16px padding ও 20px margin সহ একটি অনুচ্ছেদের CSS লিখুন।"),
            [
                quiz("Where is padding?", "padding কোথায়?", ["Inside the box", "Outside the box", "In another file"], ["বাক্সের ভেতরে", "বাক্সের বাইরে", "অন্য ফাইলে"], 0),
                quiz("Where is margin?", "margin কোথায়?", ["Outside the box", "Inside the text", "In the picture"], ["বাক্সের বাইরে", "লেখার ভেতরে", "ছবির ভেতরে"], 0)
            ]
        ),
        lesson(
            4,
            b("Finding and fixing mistakes", "ভুল খোঁজা ও ঠিক করা"),
            b("Every coder makes mistakes. Finding them calmly is part of the job.", "সব কোডারই ভুল করে। শান্তভাবে ভুল খুঁজে বের করা কাজেরই অংশ।"),
            {
                en: ["Check that every tag you opened is closed.", "Check spelling: 'colour' does not work in CSS, 'color' does.", "Change one thing at a time and look at the result."],
                bn: ["দেখুন, খোলা প্রতিটি ট্যাগ বন্ধ করা হয়েছে কিনা।", "বানান মিলিয়ে নিন: CSS এ 'colour' কাজ করে না, 'color' করে।", "একবারে একটি জিনিস বদলান এবং ফলাফল দেখুন।"]
            },
            b("This code has 2 mistakes. Find and fix them: <h1>My page<h1> <p>Hello</p> and CSS: p { colour: red }", "এই কোডে ২টি ভুল আছে। খুঁজে ঠিক করুন: <h1>My page<h1> <p>Hello</p> এবং CSS: p { colour: red }"),
            [
                quiz("How many things should you change at a time?", "একবারে কয়টি জিনিস বদলাবেন?", ["One", "Ten", "Everything"], ["একটি", "দশটি", "সব কিছু"], 0),
                quiz("Which spelling works in CSS?", "CSS এ কোন বানান কাজ করে?", ["color", "colour", "kolor"], ["color", "colour", "kolor"], 0)
            ]
        ),
        lesson(
            4,
            b("Your own page", "আপনার নিজের পাতা"),
            b("Put HTML and CSS together into one small page about yourself.", "HTML ও CSS মিলিয়ে নিজের সম্পর্কে একটি ছোট পাতা বানান।"),
            {
                en: ["Plan it first: heading, a short text, a list, a link.", "Write the HTML, then add CSS for colours and space.", "Test it and fix one thing at a time."],
                bn: ["আগে পরিকল্পনা করুন: শিরোনাম, ছোট লেখা, একটি তালিকা, একটি লিংক।", "HTML লিখুন, তারপর রং ও ফাঁকের জন্য CSS যোগ করুন।", "চালিয়ে দেখুন, একবারে একটি করে ঠিক করুন।"]
            },
            b("Write the HTML and CSS for a small 'About me' page with a heading, a paragraph, a list of 3 interests and one link. This is your final work.", "শিরোনাম, একটি অনুচ্ছেদ, ৩টি আগ্রহের তালিকা ও একটি লিংকসহ একটি ছোট 'About me' পাতার HTML ও CSS লিখুন। এটিই আপনার শেষ কাজ।"),
            [
                quiz("What do you do before you write code?", "কোড লেখার আগে কী করবেন?", ["Plan the page", "Choose a password", "Nothing"], ["পাতার পরিকল্পনা", "পাসওয়ার্ড ঠিক করা", "কিছুই না"], 0),
                quiz("Which do you write first?", "আগে কোনটি লিখবেন?", ["HTML, then CSS", "CSS only", "Neither"], ["আগে HTML, পরে CSS", "শুধু CSS", "কোনোটিই না"], 0)
            ]
        )
    ],

    fitness: [
        lesson(
            1,
            b("Start where you are", "যেখানে আছেন, সেখান থেকে শুরু"),
            b("A routine you can keep is better than a hard plan you drop. If you have a health condition, ask your doctor before you begin.", "কঠিন পরিকল্পনা ছেড়ে দেওয়ার চেয়ে ধরে রাখা যায় এমন রুটিন ভালো। কোনো শারীরিক সমস্যা থাকলে শুরুর আগে ডাক্তারকে জিজ্ঞেস করুন।"),
            {
                en: ["Begin with what feels easy: a 10 minute walk counts.", "Pick a fixed time of day.", "Write down what you did. Counting keeps you going."],
                bn: ["যা সহজ লাগে তা দিয়ে শুরু করুন: ১০ মিনিট হাঁটাও গণনায় ধরা হয়।", "দিনের একটি নির্দিষ্ট সময় ঠিক করুন।", "কী করলেন লিখে রাখুন। হিসাব রাখলে চালিয়ে যাওয়া সহজ হয়।"]
            },
            b("Write which activity or sport you want to practise, what time of day suits you and how many minutes you can give.", "কোন কাজ বা খেলা অনুশীলন করতে চান, দিনের কোন সময় সুবিধা এবং কত মিনিট দিতে পারবেন, তা লিখুন।"),
            [
                quiz("Which plan is better?", "কোন পরিকল্পনা ভালো?", ["One you can keep", "The hardest one", "One with no fixed time"], ["যা ধরে রাখা যায়", "সবচেয়ে কঠিনটি", "যার কোনো নির্দিষ্ট সময় নেই"], 0),
                quiz("Why write down what you did?", "কী করলেন তা লিখে রাখবেন কেন?", ["It helps you keep going", "To show off", "It is not useful"], ["চালিয়ে যেতে সাহায্য করে", "দেখানোর জন্য", "কোনো কাজে লাগে না"], 0)
            ]
        ),
        lesson(
            1,
            b("Warm up and cool down", "ওয়ার্ম আপ ও কুল ডাউন"),
            b("A few minutes before and after practice help protect your body.", "অনুশীলনের আগে ও পরে কয়েক মিনিট শরীরকে সুরক্ষিত রাখতে সাহায্য করে।"),
            {
                en: ["Warm up with 5 minutes of light movement.", "Finish with slow walking and gentle stretching.", "Stop if you feel sharp pain or dizziness, and rest."],
                bn: ["৫ মিনিট হালকা নড়াচড়া দিয়ে ওয়ার্ম আপ করুন।", "ধীরে হাঁটা ও হালকা স্ট্রেচিং দিয়ে শেষ করুন।", "তীব্র ব্যথা বা মাথা ঘোরালে থেমে বিশ্রাম নিন।"]
            },
            b("Write a 5 minute warm up for your activity, step by step.", "আপনার কাজের জন্য ৫ মিনিটের একটি ওয়ার্ম আপ ধাপে ধাপে লিখুন।"),
            [
                quiz("What do you do if you feel sharp pain?", "তীব্র ব্যথা হলে কী করবেন?", ["Stop and rest", "Push harder", "Ignore it"], ["থেমে বিশ্রাম নেবেন", "আরও জোরে করবেন", "উপেক্ষা করবেন"], 0),
                quiz("How do you begin a practice?", "অনুশীলন কীভাবে শুরু করবেন?", ["With light movement", "At full speed", "Without moving"], ["হালকা নড়াচড়া দিয়ে", "পুরো গতিতে", "না নড়ে"], 0)
            ]
        ),
        lesson(
            2,
            b("A weekly plan", "সাপ্তাহিক পরিকল্পনা"),
            b("Planning the week removes the daily question of whether to practise.", "সপ্তাহের পরিকল্পনা থাকলে রোজ 'আজ করব কি করব না' ভাবতে হয় না।"),
            {
                en: ["Choose 3 or 4 practice days, with rest days between.", "Write the day, the time and what you will do.", "Rest days are part of the plan, not a break from it."],
                bn: ["৩-৪টি অনুশীলনের দিন বেছে নিন, মাঝে বিশ্রামের দিন রাখুন।", "দিন, সময় ও কী করবেন তা লিখুন।", "বিশ্রামের দিন পরিকল্পনারই অংশ, ছুটি নয়।"]
            },
            b("Write your plan for next week: which days, what time and what you will do each day.", "আগামী সপ্তাহের পরিকল্পনা লিখুন: কোন কোন দিন, কখন এবং প্রতিদিন কী করবেন।"),
            [
                quiz("What are rest days?", "বিশ্রামের দিন কী?", ["Part of the plan", "A failure", "Not allowed"], ["পরিকল্পনার অংশ", "ব্যর্থতা", "নিষেধ"], 0),
                quiz("How many practice days fit a first plan?", "প্রথম পরিকল্পনায় কয়টি অনুশীলনের দিন মানায়?", ["3 or 4", "7 with no rest", "None"], ["৩ বা ৪টি", "বিশ্রাম ছাড়া ৭টি", "একটিও না"], 0)
            ]
        ),
        lesson(
            2,
            b("Water, food and sleep", "পানি, খাবার ও ঘুম"),
            b("Practice works when the basics are in place.", "মূল বিষয়গুলো ঠিক থাকলে অনুশীলন কাজে দেয়।"),
            {
                en: ["Drink water before and after practice.", "Eat regular meals. Do not practise on a completely empty stomach.", "Sleep is when the body recovers and gets stronger."],
                bn: ["অনুশীলনের আগে ও পরে পানি পান করুন।", "নিয়মিত খাবার খান। একদম খালি পেটে অনুশীলন করবেন না।", "ঘুমের সময়েই শরীর সেরে ওঠে ও শক্তিশালী হয়।"]
            },
            b("Write one small change you can make this week for each of the three: water, food and sleep.", "পানি, খাবার ও ঘুম, এই তিনটির প্রতিটির জন্য এই সপ্তাহে একটি করে ছোট বদল লিখুন।"),
            [
                quiz("When does the body recover most?", "শরীর সবচেয়ে বেশি সেরে ওঠে কখন?", ["During sleep", "During practice", "While watching TV"], ["ঘুমের সময়", "অনুশীলনের সময়", "টিভি দেখার সময়"], 0),
                quiz("When should you drink water?", "পানি কখন পান করবেন?", ["Before and after practice", "Never on practice days", "Only at night"], ["অনুশীলনের আগে ও পরে", "অনুশীলনের দিনে কখনো না", "শুধু রাতে"], 0)
            ]
        ),
        lesson(
            3,
            b("Small targets", "ছোট লক্ষ্য"),
            b("A clear, small target tells you whether you are moving forward.", "পরিষ্কার ছোট লক্ষ্য থাকলে বোঝা যায় আপনি এগোচ্ছেন কিনা।"),
            {
                en: ["Make it countable: '20 minutes, 3 times a week', not 'get fit'.", "Raise it a little at a time, not all at once.", "Compare yourself with last week, not with other people."],
                bn: ["গোনা যায় এমন লক্ষ্য রাখুন: 'সপ্তাহে ৩ দিন ২০ মিনিট', 'ফিট হব' নয়।", "একবারে নয়, অল্প অল্প করে বাড়ান।", "অন্যের সঙ্গে নয়, নিজের গত সপ্তাহের সঙ্গে তুলনা করুন।"]
            },
            b("Write one countable target for the next 2 weeks and how you will record it.", "আগামী ২ সপ্তাহের জন্য গোনা যায় এমন একটি লক্ষ্য এবং কীভাবে হিসাব রাখবেন, তা লিখুন।"),
            [
                quiz("Which target is countable?", "কোন লক্ষ্যটি গোনা যায়?", ["20 minutes, 3 times a week", "Become the best", "Feel different"], ["সপ্তাহে ৩ দিন ২০ মিনিট", "সেরা হয়ে যাওয়া", "অন্যরকম লাগা"], 0),
                quiz("Who do you compare yourself with?", "কার সঙ্গে নিজেকে তুলনা করবেন?", ["Yourself last week", "A professional player", "Everyone"], ["নিজের গত সপ্তাহের সঙ্গে", "পেশাদার খেলোয়াড়ের সঙ্গে", "সবার সঙ্গে"], 0)
            ]
        ),
        lesson(
            3,
            b("When you miss a day", "একদিন বাদ পড়লে"),
            b("Everyone misses days. What matters is the next one.", "সবারই দিন বাদ পড়ে। আসল কথা হলো পরের দিনটি।"),
            {
                en: ["A missed day does not erase what you did before.", "Do not try to make up everything at once.", "Go back to the plan at the next practice day."],
                bn: ["একদিন বাদ পড়লে আগের কাজ মুছে যায় না।", "একবারে সব পুষিয়ে নেওয়ার চেষ্টা করবেন না।", "পরের অনুশীলনের দিন থেকে আবার পরিকল্পনায় ফিরুন।"]
            },
            b("Write what usually makes you miss practice, and one thing you can do to make the next day easier.", "সাধারণত কী কারণে অনুশীলন বাদ পড়ে, এবং পরের দিনটি সহজ করতে কী করতে পারেন, তা লিখুন।"),
            [
                quiz("What does a missed day do to your earlier work?", "একদিন বাদ পড়লে আগের কাজের কী হয়?", ["Nothing, it still counts", "It is erased", "You must start over"], ["কিছুই না, সেটি থেকেই যায়", "মুছে যায়", "নতুন করে শুরু করতে হয়"], 0),
                quiz("What do you do after a missed day?", "একদিন বাদ পড়ার পর কী করবেন?", ["Return to the plan next time", "Do double", "Stop"], ["পরের বার পরিকল্পনায় ফিরবেন", "দ্বিগুণ করবেন", "থেমে যাবেন"], 0)
            ]
        ),
        lesson(
            4,
            b("Practising with others", "অন্যদের সঙ্গে অনুশীলন"),
            b("A partner or a local club can make practice easier to keep.", "একজন সঙ্গী বা পাড়ার ক্লাব থাকলে অনুশীলন ধরে রাখা সহজ হয়।"),
            {
                en: ["Tell one person about your plan.", "Look for a field, a club or a group near you.", "For the skills of a sport you need a coach. This app helps with the routine."],
                bn: ["একজনকে আপনার পরিকল্পনার কথা বলুন।", "কাছাকাছি মাঠ, ক্লাব বা দল খুঁজে দেখুন।", "খেলার কৌশল শিখতে কোচ লাগে। এই অ্যাপ রুটিনে সাহায্য করে।"]
            },
            b("Write who you could practise with or tell about your plan, and one place near you where you can practise.", "কার সঙ্গে অনুশীলন করতে পারেন বা কাকে পরিকল্পনার কথা বলতে পারেন, এবং কাছাকাছি অনুশীলনের একটি জায়গা লিখুন।"),
            [
                quiz("Who teaches the skills of a sport?", "খেলার কৌশল কে শেখায়?", ["A coach", "This app", "No one"], ["একজন কোচ", "এই অ্যাপ", "কেউ না"], 0),
                quiz("What makes practice easier to keep?", "কী থাকলে অনুশীলন ধরে রাখা সহজ হয়?", ["A partner or group", "Keeping it secret", "No plan"], ["সঙ্গী বা দল", "গোপন রাখা", "পরিকল্পনা না থাকা"], 0)
            ]
        ),
        lesson(
            4,
            b("Your four week plan", "আপনার চার সপ্তাহের পরিকল্পনা"),
            b("Bring it together into a plan you can follow after this path ends.", "সব মিলিয়ে এমন পরিকল্পনা বানান যা এই পথ শেষ হওয়ার পরেও মেনে চলা যায়।"),
            {
                en: ["Set practice days, rest days and a small target for each week.", "Include warm up, water and sleep.", "Decide how you will record it."],
                bn: ["প্রতি সপ্তাহের অনুশীলনের দিন, বিশ্রামের দিন ও একটি ছোট লক্ষ্য ঠিক করুন।", "ওয়ার্ম আপ, পানি ও ঘুম রাখুন।", "কীভাবে হিসাব রাখবেন তা ঠিক করুন।"]
            },
            b("Write your plan for the next 4 weeks: days, minutes, a target for each week and how you will record it. This is your final work.", "আগামী ৪ সপ্তাহের পরিকল্পনা লিখুন: দিন, মিনিট, প্রতি সপ্তাহের লক্ষ্য এবং কীভাবে হিসাব রাখবেন। এটিই আপনার শেষ কাজ।"),
            [
                quiz("What does a good plan include?", "ভালো পরিকল্পনায় কী থাকে?", ["Practice days and rest days", "Only hard days", "No targets"], ["অনুশীলন ও বিশ্রামের দিন", "শুধু কঠিন দিন", "কোনো লক্ষ্য নেই"], 0),
                quiz("How should a target grow?", "লক্ষ্য কীভাবে বাড়া উচিত?", ["A little each week", "All at once", "Never"], ["প্রতি সপ্তাহে একটু করে", "একবারে সবটা", "কখনোই না"], 0)
            ]
        )
    ]
};

export const DAYS_PER_TRACK = 8;

export function getTrack(key) {
    return TRACKS.find((t) => t.key === key) || null;
}

export function getLesson(trackKey, dayNo) {
    const list = LESSONS[trackKey];
    if (!list) return null;
    return list[dayNo - 1] || null;
}

/** A lesson as the browser may see it: the right answers are left out. */
export function publicLesson(trackKey, dayNo) {
    const l = getLesson(trackKey, dayNo);
    if (!l) return null;
    return {
        day: dayNo,
        level: l.level,
        title: l.title,
        intro: l.intro,
        points: l.points,
        task: l.task,
        quiz: l.quiz.map((q) => ({ q: q.q, options: q.options }))
    };
}

/** Adds up the answers and returns every path with its score, best first. */
export function scoreDiscovery(answers = {}) {
    const totals = Object.fromEntries(TRACK_KEYS.map((k) => [k, 0]));
    for (const question of DISCOVERY_QUESTIONS) {
        const chosen = question.options.find((o) => o.id === answers[question.id]);
        if (!chosen) continue;
        for (const [track, points] of Object.entries(chosen.scores)) totals[track] += points;
    }
    return TRACK_KEYS.map((key, index) => ({ key, score: totals[key], index })).sort(
        (a, b2) => b2.score - a.score || a.index - b2.index
    );
}
