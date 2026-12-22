// Curated puzzles for Vector Math and Drift Hunt modes.
// Daily index advances deterministically each UTC day.

export const MATH_PUZZLES = [
  {
    a: "King",
    b: "Man",
    c: "Woman",
    answers: ["queen", "monarch", "empress"],
    display: "Queen",
    difficulty: "Warmup",
    hint: "A female monarch holding the throne.",
  },
  {
    a: "Tokyo",
    b: "Japan",
    c: "France",
    answers: ["paris"],
    display: "Paris",
    difficulty: "Warmup",
    hint: "The capital city known as the City of Light.",
  },
  {
    a: "Puppy",
    b: "Dog",
    c: "Cat",
    answers: ["kitten", "kitty"],
    display: "Kitten",
    difficulty: "Warmup",
    hint: "A young domestic feline.",
  },
  {
    a: "Doctor",
    b: "Hospital",
    c: "School",
    answers: ["teacher", "professor", "educator"],
    display: "Teacher",
    difficulty: "Warmup",
    hint: "The guide leading a classroom.",
  },
  {
    a: "Brush",
    b: "Painter",
    c: "Writer",
    answers: ["pen", "pencil", "typewriter", "keyboard"],
    display: "Pen",
    difficulty: "Warmup",
    hint: "The classic handheld tool for putting words down.",
  },
  {
    a: "Ice",
    b: "Solid",
    c: "Gas",
    answers: ["steam", "vapor", "vapour", "water vapor"],
    display: "Steam",
    difficulty: "Tricky",
    hint: "Water rising above a boiling kettle.",
  },
  {
    a: "Whisper",
    b: "Quiet",
    c: "Loud",
    answers: ["shout", "scream", "yell", "roar"],
    display: "Shout",
    difficulty: "Tricky",
    hint: "To call out at full volume.",
  },
  {
    a: "Telescope",
    b: "Stars",
    c: "Cells",
    answers: ["microscope"],
    display: "Microscope",
    difficulty: "Warmup",
    hint: "Lab lens built to zoom into tiny worlds.",
  },
  {
    a: "Acorn",
    b: "Oak",
    c: "Apple",
    answers: ["seed", "pip", "apple seed"],
    display: "Seed",
    difficulty: "Tricky",
    hint: "What you plant to grow a brand-new fruit tree.",
  },
  {
    a: "Conductor",
    b: "Orchestra",
    c: "Ship",
    answers: ["captain", "skipper", "navigator"],
    display: "Captain",
    difficulty: "Tricky",
    hint: "The person in command on the bridge.",
  },
  {
    a: "Desert",
    b: "Sand",
    c: "Snow",
    answers: ["tundra", "arctic", "glacier", "antarctica", "polar"],
    display: "Tundra",
    difficulty: "Mind-Bender",
    hint: "A vast, barren frozen landscape.",
  },
  {
    a: "Nostalgia",
    b: "Past",
    c: "Future",
    answers: ["anticipation", "hope", "expectation", "dread", "optimism"],
    display: "Anticipation",
    difficulty: "Mind-Bender",
    hint: "The emotional pull of something yet to come.",
  },
  {
    a: "Currency",
    b: "Bank",
    c: "Library",
    answers: ["book", "books", "knowledge", "information"],
    display: "Book",
    difficulty: "Tricky",
    hint: "The core asset lent out and returned on shelves.",
  },
  {
    a: "Cavalry",
    b: "Horse",
    c: "Airplane",
    answers: ["air force", "squadron", "aviation", "pilots", "fighter jet"],
    display: "Air Force",
    difficulty: "Mind-Bender",
    hint: "The military branch commanding the skies.",
  },
  {
    a: "Metronome",
    b: "Music",
    c: "Cooking",
    answers: ["timer", "kitchen timer", "stopwatch", "clock"],
    display: "Timer",
    difficulty: "Tricky",
    hint: "Keeps pace on the counter so nothing burns.",
  },
  {
    a: "Shadow",
    b: "Sun",
    c: "Sound",
    answers: ["echo", "reverberation", "silence"],
    display: "Echo",
    difficulty: "Mind-Bender",
    hint: "A delayed acoustic reflection.",
  },
  {
    a: "Glove",
    b: "Hand",
    c: "Foot",
    answers: ["sock", "shoe", "boot"],
    display: "Sock",
    difficulty: "Warmup",
    hint: "Soft fitted layer worn inside shoes.",
  },
  {
    a: "Archipelago",
    b: "Island",
    c: "Star",
    answers: ["constellation", "galaxy", "cluster", "star cluster"],
    display: "Constellation",
    difficulty: "Mind-Bender",
    hint: "A named group or pattern in the night sky.",
  },
];

