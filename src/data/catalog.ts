export type Lang = 'bn' | 'en';
export type StandId = 'random' | 'uttara' | 'mirpur10' | 'mohammadpur' | 'shahbag' | 'gulistan' | 'jatrabari';
export type RaceId = 'don_vs_mama' | 'future_park' | 'tesla_vs_plane';
export type GarageCategory = 'board' | 'hood' | 'lights' | 'sticker' | 'parts';
export type CameraMode = 'mid' | 'far' | 'fpv';
export type TimeOfDay = 'auto' | 'morning' | 'afternoon' | 'evening' | 'night';
export type WeatherMode = 'auto' | 'sunny' | 'fog' | 'rain';
export type QualitySetting = 'auto' | 'potato' | 'low' | 'medium' | 'high';

export interface StandInfo {
  id: StandId;
  bn: string;
  en: string;
  descBn: string;
  descEn: string;
  icon: string;
  mapX: number;
  mapY: number;
  mudBias: number;
  hawkerBias: number;
  potholeBias: number;
  hasMetro: boolean;
  hasPlanes?: boolean;
  hasCharukola?: boolean;
  hasStadium?: boolean;
  hasShapla?: boolean;
}

export const STANDS: StandInfo[] = [
  {
    id: 'random',
    bn: 'চালকের মর্জি',
    en: "Driver's whim",
    descBn: 'যেদিকে মন চায়, সেদিকে',
    descEn: 'Wherever the wheel turns',
    icon: '🎲',
    mapX: 0,
    mapY: 0,
    mudBias: 0.25,
    hawkerBias: 0.5,
    potholeBias: 0.3,
    hasMetro: true,
  },
  {
    id: 'uttara',
    bn: 'উত্তরা',
    en: 'Uttara',
    descBn: 'মাথার ওপর দিয়ে প্লেন নামে',
    descEn: 'Planes descend right overhead',
    icon: '✈️',
    mapX: 112,
    mapY: 66,
    mudBias: 0.1,
    hawkerBias: 0.35,
    potholeBias: 0.15,
    hasMetro: true,
    hasPlanes: true,
  },
  {
    id: 'mirpur10',
    bn: 'মিরপুর ১০',
    en: 'Mirpur 10',
    descBn: 'স্টেশন আর স্টেডিয়ামের আলো',
    descEn: 'Metro station & stadium lights',
    icon: '🏟️',
    mapX: 118,
    mapY: 162,
    mudBias: 0.25,
    hawkerBias: 0.6,
    potholeBias: 0.3,
    hasMetro: true,
    hasStadium: true,
  },
  {
    id: 'mohammadpur',
    bn: 'মোহাম্মদপুর',
    en: 'Mohammadpur',
    descBn: "আকাশে ডানাওয়ালা অটো, অন্ধকারে 'কাইটা দিমু?'",
    descEn: "Winged autos & whispers in the dark",
    icon: '🔪',
    mapX: 108,
    mapY: 256,
    mudBias: 0.3,
    hawkerBias: 0.7,
    potholeBias: 0.4,
    hasMetro: false,
  },
  {
    id: 'shahbag',
    bn: 'শাহবাগ',
    en: 'Shahbagh',
    descBn: 'ক্যাম্পাস, জাদুঘর আর ফুলের দোকান',
    descEn: 'Campus, museum & flower stalls',
    icon: '🌼',
    mapX: 162,
    mapY: 294,
    mudBias: 0.12,
    hawkerBias: 0.55,
    potholeBias: 0.18,
    hasMetro: true,
    hasCharukola: true,
  },
  {
    id: 'gulistan',
    bn: 'গুলিস্তান',
    en: 'Gulistan',
    descBn: 'হকারদের ভিড়, সামনে শাপলা চত্বর',
    descEn: 'Crowded hawkers, Shapla Chattar ahead',
    icon: '⛱️',
    mapX: 192,
    mapY: 320,
    mudBias: 0.2,
    hawkerBias: 0.95,
    potholeBias: 0.35,
    hasMetro: false,
    hasShapla: true,
  },
  {
    id: 'jatrabari',
    bn: 'যাত্রাবাড়ী',
    en: 'Jatrabari',
    descBn: 'ভাঙা রাস্তা, গর্তে পানি',
    descEn: 'Broken tarmac & flooded potholes',
    icon: '🌊',
    mapX: 224,
    mapY: 356,
    mudBias: 0.9,
    hawkerBias: 0.5,
    potholeBias: 0.9,
    hasMetro: false,
  },
];

