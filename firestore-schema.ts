// Firestore Schema for Animal Ambassador Handling Log
import { Timestamp } from 'firebase/firestore';

export interface User {
  id: string;
  initials: string;
  fullName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Animal {
  id: string;
  name: string;
  species: string;
  version?: string; // e.g., "1.0"
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface HandlingSession {
  id: string;
  date: Timestamp;
  animalId: string;
  handlerInitials: string;
  program?: string;
  timeOut?: Timestamp;
  timeIn?: Timestamp;
  publicContact?: boolean;
  treats?: string;
  defecation?: boolean;
  comments?: string;
  month: number; // 1-12
  year: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MonthlyStats {
  id: string; // format: "YYYY-MM"
  year: number;
  month: number;
  totalSessions: number;
  sessionsByHandler: Record<string, number>; // initials -> count
  sessionsByAnimal: Record<string, number>; // animalId -> count
  sessionsByProgram: Record<string, number>; // program -> count
  publicContactSessions: number;
  averageSessionDuration?: number; // in minutes
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface YearlyStats {
  id: string; // format: "YYYY"
  year: number;
  totalSessions: number;
  sessionsByHandler: Record<string, number>;
  sessionsByAnimal: Record<string, number>;
  sessionsByProgram: Record<string, number>;
  sessionsByMonth: Record<number, number>; // month -> count
  publicContactSessions: number;
  averageSessionDuration?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface HandlerAnimalCertification {
  id: string; // format: "handlerInitials_animalId"
  handlerInitials: string;
  animalId: string;
  animalName: string;
  lastHandledAt: Timestamp;
  isOverdue: boolean;
  overdueDate: Timestamp; // 6 months after lastHandledAt
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Firestore Collections Structure:
// /users/{userId}
// /animals/{animalId}
// /handling-sessions/{sessionId}
// /handler-certifications/{handlerInitials_animalId}
// /monthly-stats/{YYYY-MM}
// /yearly-stats/{YYYY}

// Security Rules Example:
export const firestoreRules = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection - read/write for authenticated users
    match /users/{userId} {
      allow read, write: if request.auth != null;
    }
    
    // Animals collection - read for all authenticated, write for admins
    match /animals/{animalId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        request.auth.token.admin == true;
    }
    
    // Handling sessions - read/write for authenticated users
    match /handling-sessions/{sessionId} {
      allow read, write: if request.auth != null;
    }
    
    // Stats collections - read for authenticated, write via functions
    match /monthly-stats/{statId} {
      allow read: if request.auth != null;
      allow write: if false; // Only via Cloud Functions
    }
    
    match /yearly-stats/{statId} {
      allow read: if request.auth != null;
      allow write: if false; // Only via Cloud Functions
    }
  }
}
`;

// Sample data structure for seeding:
export const sampleUsers: User[] = [
  {
    id: "user_am",
    initials: "AM",
    fullName: "Allison Menelli",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_as_at",
    initials: "AS/AT",
    fullName: "Ashley Samura",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_cp",
    initials: "CP",
    fullName: "Carol Parrish",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_ch",
    initials: "CH",
    fullName: "Chris Hernandez",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_cd",
    initials: "CD",
    fullName: "Cynthia Darrimon",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_db",
    initials: "DB",
    fullName: "Diane Bennett",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_lab",
    initials: "LAB",
    fullName: "Elizabeth Abram",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_eg",
    initials: "EG",
    fullName: "Elogeanne Grossman",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_eb",
    initials: "EB",
    fullName: "Emily Brownlee",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_eh",
    initials: "EH",
    fullName: "Eunice Hui",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_gp",
    initials: "GP",
    fullName: "Gia Park",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_gh",
    initials: "GH",
    fullName: "Grey Hackett",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_hkk",
    initials: "HKK",
    fullName: "Hannah Kaplan-Kopp",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_he",
    initials: "HE",
    fullName: "Helena Echenique",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_js",
    initials: "JS",
    fullName: "Jan Stevens",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_jn",
    initials: "JN",
    fullName: "Jenna Noe",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_jsa",
    initials: "JSA",
    fullName: "Jessie Sayre",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_jr",
    initials: "JR",
    fullName: "Jill Riter",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_lc",
    initials: "LC",
    fullName: "Leah Coburn",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_lw",
    initials: "LW",
    fullName: "Lindsey Weese",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_mv",
    initials: "MV",
    fullName: "Momo Voris",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_pk",
    initials: "PK",
    fullName: "Pat Krevey",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_pw",
    initials: "PW",
    fullName: "Patrick Wolff",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_ra",
    initials: "RA",
    fullName: "Randy Mosley",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_tdl",
    initials: "TDL",
    fullName: "Tayler DeLisle",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "user_tb",
    initials: "TB",
    fullName: "Tom Bennett",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  }
];

export const sampleAnimals: Animal[] = [
  // Tenrec
  {
    id: "tenrec_kely",
    name: "Kely",
    species: "Tenrec",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Ferret
  {
    id: "ferret_gromit",
    name: "Gromit",
    species: "Ferret",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Millipedes
  {
    id: "millipedes_kiwi",
    name: "Kiwi",
    species: "Millipedes",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "millipedes_strawberry",
    name: "Strawberry",
    species: "Millipedes",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Cockroaches
  {
    id: "cave_cockroaches",
    name: "Cave Cockroaches",
    species: "Cave Cockroaches",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "hissing_cockroaches",
    name: "Hissing Cockroaches",
    species: "Hissing Cockroaches",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Tarantulas
  {
    id: "cgn_tarantula_eldora",
    name: "Eldora",
    species: "CGN Tarantula",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "az_blonde_tarantula_sonora",
    name: "Sonora",
    species: "AZ Blonde Tarantula",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Birds
  {
    id: "yellow_naped_amazon_broc",
    name: "Broc",
    species: "Yellow-Naped Amazon",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "red_tailed_hawk_rufous",
    name: "Rufous",
    species: "Red-Tailed Hawk",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Salamanders
  {
    id: "salamander_fern",
    name: "Fern",
    species: "Salamander",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "salamander_lichen",
    name: "Lichen",
    species: "Salamander",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Chuckwallas
  {
    id: "chuckwalla_gruff",
    name: "Gruff",
    species: "Chuckwalla",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "chuckwalla_kron",
    name: "Kron",
    species: "Chuckwalla",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Uromastyx
  {
    id: "uromastyx_rosemary",
    name: "Rosemary",
    species: "Uromastyx",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Skinks
  {
    id: "skink_azul",
    name: "Azul",
    species: "Skink",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "skink_oxido",
    name: "Oxido",
    species: "Skink",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Turtles and Tortoises
  {
    id: "eastern_box_turtle_turtinski",
    name: "Turtinski",
    species: "Eastern Box Turtle",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "hybrid_box_turtle_terra",
    name: "Terra",
    species: "Hybrid Box Turtle",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "desert_tortoise_pokey",
    name: "Pokey",
    species: "Desert Tortoise",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "desert_tortoise_nemo",
    name: "Nemo",
    species: "Desert Tortoise",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "hermanns_tortoise_vesuvius",
    name: "Vesuvius",
    species: "Hermann's Tortoise",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "hermanns_tortoise_lorica",
    name: "Lorica",
    species: "Hermann's Tortoise",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  // Snakes
  {
    id: "sand_boa_mchanga",
    name: "Mchanga",
    species: "Sand Boa",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "sand_boa_minyoo",
    name: "Minyoo",
    species: "Sand Boa",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "gopher_snake_timmy",
    name: "Timmy",
    species: "Gopher Snake",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "ca_king_snake_arroyo",
    name: "Arroyo",
    species: "CA King Snake",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "ball_python_nuba",
    name: "Nuba",
    species: "Ball Python",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "ball_python_karibu",
    name: "Karibu",
    species: "Ball Python",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  },
  {
    id: "ball_python_abowende",
    name: "Abowende",
    species: "Ball Python",
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  }
];