import { Lang } from './catalog';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** Formats numbers using Indian/Bangladeshi grouping (e.g. 2,29,23,200) */
export function formatTaka(amount: number, lang: Lang): string {
  const rounded = Math.max(0, Math.round(amount));
  const str = String(rounded);
  let formatted = str;
  if (str.length > 3) {
    const last3 = str.slice(-3);
    const rest = str.slice(0, -3);
    formatted = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
  }
  const out = lang === 'bn' ? toBnDigits(formatted) : formatted;
  return `৳${out}`;
}

export function formatNumber(n: number, lang: Lang): string {
  const s = String(n);
  return lang === 'bn' ? toBnDigits(s) : s;
}

export function formatBanglaDate(lang: Lang): string {
  const now = new Date();
  if (lang === 'en') {
    return now.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  const days = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const months = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
  ];
  return `${days[now.getDay()]}, ${toBnDigits(now.getDate())} ${months[now.getMonth()]} ${toBnDigits(now.getFullYear())} · সংখ্যা ১`;
}

export interface SatireComparison {
  titleBn: string;
  titleEn: string;
  subBn: string;
  subEn: string;
}

export function getSatireComparison(loss: number, lang: Lang): { title: string; sub: string } {
  if (loss < 2000) {
    const mm = Math.max(0.1, (loss / 1500)).toFixed(1);
    return lang === 'bn'
      ? {
          title: `গাজীপুর বিআরটির ${toBnDigits(mm)} মিলিমিটার`,
          sub: '২০ কিলোমিটারে ১৪ বছর, খরচ ২,৮১১ কোটি টাকা, একটি বাসও চলেনি',
        }
      : {
          title: `${mm} millimetres of Gazipur BRT`,
          sub: '14 years for 20 km, ৳2,811 crore spent, not a single bus ran',
        };
  }
  if (loss < 10000) {
    const cups = Math.max(1, Math.round(loss / 15));
    return lang === 'bn'
      ? {
          title: `মোড়ের টং দোকানের ${toBnDigits(cups)} কাপ মালাই চা`,
          sub: 'প্রতি কাপে তিন ঘণ্টা দেশের রাজনীতি আর ক্রিকেট বিশ্লেষণ ফ্রি',
        }
      : {
          title: `${cups} cups of roadside malai tea`,
          sub: 'Each cup includes 3 hours of free politics & cricket analysis',
        };
  }
  if (loss < 35000) {
    const pillows = Math.max(1, Math.round(loss / 5957));
    return lang === 'bn'
      ? {
          title: `রূপপুরের ${toBnDigits(pillows)}টি বিখ্যাত বালিশ (উত্তোলনসহ)`,
          sub: 'প্রতি বালিশের দাম ৫,৯৫৭ টাকা, ওপরে তুলতে আরও ৭৬০ টাকা',
        }
      : {
          title: `${pillows} famous Rooppur pillows (with lifting fee)`,
          sub: '৳5,957 per pillow, plus ৳760 to carry it upstairs',
        };
  }
  const meters = (loss / 4200).toFixed(1);
  return lang === 'bn'
    ? {
        title: `বর্ষায় ৩ দিন টেকা পিচঢালাই রাস্তার ${toBnDigits(meters)} মিটার`,
        sub: 'উদ্বোধনের পরদিনই ওয়াসা আবার খুঁড়ে ফেলবে',
      }
    : {
        title: `${meters} metres of monsoon-melting asphalt road`,
        sub: 'WASA will dig it right back up the morning after inauguration',
      };
}