export interface RaceInfo {
  id: RaceId;
  bn: string;
  en: string;
  placeBn: string;
  placeEn: string;
  descBn: string;
  descEn: string;
  isNew?: boolean;
  lengthMeters: number;
  starTimes: [number, number, number]; // [1-star, 2-star, 3-star] seconds
  championName: string;
  championTime: number;
  dailyReward: number;
}

export const RACES: RaceInfo[] = [
  {
    id: 'don_vs_mama',
    bn: 'ডন বনাম মামা',
    en: 'Don vs Mama',
    placeBn: 'নিউ মার্কেট থেকে সায়েন্স ল্যাব',
    placeEn: 'New Market to Science Lab',
    descBn: 'মামার চেকপোস্ট আর রাইভাল অটো কাটিয়ে সায়েন্স ল্যাব মোড়ে পৌঁছান!',
    descEn: 'Outrun Mama checkpoints and rival autos to Science Lab intersection!',
    isNew: true,
    lengthMeters: 950,
    starTimes: [46, 36, 28],
    championName: 'এস এস সি ফেইল',
    championTime: 27.3,
    dailyReward: 20,
  },
  {
    id: 'future_park',
    bn: 'জ্যামে না, ফিউচারে পার্ক',
    en: 'Park in the Future, Not Traffic',
    placeBn: 'দোকানের ভেতর দিয়ে, পেছনে পাবলিক',
    placeEn: 'Through the mall, mob right behind',
    descBn: 'শপিং মলের দোকান ভাঙতে ভাঙতে শাটার নামার আগেই বের হয়ে যান!',
    descEn: 'Smash through shopping mall stalls and escape before the shutter drops!',
    lengthMeters: 850,
    starTimes: [42, 32, 23],
    championName: 'সাদমান ভাই',
    championTime: 21.6,
    dailyReward: 20,
  },
  {
    id: 'tesla_vs_plane',
    bn: 'টেসলা বনাম প্লেন',
    en: 'Tesla vs Plane',
    placeBn: 'হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর',
    placeEn: 'Hazrat Shahjalal International Airport',
    descBn: 'রানওয়ে লাইট থেকে সুপার বুস্ট নিয়ে উড়োজাহাজকে টেকঅফের আগেই হারান!',
    descEn: 'Grab runway light hooks for super-boost and beat the jetliner to takeoff!',
    lengthMeters: 1100,
    starTimes: [40, 31, 22],
    championName: 'ক্যাপ্টেন কুদ্দুস',
    championTime: 20.8,
    dailyReward: 20,
  },
];

export interface GarageItem {
  id: string;
  category: GarageCategory;
  bn: string;
  en: string;
  noteBn: string;
  noteEn: string;
  subNoteBn?: string;
  subNoteEn?: string;
  price: number;
  customText?: boolean;
  stats?: {
    chargePct: number;
    speedPct: number;
    pickupPct: number;
    badge?: string;
  };
}