export const HUNT_PUZZLES = [
  {
    word: "lighthouse",
    category: "Architecture",
    hints: [
      "Found where land meets dangerous water.",
      "Its main job relies on a rotating beam after dark.",
    ],
  },
  {
    word: "compass",
    category: "Object",
    hints: [
      "Small enough for a pocket, trusted by explorers.",
      "Always drawn toward the magnetic north.",
    ],
  },
  {
    word: "volcano",
    category: "Nature",
    hints: [
      "Quiet for centuries, then suddenly reshapes the sky.",
      "Channels molten rock from deep beneath the crust.",
    ],
  },
  {
    word: "orchestra",
    category: "Music",
    hints: [
      "Dozens of voices working without singing a single word.",
      "Guided by a baton across strings, brass, and percussion.",
    ],
  },
  {
    word: "submarine",
    category: "Vehicle",
    hints: [
      "Travels far where sunlight never reaches.",
      "Relying on sonar instead of windshields.",
    ],
  },
  {
    word: "library",
    category: "Place",
    hints: [
      "A quiet building built for borrowing, not buying.",
      "Catalogs thousands of stories and ideas on shelves.",
    ],
  },
  {
    word: "origami",
    category: "Art",
    hints: [
      "No glue, no scissors — only patience and creases.",
      "Traditional Japanese art transforming a flat square into form.",
    ],
  },
  {
    word: "eclipse",
    category: "Space",
    hints: [
      "A rare alignment turning midday briefly into twilight.",
      "One celestial shadow crossing across another.",
    ],
  },
  {
    word: "espresso",
    category: "Food & Drink",
    hints: [
      "Tiny cup, strong punch, topped with golden crema.",
      "Brewed by forcing hot water under high pressure.",
    ],
  },
  {
    word: "hourglass",
    category: "Object",
    hints: [
      "Measures moments using gravity instead of gears.",
      "Flip it over to reset the count with falling grains.",
    ],
  },
  {
    word: "glacier",
    category: "Nature",
    hints: [
      "Moves slower than a snail yet carves entire valleys.",
      "Ancient compressed snow marching toward the sea.",
    ],
  },
  {
    word: "labyrinth",
    category: "Concept",
    hints: [
      "Designed to make the straightest path impossible.",
      "Walls, turns, and dead ends guarding a center.",
    ],
  },
  {
    word: "telescope",
    category: "Science",
    hints: [
      "Collects faint photons from millions of years ago.",
      "Points upward from domes or backyards into the night.",
    ],
  },
  {
    word: "campfire",
    category: "Outdoors",
    hints: [
      "Crackling warmth that pulls everyone into a circle.",
      "Sparks drifting upward beneath a forest canopy.",
    ],
  },
];

export const SANDBOX_PRESETS = [
  {
    a: "King",
    b: "Man",
    c: "Woman",
    candidates: "Queen, Princess, Empress, Monarch, Prince, Knight",
  },
  {
    a: "Tokyo",
    b: "Japan",
    c: "France",
    candidates: "Paris, Lyon, London, Berlin, croissant, Eiffel",
  },
  {
    a: "Snow",
    b: "Winter",
    c: "Summer",
    candidates: "Sun, Beach, Heat, Rain, Ice, Sweat",
  },
];

/** Deterministic UTC day index for daily challenges. */
export function getUtcDayNumber() {
  const epochMs = Date.UTC(2026, 11, 1); // Dec 1, 2026
  return Math.max(0, Math.floor((Date.now() - epochMs) / 86_400_000));
}

export function getDailyMathIndex() {
  return getUtcDayNumber() % MATH_PUZZLES.length;
}

export function getDailyHuntIndex() {
  return (getUtcDayNumber() * 3) % HUNT_PUZZLES.length;
}