export const VOICE_MEMES = {
  crash: {
    bn: [
      'লাইসেন্স আছে?',
      'রাস্তা কি তোর বাপের?!',
      'আরে মিয়া দেইখা চালাইতে পারেন না!',
      'নতুন রং করাইসিলাম কালকে!',
      'এই অটো থাম, থাম কইলাম!',
      'ব্রেক কই? ব্রেক কি বাসায় রাইখা আসছেন?',
    ],
    en: [
      'Got a licence?!',
      'Does your father own this road?!',
      'Hey! Open your eyes when driving!',
      'I just got it painted yesterday!',
      'Stop that auto right now!',
      'Did you leave your brakes at home?!',
    ],
  },
  sameCar: {
    bn: ['একই গাড়ি দুইবার মারিস কেন রে ভাই!', 'আর কত ভাঙবি, মাফ কর!'],
    en: ['Why hit the same car twice, bro?!', 'Leave me alone, already broke it!'],
  },
  wrongWay: {
    bn: ['এই বস, ভালো তো?', 'উল্টা পথে আসছেন কেন ভাই?!', 'বাপ-দাদার উল্টা লেন!'],
    en: ['Hey boss, doing alright?', 'Wrong side of the road!!', '1.5x wrong-way chaos!'],
  },
  bump: {
    bn: ['ও মাগো! কোমর গেল!', 'স্পিড ব্রেকার না হিমালয়!'],
    en: ['Oh mother! My spine!', 'Speed breaker or Mount Everest?!'],
  },
  mama: {
    bn: ['সানডে মানডে ক্লোজ! মামলা ক্লোজ!', 'চা-পানি পাইছি, যাও সাবধানে!', 'ভিআইপি ট্রিটমেন্ট — রাস্তা ক্লিয়ার!'],
    en: ['Sunday Monday close! Case dismissed!', 'Tea-water received, carry on!', 'Case closed — mob dispersed!'],
  },
  mamaReject: {
    bn: ['মামা: এত কম ক্ষতিতে চা-পানি হয় না! আরও ভাঙো!', 'মামা: ৫০০ টাকার নিচে মামলা ক্লোজ করি না!'],
    en: ['Mama: Loss too small! Break more stuff first!', 'Mama: Minimum ৳500 national loss required!'],
  },
  charge: {
    bn: ['সরাসরি মেইন লাইন! আশপাশের বাতি গায়েব!', 'ডেসকো জানার আগেই চার্জ ফুল!'],
    en: ['Direct from the mains! Neighbourhood lights out!', 'Full charge before DESCO notices!'],
  },
  bomb: {
    bn: ['বাপ রে! কানের পর্দা ফেটে গেল!', 'শব্দবোমা!! রাস্তা ফাঁকা কর!'],
    en: ['SOUND BOMB!! Clear the avenue!', 'Eardrums shattered across Dhaka!'],
  },
  ramp: {
    bn: ['উইড়া গেল বাংলার টেসলা! +৳৩,০০০!', 'অ্যাভিয়েশন মোড অন!'],
    en: ['BANGLAR TESLA AIRBORNE! +৳3,000!', 'Aviation mode engaged!'],
  },
  pothole: {
    bn: ['আরে ভাই! মাছের টোপ নষ্ট করলি!', 'গর্তে রুই মাছ ধরতেছিলাম!'],
    en: ['Hey! You scared my pothole fish!', 'Free car wash in the Dhaka lake!'],
  },
  nearMiss: {
    bn: [
      'উফ! একটুর জন্য বাঁচল!',
      'ঘেঁষে গেল! আসল ওস্তাদ!',
      'চুল পরিমাণ গ্যাপ — ঢাকার ড্রাইভারদের নরমাল দিন!',
    ],
    en: [
      'Whoa! Saved by a whisker!',
      'Shaved the paint! Pure Dhaka mastery!',
      'Millimetre gap — just another Tuesday in Dhaka!',
    ],
  },
  cow: {
    bn: [
      'মোওও! রাস্তা কি গরুর হাট নাকি?!',
      'গরু ভাই একটু সাইড দেন প্লিজ!',
      'হর্ন দিয়ে লাভ নাই, গরু রয়্যাল মুডে আছে!',
    ],
    en: [
      'Mooo! Is this a highway or a cattle market?!',
      'Excuse me Mr. Cow, one lane please!',
      'Honk all you want — the cow owns right of way!',
    ],
  },
  wedding: {
    bn: [
      'বরযাত্রীতে অটো ঢুকে পড়ল! বর নিজেই ধাওয়া দিচ্ছে!',
      'বিয়েবাড়ির কাচ্চি কই?!',
      'ব্যান্ডপার্টির তালে তালে ড্রিফট!',
    ],
    en: [
      'Auto crashed the baraat! Even the groom is chasing you!',
      'Hold everything — where is the wedding kacchi?!',
      'Drifting right through the wedding band!',
    ],
  },
  wasa: {
    bn: [
      'ওয়াসার খোঁড়াখুঁড়ি ২০১৮ থেকে চলিতেছে!',
      'কোন ভেঙে রেকর্ড! ওয়াসা হতাশ!',
      'নতুন পিচঢালাই? কালকেই ওয়াসা আবার কাটবে!',
    ],
    en: [
      'WASA road-cutting proudly running since 2018!',
      'WASA cones flattened — project delayed another 5 years!',
      'Fresh asphalt? WASA already booked tomorrow’s dig!',
    ],
  },
  checkpoint: {
    bn: [
      'কাগজ নাই, মামা পরে কথা হবে!',
      'হেলমেট? মাথায় তো গামছা আছে!',
      'মোবাইল কোর্ট দেখে অটো টার্বো মোডে!',
    ],
    en: [
      'No papers, Mama — catch me later!',
      'Helmet? I am wearing a certified gamcha!',
      'Mobile court spotted — engaging auto turbo!',
    ],
  },
  checkpointVip: {
    bn: [
      'স্যার সালাম! প্রেস/ডাক্তার স্টিকার দেখে রাস্তা ফাঁকা!',
      'ভিআইপি পাস! মামা স্যালুট দিল!',
      'স্টিকারের জোর! কাগজ ছাড়াই ফুল প্রটোকল!',
    ],
    en: [
      'Salute, sir! Press/Doctor sticker clears the barricade!',
      'VIP pass! Officer waved you straight through!',
      'Sticker power! Full protocol, zero paperwork!',
    ],
  },
  blackout: {
    bn: [
      'হঠাৎ লোডশেডিং! অন্ধকারে ×২ বোনাস!',
      'ডেসকো: সাময়িক বিভ্রাট — লাইট অন করেন!',
      'কারেন্ট গেছে! হেডলাইট ভরসা, ডাবল ক্ষতি!',
    ],
    en: [
      'Sudden load-shedding! ×2 blackout chaos bonus!',
      'DESCO: Temporary outage — switch your headlights on!',
      'Power out across the avenue! Double loss in the dark!',
    ],
  },
  filming: {
    bn: [
      'ভাই একটু হাসেন, ৪কে রিলস বানাচ্ছি!',
      'সাহায্য না করে ভিডিও করছে সবাই!',
      'লাইভ চলতেছে! চ্যানেল সাবস্ক্রাইব করে যান ভাই!',
    ],
    en: [
      'Smile bro, filming your crash in 4K Reels!',
      'Zero help, 100% smartphone coverage!',
      'We are live! Smash that subscribe button!',
    ],
  },
};