export const GARAGE_ITEMS: GarageItem[] = [
  // BOARDS
  {
    id: 'superhit',
    category: 'board',
    bn: 'সুপারহিট!',
    en: 'Superhit!',
    noteBn: 'কারখানা থেকে যেমন এসেছে।',
    noteEn: 'As it came from the factory.',
    price: 0,
  },
  {
    id: 'mayer_doa',
    category: 'board',
    bn: 'মায়ের দোয়া',
    en: "Mother's Blessing",
    noteBn: 'ব্রেক না থাকলেও চলে, দোয়া আছে।',
    noteEn: 'No brakes needed when blessings are onboard.',
    price: 500,
  },
  {
    id: 'no_licence',
    category: 'board',
    bn: 'লাইসেন্স নাই, অভিজ্ঞতা আছে',
    en: 'No Licence, Lots of Experience',
    noteBn: 'কাগজ দিয়ে কী হবে, হাত তো পাকা!',
    noteEn: 'Who needs papers when your hands are seasoned?',
    price: 1500,
  },
  {
    id: 'look_burn',
    category: 'board',
    bn: 'দেখবি আর জ্বলবি',
    en: 'Look and Burn',
    noteBn: 'লুচির মতো ফুলবি — পেছনের গাড়ির জন্য।',
    noteEn: 'Puff up like a luchi — for drivers behind you.',
    price: 2000,
  },
  {
    id: 'brake_fail',
    category: 'board',
    bn: 'ব্রেক ফেল হইলে আমি দায়ী না',
    en: 'Not My Fault If the Brakes Fail',
    noteBn: 'আগে থেকেই সতর্ক করে রাখা ভালো।',
    noteEn: 'Fair warning printed right on the bumper.',
    price: 2000,
  },
  {
    id: '100_haat',
    category: 'board',
    bn: '১০০ হাত দূরে থাকুন',
    en: 'Keep 100 Arms Away',
    noteBn: 'কাছে এলে দায়ভার আপনার নিজের।',
    noteEn: 'Approach any closer at your own risk.',
    price: 2500,
  },
  {
    id: 'tesla_goes',
    category: 'board',
    bn: 'রাস্তা আছে যেখানে, টেসলা চলবে সেখানে',
    en: 'Where There Is a Road, the Tesla Goes',
    noteBn: 'ফুটপাত, মল, রানওয়ে — কোনো ভেদাভেদ নাই।',
    noteEn: 'Footpath, mall, runway — nothing is off-limits.',
    price: 8000,
  },
  {
    id: 'custom_transport',
    category: 'board',
    bn: 'আপনার নাম পরিবহন',
    en: 'Your Name Transport',
    noteBn: 'নিজের নামে রাজকীয় পরিবহন বোর্ড!',
    noteEn: 'Put your own name on the back board!',
    price: 8000,
    customText: true,
  },

  // HOODS
  {
    id: 'red_flowers',
    category: 'hood',
    bn: 'লাল ফুল',
    en: 'Red flowers',
    noteBn: 'চিরচেনা ঢাকার রিকশা আর্ট হুড।',
    noteEn: 'Classic Dhaka floral rickshaw-art canopy.',
    price: 0,
  },
  {
    id: 'river_boat',
    category: 'hood',
    bn: 'নদী ও নৌকা',
    en: 'River and boat',
    noteBn: 'পালতোলা নৌকা আর সূর্যাস্তের বাংলা।',
    noteEn: 'Sailboat over golden Bengal waters.',
    price: 6000,
  },
  {
    id: 'peacocks',
    category: 'hood',
    bn: 'ময়ূর',
    en: 'Peacocks',
    noteBn: 'রঙিন ময়ূর পেখম মেলে ছুটবে রাস্তায়।',
    noteEn: 'Regal peacock feathers spreading down the avenue.',
    price: 8000,
  },
  {
    id: 'aeroplane',
    category: 'hood',
    bn: 'উড়োজাহাজ',
    en: 'Aeroplane',
    noteBn: 'মাটিতে চললেও মনটা আকাশে।',
    noteEn: 'Wheels on asphalt, heart in the clouds.',
    price: 10000,
  },
  {
    id: 'tiger',
    category: 'hood',
    bn: 'সুন্দরবনের বাঘ',
    en: 'Sundarbans tiger',
    noteBn: 'রয়্যাল বেঙ্গল লুক, জ্যামও সরে দাঁড়ায়।',
    noteEn: 'Royal Bengal stare that parts the traffic.',
    price: 15000,
  },

  // LIGHTS
  {
    id: 'four_colours',
    category: 'lights',
    bn: 'চার রঙা',
    en: 'Four colours',
    noteBn: 'অটোর নিজের ঝিকিমিকি এলইডি।',
    noteEn: "The auto's own four-colour LED strip.",
    price: 0,
  },
  {
    id: 'wedding',
    category: 'lights',
    bn: 'বিয়েবাড়ি',
    en: 'Wedding',
    noteBn: 'সোনালি-সাদা মরিচবাতি — মনে হবে বরযাত্রী!',
    noteEn: 'Warm gold fairy lights — pure wedding vibes.',
    price: 3000,
  },
  {
    id: 'red_green',
    category: 'lights',
    bn: 'লাল-সবুজ',
    en: 'Red and green',
    noteBn: '১৬ই ডিসেম্বরের আমেজ সারা বছর।',
    noteEn: 'Patriotic red & green glow all year long.',
    price: 3500,
  },
  {
    id: 'rainbow',
    category: 'lights',
    bn: 'রংধনু',
    en: 'Rainbow',
    noteBn: 'সাত রঙে ঝলমলে, রাতের ঢাকার ডিস্কো।',
    noteEn: 'Full spectrum disco on Dhaka midnight asphalt.',
    price: 4000,
  },

  // STICKERS
  {
    id: 'none',
    category: 'sticker',
    bn: 'কিছু না',
    en: 'Nothing',
    noteBn: 'পোস্টার যেমন আছে তেমনই।',
    noteEn: 'The poster as it is.',
    price: 0,
  },
  {
    id: 'press',
    category: 'sticker',
    bn: 'প্রেস',
    en: 'Press',
    noteBn: 'বড় করে লাল প্রেস — দেখলেই রাস্তা ফাঁকা।',
    noteEn: 'Bold red PRESS decal — instant road authority.',
    price: 500,
  },
  {
    id: 'doctor',
    category: 'sticker',
    bn: 'ডাক্তার',
    en: 'Doctor',
    noteBn: 'সবুজ প্লাস চিহ্ন, মামাও সালাম দেয়।',
    noteEn: 'Green medical cross — even Mama salutes.',
    price: 700,
  },
  {
    id: 'applied',
    category: 'sticker',
    bn: 'নম্বর প্লেট আবেদনকৃত',
    en: 'Number plate applied for',
    noteBn: '২০১৯ সাল থেকে আবেদনকৃত, এখনো আসেনি।',
    noteEn: 'Applied since 2019, still waiting at BRTA.',
    price: 900,
  },

  // PARTS
  {
    id: 'batt_4',
    category: 'parts',
    bn: 'চার ব্যাটারি',
    en: 'Four batteries',
    noteBn: 'কোম্পানি বলে ১০০ কিমি। মোড় পর্যন্ত যায়।',
    noteEn: 'The company says 100 km. It makes it to the corner.',
    subNoteBn: '৭০ কেজি সিসা। পুরনো হলে কোথায় যায়, জিজ্ঞেস করবেন না।',
    subNoteEn: "70 kg of lead. Where it goes when they're old, don't ask.",
    price: 0,
    stats: { chargePct: 100, speedPct: 100, pickupPct: 100 },
  },
  {
    id: 'batt_5',
    category: 'parts',
    bn: 'পাঁচ নম্বর ব্যাটারি',
    en: 'Battery number five',
    noteBn: 'পায়ের কাছে দড়ি দিয়ে বাঁধা অতিরিক্ত ১২ ভোল্ট!',
    noteEn: 'A fifth 12V battery tied right next to your feet!',
    subNoteBn: 'চার্জ বেশি, টপ স্পিড বেশি — তবে ওজনে উঠতে একটু সময় নেয়।',
    subNoteEn: 'More charge and top speed — slightly heavier off the line.',
    price: 1500,
    stats: { chargePct: 125, speedPct: 105, pickupPct: 98, badge: '+২৫%' },
  },
  {
    id: 'lithium',
    category: 'parts',
    bn: 'লিথিয়াম',
    en: 'Lithium',
    noteBn: 'LiFePO4 রকেট সেল — আসল বাংলার টেসলা!',
    noteEn: 'LiFePO4 rocket cells — the true Banglar Tesla!',
    subNoteBn: 'হালকা ওজন, দারুণ পিক-আপ, দেড়গুণ ব্যাকআপ।',
    subNoteEn: 'Featherweight, insane pick-up, 1.5x battery capacity.',
    price: 8000,
    stats: { chargePct: 150, speedPct: 115, pickupPct: 112, badge: '+৫০%' },
  },
];

export interface PassengerType {
  id: string;
  bn: string;
  en: string;
  fare: number;
  timeLimit: number;
  crashPenalty: number; // per crash deduction
  zeroCrashOnly?: boolean;
  speedBonusMax?: number;
  heavyLoad?: boolean;
  distanceMin: number;
  distanceMax: number;
  shirtColor: number;
  quoteBn: string;
  quoteEn: string;
}

export const PASSENGER_TYPES: PassengerType[] = [
  {
    id: 'auntie',
    bn: 'খালাম্মা',
    en: 'Auntie',
    fare: 25,
    timeLimit: 42,
    crashPenalty: 5,
    distanceMin: 170,
    distanceMax: 250,
    shirtColor: 0xd83b7a,
    quoteBn: 'বাবা আস্তে চালাও, বাজারের ডিম ভেঙে যাবে!',
    quoteEn: 'Drive carefully dear, my eggs will crack!',
  },
  {
    id: 'office',
    bn: 'অফিস ভাই',
    en: 'Office man',
    fare: 40,
    timeLimit: 24,
    crashPenalty: 0,
    distanceMin: 180,
    distanceMax: 240,
    shirtColor: 0x3b6ea5,
    quoteBn: 'মামা টান দাও! বস মিটিংয়ে ঢুকে গেছে!',
    quoteEn: 'Step on it! My boss just walked into the meeting!',
  },
  {
    id: 'student',
    bn: 'ছাত্র',
    en: 'Student',
    fare: 10,
    timeLimit: 50,
    crashPenalty: 0,
    distanceMin: 130,
    distanceMax: 200,
    shirtColor: 0x2f8f5b,
    quoteBn: 'মামা হাফ ভাড়া নিবা তো? কার্ড আছে!',
    quoteEn: 'Half fare please! I have my student ID!',
  },
  {
    id: 'safety',
    bn: 'নিরাপদ সড়ক কমিটি',
    en: 'Road-safety man',
    fare: 80,
    timeLimit: 40,
    crashPenalty: 80,
    zeroCrashOnly: true,
    distanceMin: 200,
    distanceMax: 270,
    shirtColor: 0xe6e0cf,
    quoteBn: 'একটাও ধাক্কা দিলে কিন্তু এক টাকাও দেবো না!',
    quoteEn: 'One single scratch and you get zero taka!',
  },
  {
    id: 'officer',
    bn: 'বস্তাওয়ালা স্যার',
    en: 'Bribe officer',
    fare: 25,
    speedBonusMax: 55,
    timeLimit: 32,
    crashPenalty: 0,
    heavyLoad: true,
    distanceMin: 190,
    distanceMax: 270,
    shirtColor: 0x5c4b37,
    quoteBn: 'বস্তা ভারী, জলদি পৌঁছে দাও — বকশিশ আছে!',
    quoteEn: 'Heavy sack! Get me there fast for a fat tip!',
  },
  {
    id: 'expat',
    bn: 'প্রবাসী ভাই',
    en: 'Expat',
    fare: 50,
    timeLimit: 52,
    crashPenalty: 0,
    distanceMin: 280,
    distanceMax: 360,
    shirtColor: 0x8b46b5,
    quoteBn: 'লন্ডনে এত জ্যাম নাই ব্রো, চালাও দেখি!',
    quoteEn: 'London has nothing on this traffic, bro!',
  },
];