export const TICKER_ITEMS = {
  bn: [
    'রাজধানীর সড়কে অটো চলাচল স্বাভাবিক, যানজট ছাড়া সব নিয়ন্ত্রণে',
    'রাস্তায় নামল আরেকটি ব্যাটারিচালিত অটোরিকশা, বাকিটা ইতিহাস',
    'সিন্ডিকেট ধরতে ৫ সদস্যের কমিটি গঠন, কমিটিতে সিন্ডিকেটের ৩ জন',
    'মেইন লাইন থেকে অবৈধ চার্জিংয়ের ফলে মিরপুরে হঠাৎ লোডশেডিং',
    'নতুন ফ্লাইওভারের নিচে জ্যাম কমাতে আরেকটি ফ্লাইওভারের প্রস্তাব',
    'যাত্রাবাড়ীর গর্তে ৩ কেজি ওজনের রুই মাছ ধরলেন এক পথচারী',
    'ব্রেক ছাড়াই ৬০ কিমি গতিতে ছুটে নতুন রেকর্ড গড়ল বাংলার টেসলা',
    'ট্রাফিক সার্জেন্ট মামার ' + '"সানডে মানডে ক্লোজ"' + ' অফারে ব্যাপক সাড়া',
    'উত্তেজিত জনতা সাহায্য না করে ৪কে ভিডিও ধারণে ব্যস্ত',
    'মহাসড়কে বসে জাবর কাটছে একদল গরু, হর্ন দিলেও নড়ছে না বলে ট্রাফিক বিভাগের হতাশা',
    'বরযাত্রীর ব্যান্ডপার্টি ও ড্যান্সে মূল সড়ক ২ ঘণ্টা অচল, জ্যামে বসেই কাচ্চি দাবি যাত্রীদের',
    '২০১৮ সালে শুরু হওয়া ওয়াসার রাস্তা খোঁড়াখুঁড়ির ৮ম বর্ষপূর্তি পালিত, শেষ কবে কেউ জানে না',
    'রাজধানীতে হঠাৎ লোডশেডিং: এটি সাময়িক অন্ধকার প্রদর্শনী বলে জানাল কর্তৃপক্ষ',
  ],
  en: [
    'Dhaka auto traffic remains normal — everything under control except the jam',
    'Another battery auto-rickshaw hits the street; the rest is history',
    '5-member committee formed to catch syndicate; 3 members are from the syndicate',
    'Illegal mains-pole charging causes sudden blackout across Mirpur',
    'Pedestrian catches 3 kg Rohu fish inside Jatrabari road pothole',
    'Banglar Tesla sets new speed record at 60 km/h with zero brakes',
    'Traffic Mama "Sunday Monday Close" tea-water offer draws huge turnout',
    'Bystanders too busy recording 4K Reels to offer assistance',
    'Herd of cows claims center lane of main avenue; refuses to budge despite 110 dB horns',
    'Wedding baraat dance blocks avenue for two hours; stuck commuters demand free kacchi',
    'WASA celebrates 8th anniversary of 2018 road-cutting project; finish date remains "God knows"',
    'Sudden Dhaka load-shedding plunges avenue into darkness; DESCO calls it "ambient lighting"',
  ],
};