export interface DailyTaskDef {
  id: string;
  tier: 'easy' | 'medium' | 'hard';
  metric: 'driveSeconds' | 'smashCount' | 'floodSeconds' | 'shakeOffMob' | 'mamaBribes' | 'passengersDropped';
  target: number;
  reward: number;
  bn: string;
  en: string;
  unitBn: string;
  unitEn: string;
}

export const DAILY_TASKS_POOL: DailyTaskDef[] = [
  {
    id: 'drive_90s',
    tier: 'easy',
    metric: 'driveSeconds',
    target: 90,
    reward: 100,
    bn: 'আজ দেড় মিনিট রাস্তায় টিকে থাকুন',
    en: 'Stay on the road for 90 seconds today',
    unitBn: 'সে',
    unitEn: 's',
  },
  {
    id: 'smash_12',
    tier: 'easy',
    metric: 'smashCount',
    target: 12,
    reward: 100,
    bn: '১২টি গাড়ি, বাইক বা দোকানে ধাক্কা দিন',
    en: 'Crash into 12 vehicles or roadside stalls',
    unitBn: '',
    unitEn: '',
  },
  {
    id: 'flood_10s',
    tier: 'medium',
    metric: 'floodSeconds',
    target: 10,
    reward: 200,
    bn: 'জলাবদ্ধ রাস্তায় ১০ সেকেন্ড চালান, গোসল ফ্রি',
    en: 'Drive 10 seconds through flooded road, free bath',
    unitBn: 'সে',
    unitEn: 's',
  },
  {
    id: 'drop_2_pax',
    tier: 'medium',
    metric: 'passengersDropped',
    target: 2,
    reward: 250,
    bn: '২ জন যাত্রীকে গন্তব্যে নামিয়ে ভাড়া তুলুন',
    en: 'Drop off 2 passengers and collect fare',
    unitBn: '',
    unitEn: '',
  },
  {
    id: 'shake_mob',
    tier: 'hard',
    metric: 'shakeOffMob',
    target: 1,
    reward: 500,
    bn: 'পাবলিক বা মামা পেছনে ঝুললে টান দিয়ে ঝেড়ে ফেলুন',
    en: 'When someone hangs on behind, shake them off',
    unitBn: '',
    unitEn: '',
  },
  {
    id: 'mama_bribe_1',
    tier: 'hard',
    metric: 'mamaBribes',
    target: 1,
    reward: 500,
    bn: 'গোলাপি দাগে ঢুকে মামার সাথে মামলা ক্লোজ করুন',
    en: 'Close a case with Mama inside the pink bay',
    unitBn: '',
    unitEn: '',
  },
];

export interface RadioTrack {
  id: string;
  station: 'mine' | 'cassette' | 'folk' | 'band' | 'pop' | 'local' | 'other';
  titleBn: string;
  titleEn: string;
  artistBn: string;
  artistEn: string;
  bpm: number;
  scale: number[];
  pattern: number[];
  bassPattern: number[];
  wave: OscillatorType;
}

export const RADIO_STATIONS: { id: RadioTrack['station']; bn: string; en: string }[] = [
  { id: 'mine', bn: 'আমার গান', en: 'My songs' },
  { id: 'cassette', bn: 'ক্যাসেট', en: 'Cassette' },
  { id: 'folk', bn: 'ফোক', en: 'Folk' },
  { id: 'band', bn: 'ব্যান্ড', en: 'Band' },
  { id: 'pop', bn: 'পপ', en: 'Pop' },
  { id: 'local', bn: 'লোকাল', en: 'Local' },
  { id: 'other', bn: 'অন্যান্য', en: 'Other' },
];

export const RADIO_TRACKS: RadioTrack[] = [
  {
    id: 'aaj_shonibar',
    station: 'cassette',
    titleBn: 'আজ শনিবার',
    titleEn: 'Aaj Shonibar',
    artistBn: 'রূপা · ক্যাসেট টেপ',
    artistEn: 'Rupa · Cassette Tape',
    bpm: 112,
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    pattern: [0, 2, 3, 4, 3, 2, 1, 2, 4, 5, 4, 3, 2, 1, 0, -1],
    bassPattern: [0, 0, 3, 3, 4, 4, 1, 2],
    wave: 'triangle',
  },
  {
    id: 'jame_boshe_cha',
    station: 'cassette',
    titleBn: 'জ্যামে বসে চা',
    titleEn: 'Tea in the Jam',
    artistBn: 'ঢাকা নব্বই',
    artistEn: 'Dhaka 90s',
    bpm: 104,
    scale: [220.0, 246.94, 261.63, 329.63, 349.23, 392.0],
    pattern: [0, 2, 3, 2, 4, 3, 2, 0, 5, 4, 3, 2, 1, 2, 0, -1],
    bassPattern: [0, 2, 3, 0, 4, 3, 1, 0],
    wave: 'sine',
  },
  {
    id: 'banglar_tesla_folk',
    station: 'folk',
    titleBn: 'মন মাঝি তোর অটো',
    titleEn: 'Mon Majhi Auto',
    artistBn: 'বাউল গ্যারেজ',
    artistEn: 'Baul Garage',
    bpm: 122,
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
    pattern: [0, 1, 2, 3, 5, 4, 3, 2, 3, 2, 1, 0, 2, 3, 1, 0],
    bassPattern: [0, 3, 0, 3, 4, 3, 1, 0],
    wave: 'triangle',
  },
  {
    id: 'padma_breeze',
    station: 'folk',
    titleBn: 'ভাটিয়ালি হাইওয়ে',
    titleEn: 'Bhatiali Highway',
    artistBn: 'নদীর পাড়',
    artistEn: 'Riverbank Collective',
    bpm: 108,
    scale: [246.94, 277.18, 329.63, 369.99, 415.3, 493.88],
    pattern: [0, 2, 4, 3, 2, 1, 0, -1, 2, 3, 4, 5, 4, 2, 1, 0],
    bassPattern: [0, 0, 2, 2, 3, 3, 1, 0],
    wave: 'sine',
  },
  {
    id: 'dhaka_rock',
    station: 'band',
    titleBn: 'ব্রেক নাই রাস্তায়',
    titleEn: 'No Brakes Tonight',
    artistBn: 'মেট্রো পিলার ব্যান্ড',
    artistEn: 'Metro Pillar Band',
    bpm: 138,
    scale: [196.0, 233.08, 261.63, 293.66, 349.23, 392.0],
    pattern: [0, 0, 2, 3, 4, 3, 2, 1, 5, 4, 3, 2, 3, 2, 0, 0],
    bassPattern: [0, 0, 2, 2, 3, 3, 4, 3],
    wave: 'sawtooth',
  },
  {
    id: 'science_lab_riff',
    station: 'band',
    titleBn: 'সায়েন্স ল্যাব ওভারড্রাইভ',
    titleEn: 'Science Lab Overdrive',
    artistBn: 'উড়ালসড়ক',
    artistEn: 'Flyover Boys',
    bpm: 142,
    scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
    pattern: [0, 3, 2, 4, 5, 4, 3, 2, 0, 2, 3, 5, 4, 2, 1, 0],
    bassPattern: [0, 0, 3, 2, 4, 4, 2, 0],
    wave: 'sawtooth',
  },
  {
    id: 'gulshan_disco',
    station: 'pop',
    titleBn: 'নিয়ন রিকশা নাইট',
    titleEn: 'Neon Rickshaw Night',
    artistBn: 'ডিজে মামা',
    artistEn: 'DJ Mama',
    bpm: 126,
    scale: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25],
    pattern: [0, 2, 3, 5, 3, 2, 4, 3, 0, 3, 5, 4, 3, 2, 1, 0],
    bassPattern: [0, 3, 2, 4, 0, 3, 4, 2],
    wave: 'square',
  },
  {
    id: 'baper_rasta_anthem',
    station: 'local',
    titleBn: 'রাস্তা আমার বাপের',
    titleEn: 'My Father Owns This Road',
    artistBn: 'বাপের রাস্তা সাউন্ড সিস্টেম',
    artistEn: 'Baper Rasta Sound System',
    bpm: 132,
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    pattern: [0, 2, 4, 5, 4, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0, 2],
    bassPattern: [0, 4, 3, 2, 0, 4, 2, 0],
    wave: 'square',
  },
  {
    id: 'my_tesla_mix',
    station: 'mine',
    titleBn: 'বাংলার টেসলা ড্রাইভ',
    titleEn: 'Banglar Tesla Drive',
    artistBn: 'পছন্দের প্লেলিস্ট',
    artistEn: 'Personal Playlist',
    bpm: 124,
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    pattern: [0, 3, 4, 5, 4, 3, 2, 4, 5, 3, 2, 1, 2, 3, 0, -1],
    bassPattern: [0, 2, 3, 4, 0, 2, 1, 0],
    wave: 'triangle',
  },
  {
    id: 'garage_funk',
    station: 'other',
    titleBn: 'ফাঙ্কড আপ গ্যারেজ',
    titleEn: 'Funked Up Garage',
    artistBn: 'ঢাকা সিন্থ গ্রুভ',
    artistEn: 'Dhaka Synth Groove',
    bpm: 118,
    scale: [196.0, 220.0, 261.63, 293.66, 329.63, 392.0],
    pattern: [0, 2, 3, 0, 4, 3, 2, 1, 5, 3, 2, 4, 3, 2, 0, -1],
    bassPattern: [0, 0, 3, 2, 4, 3, 1, 0],
    wave: 'sawtooth',
  },
];