export const NEWSPAPER_QUOTES = {
  bn: [
    { quote: 'আম-কমলা কই গেল, কেউ জানে না।', author: 'ফল বিক্রেতা' },
    { quote: 'আমি ভাবছিলাম সিনেমা শুটিং চলছে, তাই ভিডিও করছিলাম।', author: 'প্রত্যক্ষদর্শী পথচারী' },
    { quote: 'ব্রেক ছিল না, তবে হর্নটা বেশ সুন্দর বাজছিল।', author: 'আহত সিএনজি চালক' },
    { quote: 'এত জোরে টেসলা আসতে দেখলে ইলন মাস্কও ভড়কে যেতেন।', author: 'স্থানীয় চা দোকানি' },
  ],
  en: [
    { quote: 'Where did all my mangoes and oranges go? Nobody knows.', author: 'Fruit vendor' },
    { quote: 'I thought it was a movie shoot, so I kept filming in 4K.', author: 'Bystander' },
    { quote: 'Zero brakes, sure, but the horn melody was top notch.', author: 'CNG driver' },
    { quote: 'Even Elon Musk would panic seeing a Tesla move like that.', author: 'Tea stall owner' },
  ],
};

export const UI_STRINGS = {
  bn: {
    title: 'বাপের রাস্তা',
    subtitle: 'BAPER RASTA · BaperRasta.com',
    tagline: 'রাস্তা কি আপনার বাপের?',
    subline: 'আপনার সন্তানকে টেসলা দিন: নো লাইসেন্স, নো ব্রেক।',
    login: 'লগইন',
    noPapers: 'কাগজ নাই',
    mostWanted: 'মোস্ট ওয়ান্টেড',
    howToPlay: 'কীভাবে খেলবেন',
    bestLoss: 'সেরা ক্ষতি',
    hitTheRoad: 'রাস্তায় নামেন',
    stand: 'স্ট্যান্ড',
    race: 'রেস',
    todaysShow: 'আজকের শো',
    garage: 'গ্যারেজ',
    todaysTasks: 'আজকের কাজ',
    subscribePrompt: 'নতুন গেম এলে খবর চান? সাবস্ক্রাইব করুন',
    guide: 'গাইড',
    disclaimer: 'ডিসক্লেইমার',
    credits: 'ক্রেডিট',
    feedback: 'মতামত',
    switchLang: 'English',
    rule1Title: 'ধাক্কা দেন',
    rule1Desc: 'গাড়ি, বাইক, দোকান: যত ভাঙবেন, তত জাতীয় ক্ষতি',
    rule2Title: 'বাস-ট্রাক ছুঁলেই শেষ',
    rule2Desc: 'নিচে লাল আলো মানে দূরে থাকেন',
    rule3Title: 'পাবলিক দৌড়াবে',
    rule3Desc: 'ধরতে পারলে ধোলাই, তার আগেই পালান',
    rule4Title: 'চার্জ শেষ?',
    rule4Desc: 'হলুদ দাগে থামেন, লাইন সরাসরি মেইন থেকে',
    rule5Title: 'সানডে মানডে ক্লোজ',
    rule5Desc: 'গোলাপি দাগে মামাকে চা-পানি, মামলা ক্লোজ',
    rolloverNote: 'কিছু কিবোর্ড ↑ + ← + Space একসাথে ধরতে পারে না। তখন Space-এর বদলে ডান Shift চাপেন, অথবা ↑ ছেড়ে শুধু Space ধরেন: টান দিলে অটো এমনিই চলে।',
    nationalLoss: 'জাতীয় ক্ষতি',
    pocket: 'পকেট',
    breaking: 'ব্রেকিং',
    latest: 'সর্বশেষ',
    quietZone: 'নীরব এলাকা',
    mobBehind: 'পাবলিক পিছে!',
    mobHold: 'জন ঝুলে আছে!',
    mobBoost: 'টান দেন!',
    mamaGuidePrefix: 'গোলাপি দাগে আস্তে ঢোকেন:',
    mamaGuideSuffix: 'চা-পানি, তাড়া শেষ',
    chargeAhead: 'চার্জ',
    mamaAhead: 'চা-পানি',
    dropAhead: 'যাত্রী নামান',
    metersAhead: 'মি সামনে',
    metersLeft: 'মি বামে',
    metersRight: 'মি ডানে',
    metersBehind: 'মি পেছনে',
    chargingNow: '⚡ চার্জ হচ্ছে... (মেইন লাইন)',
    pauseTitle: 'চা-বিরতি',
    pauseSub: 'জ্যাম তো আর পালাচ্ছে না।',
    resume: 'চালিয়ে যান',
    home: 'হোম',
    sound: 'শব্দ',
    soundOn: 'চালু',
    soundOff: 'বন্ধ',
    radio: 'রেডিও',
    chooseSong: 'গান বাছুন',
    camMid: 'মাঝে',
    camFar: 'দূরে',
    camFpv: 'চালকের চোখে',
    settingsTitle: 'সেটিংস',
    timeOfDay: 'সময়',
    weather: 'আবহাওয়া',
    language: 'ভাষা',
    auto: 'মর্জি',
    morning: 'সকাল',
    afternoon: 'বিকেল',
    evening: 'সন্ধ্যা',
    night: 'রাত',
    sunny: 'রোদ',
    fog: 'কুয়াশা',
    rain: 'বৃষ্টি',
    graphics: 'গ্রাফিক্স কোয়ালিটি',
    qAuto: 'অটো',
    qPotato: 'আলু পিসি',
    qLow: 'লো',
    qMedium: 'মিডিয়াম',
    qHigh: 'হাই',
    showFps: 'FPS দেখান',
    on: 'চালু',
    off: 'বন্ধ',
    whereToStart: 'কোথা থেকে শুরু?',
    dhaka: 'ঢাকা',
    chattogram: 'চট্টগ্রাম',
    comingSoon: 'শীঘ্রই আসছে',
    racesSub: 'টিকিট লাগবে না, সিট বেল্টও না',
    weeklyBoard: 'সপ্তাহের বোর্ড',
    nowShowing: 'চলিতেছে!',
    newBadge: 'নতুন!',
    firstWinReward: 'আজকের প্রথম জয়ে ৳২০',
    enterRace: 'রেসে নামেন ▶',
    garageTitle: 'গ্যারেজ',
    tabBoard: 'বোর্ড',
    tabHood: 'হুড',
    tabLights: 'আলো',
    tabSticker: 'স্টিকার',
    tabParts: 'পার্টস',
    onTheAuto: 'অটোতে লাগানো ✓',
    equipNow: 'অটোতে লাগান',
    buyFor: 'কিনুন',
    notEnoughPocket: 'পকেটে টাকা কম! যাত্রী নামিয়ে আয় করুন',
    dragToTurn: '↔ ঘুরিয়ে দেখুন',
    justMusic: 'শুধু গান',
    showGarage: 'গ্যারেজ দেখুন',
    customNamePlaceholder: 'আপনার নাম লিখুন...',
    tasksSub: 'দিনে ৩টি কাজ। শেষ করলেই টাকা সরাসরি আপনার পকেটে।',
    easy: 'সহজ',
    medium: 'মাঝারি',
    hard: 'কঠিন',
    done: 'সম্পন্ন ✓',
    paperName: 'দৈনিক যানজট',
    paperMotto: 'জ্যামে আটকে থাকা মানুষের কণ্ঠস্বর',
    paperPrice: 'মূল্য: ১০ টাকা',
    aqiLabel: 'বায়ুমান',
    aqiVal: 'অস্বাস্থ্যকর',
    gasLabel: 'সিলিন্ডার',
    gasVal: 'দাম জানি না',
    topStory: 'শীর্ষ সংবাদ',
    headlineMob: 'উত্তেজিত জনতার হাতে অটো ধোলাই, ভিডিও ভাইরাল',
    headlineBus: 'দানব বাসের নিচে বাংলার টেসলা, চালক গামছা নিয়ে পলাতক',
    headlineRaceWin: 'অবিশ্বাস্য গতিতে রেস জিতল বাংলার টেসলা, স্তম্ভিত ঢাকা!',
    headlineRaceFail: 'শাটার বন্ধ! শপিং মলের ভেতরেই আটকা পড়ল বেপরোয়া অটো',
    photoCaption: 'ঘটনাস্থলের ছবি তুলেছেন একজন পথচারী, যিনি সাহায্য না করে ভিডিও করছিলেন',
    withThisMoney: 'এই টাকায় হতো',
    playAgain: 'আবার চালান',
    share: 'শেয়ার',
    newRecord: 'নতুন রেকর্ড!',
    wantedTitle: 'মোস্ট ওয়ান্টেড',
    wantedSub: 'সবচেয়ে বেশি জাতীয় ক্ষতি করা চালক। ধরিয়ে দিলে পুরস্কার: এক কাপ চা।',
    thisWeek: 'এই সপ্তাহ',
    thisMonth: 'এই মাস',
    hallOfFame: 'দাগী তালিকা',
    huliaTitle: 'হুলিয়া',
    downloadImg: 'ছবি নামান',
    close: 'বন্ধ করুন',
    loginTitle: 'চালকের কাগজপত্র',
    loginDesc: 'নিজের নাম দিন — আপনার অটো পাবে আসল দেশি মেট্রো নম্বর প্লেট, আর নাম উঠবে মোস্ট ওয়ান্টেড তালিকায়!',
    saveDriver: 'লাইসেন্স বানান',
    subTitle: 'দৈনিক যানজট নিউজলেটার',
    subDesc: 'নতুন শহর (চট্টগ্রাম!), নতুন রেস আর নতুন গেমের খবর সবার আগে পান।',
    subBtn: 'সাবস্ক্রাইব করুন',
    controlsTitle: 'কীভাবে চালাবেন',
    go: 'চালান',
    left: 'বামে',
    brake: 'ব্রেক',
    right: 'ডানে',
    steer: 'ঘোরান',
    boostHelp: 'টান দেন: জোরে, চার্জ বেশি যায়',
    horn: 'হর্ন',
    bomb: 'শব্দবোমা',
    camera: 'ক্যামেরা',
    rearView: 'পেছনে দেখুন',
    pause: 'থামান',
    mouseDrag: 'চেপে টানুন: চারপাশ দেখুন',
    pressQAgain: 'লুকাতে/দেখতে ? চাপুন',
    wrongWayBadge: 'উল্টা পথ ×১.৫',
    combo: 'কম্বো',
    passengerBoarded: 'যাত্রী উঠেছে!',
    passengerDropped: 'যাত্রী নেমেছে!',
    passengerAngry: 'ধাক্কা খেল! যাত্রী রাগ করে নেমে গেল!',
    raceFinish: 'ফিনিশ লাইন!',
  },
  en: {
    title: 'বাপের রাস্তা',
    subtitle: 'BAPER RASTA · BaperRasta.com',
    tagline: 'Think you own the road?',
    subline: 'Give your kid a Tesla: no licence, no brakes.',
    login: 'Log in',
    noPapers: 'NO PAPERS',
    mostWanted: 'Most Wanted',
    howToPlay: 'How to play',
    bestLoss: 'Best loss',
    hitTheRoad: 'Hit the road',
    stand: 'Stand',
    race: 'Race',
    todaysShow: "Today's show",
    garage: 'Garage',
    todaysTasks: "Today's tasks",
    subscribePrompt: 'Want to hear about the next game? Subscribe',
    guide: 'Guide',
    disclaimer: 'Disclaimer',
    credits: 'Credits',
    feedback: 'Feedback',
    switchLang: 'বাংলা',
    rule1Title: 'Crash into things',
    rule1Desc: 'Cars, bikes, stalls: the more you break, the bigger the National Loss',
    rule2Title: 'Buses & trucks end it',
    rule2Desc: 'Red glow underneath means stay far away',
    rule3Title: 'The public will chase you',
    rule3Desc: 'If they catch you, they beat the auto. Run first!',
    rule4Title: 'Out of charge?',
    rule4Desc: 'Stop on the yellow mark: power straight from the mains',
    rule5Title: 'Sunday Monday Close',
    rule5Desc: 'Buy Mama tea-water on the pink bay to close the case',
    rolloverNote: "Some keyboards can't hold ↑ + ← + Space together. Use Right Shift instead of Space, or release ↑ — boosting drives the auto by itself.",
    nationalLoss: 'National Loss',
    pocket: 'Pocket',
    breaking: 'BREAKING',
    latest: 'LATEST',
    quietZone: 'Quiet Zone',
    mobBehind: 'MOB CHASING!',
    mobHold: 'holding on!',
    mobBoost: 'Boost away!',
    mamaGuidePrefix: 'Roll slowly into the pink bay:',
    mamaGuideSuffix: 'tea-water clears mob',
    chargeAhead: 'Charge',
    mamaAhead: 'Tea-water',
    dropAhead: 'Drop-off',
    metersAhead: 'm ahead',
    metersLeft: 'm left',
    metersRight: 'm right',
    metersBehind: 'm behind',
    chargingNow: '⚡ CHARGING... (MAINS HOOK)',
    pauseTitle: 'Tea Break',
    pauseSub: "The traffic jam isn't going anywhere.",
    resume: 'Keep driving',
    home: 'Home',
    sound: 'Sound',
    soundOn: 'On',
    soundOff: 'Off',
    radio: 'Radio',
    chooseSong: 'Pick song',
    camMid: 'Mid',
    camFar: 'Far',
    camFpv: "Driver's eye",
    settingsTitle: 'Settings',
    timeOfDay: 'Time of day',
    weather: 'Weather',
    language: 'Language',
    auto: 'Random',
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
    night: 'Night',
    sunny: 'Sunny',
    fog: 'Fog',
    rain: 'Rain',
    graphics: 'Graphics Quality',
    qAuto: 'Auto',
    qPotato: 'Potato',
    qLow: 'Low',
    qMedium: 'Medium',
    qHigh: 'High',
    showFps: 'Show FPS',
    on: 'On',
    off: 'Off',
    whereToStart: 'Where to start?',
    dhaka: 'Dhaka',
    chattogram: 'Chattogram',
    comingSoon: 'Coming soon',
    racesSub: 'No ticket needed, no seatbelts either',
    weeklyBoard: 'Weekly board',
    nowShowing: 'NOW SHOWING!',
    newBadge: 'NEW!',
    firstWinReward: '৳20 first win today',
    enterRace: 'Start race ▶',
    garageTitle: 'Garage',
    tabBoard: 'Board',
    tabHood: 'Hood',
    tabLights: 'Lights',
    tabSticker: 'Sticker',
    tabParts: 'Parts',
    onTheAuto: 'On the auto ✓',
    equipNow: 'Equip on auto',
    buyFor: 'Buy for',
    notEnoughPocket: 'Low Pocket balance! Drop passengers to earn',
    dragToTurn: '↔ Drag to turn',
    justMusic: 'Just music',
    showGarage: 'Open Garage',
    customNamePlaceholder: 'Enter your name...',
    tasksSub: 'Three tasks a day. Finish one and the money goes straight to your pocket.',
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
    done: 'Done ✓',
    paperName: 'Daily Traffic Jam',
    paperMotto: 'Voice of People Stuck in Gridlock',
    paperPrice: 'Price: ৳10',
    aqiLabel: 'AIR QUALITY',
    aqiVal: 'UNHEALTHY',
    gasLabel: 'CYLINDER',
    gasVal: 'NO IDEA',
    topStory: 'TOP STORY',
    headlineMob: 'Angry Crowd Beats Reckless Auto-Rickshaw, Video Goes Viral',
    headlineBus: 'Banglar Tesla Flattened by Giant Bus; Driver Flees With Gamcha',
    headlineRaceWin: 'Unbelievable Speed! Banglar Tesla Wins Street Race in Dhaka',
    headlineRaceFail: 'Shutter Dropped! Reckless Auto Trapped Inside Shopping Mall',
    photoCaption: 'Photo captured by a passerby who filmed in 4K instead of helping',
    withThisMoney: 'THIS COULD HAVE BOUGHT',
    playAgain: 'Drive again',
    share: 'Share',
    newRecord: 'New record!',
    wantedTitle: 'Most Wanted',
    wantedSub: 'Drivers causing the highest National Loss. Reward: one cup of tea.',
    thisWeek: 'This week',
    thisMonth: 'This month',
    hallOfFame: 'Hall of Fame',
    huliaTitle: 'ARREST WARRANT',
    downloadImg: 'Download',
    close: 'Close',
    loginTitle: "Driver's Papers",
    loginDesc: 'Set your driver name to receive an official Deshi Metro plate and appear on Most Wanted!',
    saveDriver: 'Issue licence',
    subTitle: 'Daily Traffic Jam Dispatch',
    subDesc: 'Get notified when Chattogram, new races, and new games drop.',
    subBtn: 'Subscribe',
    controlsTitle: 'How to drive',
    go: 'Go',
    left: 'Left',
    brake: 'Brake',
    right: 'Right',
    steer: 'Steer',
    boostHelp: 'Boost: faster, drains charge',
    horn: 'Horn',
    bomb: 'Sound bomb',
    camera: 'Camera',
    rearView: 'Look behind',
    pause: 'Pause',
    mouseDrag: 'drag to look around',
    pressQAgain: 'Press ? to hide/show',
    wrongWayBadge: 'WRONG WAY ×1.5',
    combo: 'COMBO',
    passengerBoarded: 'Passenger boarded!',
    passengerDropped: 'Passenger dropped off!',
    passengerAngry: 'Too bumpy! Passenger jumped out!',
    raceFinish: 'FINISH LINE!',
  },
} as const;

export type UiKey = keyof typeof UI_STRINGS.bn;