export interface MostWantedEntry {
  rank: number;
  name: string;
  aliasBn: string;
  aliasEn: string;
  loss: number;
  cases: number;
  escapeBn: string;
  escapeEn: string;
  isUser?: boolean;
}

export const SEED_WEEKLY_WANTED: MostWantedEntry[] = [
  { rank: 1, name: "786 it's me", aliasBn: 'ওরফে রাস্তার মালিক', aliasEn: 'a.k.a. Owner of the Road', loss: 22923200, cases: 2259, escapeBn: '১ ঘণ্টা ৩৬ মিনিট', escapeEn: '1 hr 36 min' },
  { rank: 2, name: 'Antor', aliasBn: 'ওরফে ব্রেকফেল', aliasEn: 'a.k.a. Brakefail', loss: 22605200, cases: 1940, escapeBn: '১ ঘণ্টা ২৪ মিনিট', escapeEn: '1 hr 24 min' },
  { rank: 3, name: 'নিশাত', aliasBn: 'ওরফে অফিস ফাঁকিবাজ', aliasEn: 'a.k.a. Office Skipper', loss: 15744250, cases: 1412, escapeBn: '৫৮ মিনিট', escapeEn: '58 min' },
  { rank: 4, name: 'Nub', aliasBn: 'ওরফে উল্টা লেন', aliasEn: 'a.k.a. Wrong Way', loss: 12806850, cases: 1105, escapeBn: '৪৯ মিনিট', escapeEn: '49 min' },
  { rank: 5, name: 'টোকাই সাগর', aliasBn: 'ওরফে মেইন লাইন', aliasEn: 'a.k.a. Main Line Hook', loss: 12327500, cases: 980, escapeBn: '৪৪ মিনিট', escapeEn: '44 min' },
  { rank: 6, name: 'Raihan Kabir', aliasBn: 'ওরফে চা-পানি স্পেশালিস্ট', aliasEn: 'a.k.a. Tea-Water Pro', loss: 11901000, cases: 874, escapeBn: '৪১ মিনিট', escapeEn: '41 min' },
  { rank: 7, name: 'Atik Fahad', aliasBn: 'ওরফে টেসলা মাস্টার', aliasEn: 'a.k.a. Tesla Master', loss: 11876950, cases: 815, escapeBn: '৩৮ মিনিট', escapeEn: '38 min' },
  { rank: 8, name: 'রাফিজ খান -ডোলা', aliasBn: 'ওরফে গর্তের রাজা', aliasEn: 'a.k.a. Pothole King', loss: 11297250, cases: 770, escapeBn: '৩৪ মিনিট', escapeEn: '34 min' },
  { rank: 9, name: 'SHAFI', aliasBn: 'ওরফে শব্দবোমা', aliasEn: 'a.k.a. Sound Bomb', loss: 9649850, cases: 690, escapeBn: '২৯ মিনিট', escapeEn: '29 min' },
  { rank: 10, name: 'Yusuf Sarkar', aliasBn: 'ওরফে বাংলার ইলন', aliasEn: 'a.k.a. Banglar Elon', loss: 9302900, cases: 642, escapeBn: '২৭ মিনিট', escapeEn: '27 min' },
  { rank: 11, name: 'Elon Musk', aliasBn: 'ওরফে ফোর-ব্যাটারি', aliasEn: 'a.k.a. Four-Battery', loss: 9132950, cases: 590, escapeBn: '২৫ মিনিট', escapeEn: '25 min' },
  { rank: 12, name: 'Nahid', aliasBn: 'ওরফে মিরপুর এক্সপ্রেস', aliasEn: 'a.k.a. Mirpur Express', loss: 8475650, cases: 530, escapeBn: '২২ মিনিট', escapeEn: '22 min' },
];

export const SEED_MONTHLY_WANTED: MostWantedEntry[] = [
  { rank: 1, name: 'রাস্তা সম্রাট রাকিব', aliasBn: 'ওরফে ফ্লাইওভার ডন', aliasEn: 'a.k.a. Flyover Don', loss: 48250400, cases: 4120, escapeBn: '২ ঘণ্টা ৪৫ মিনিট', escapeEn: '2 hr 45 min' },
  { rank: 2, name: "786 it's me", aliasBn: 'ওরফে রাস্তার মালিক', aliasEn: 'a.k.a. Owner of the Road', loss: 24256550, cases: 2259, escapeBn: '১ ঘণ্টা ৩৬ মিনিট', escapeEn: '1 hr 36 min' },
  { rank: 3, name: 'Antor', aliasBn: 'ওরফে ব্রেকফেল', aliasEn: 'a.k.a. Brakefail', loss: 22605200, cases: 1940, escapeBn: '১ ঘণ্টা ২৪ মিনিট', escapeEn: '1 hr 24 min' },
  { rank: 4, name: 'সজীব_গুলিস্তান', aliasBn: 'ওরফে হকার ত্রাস', aliasEn: 'a.k.a. Hawker Menace', loss: 19840100, cases: 1622, escapeBn: '১ ঘণ্টা ১১ মিনিট', escapeEn: '1 hr 11 min' },
  { rank: 5, name: 'নিশাত', aliasBn: 'ওরফে অফিস ফাঁকিবাজ', aliasEn: 'a.k.a. Office Skipper', loss: 15744250, cases: 1412, escapeBn: '৫৮ মিনিট', escapeEn: '58 min' },
];
