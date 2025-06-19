import { config } from 'dotenv';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import type { HandlerAnimalCertification } from '../firestore-schema';
import { 
  sampleUsers, 
  sampleAnimals 
} from '../firestore-schema';

// Load environment variables from .env.local in src folder
config({ path: 'src/.env.local' });

// Firebase configuration using process.env
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
  measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase for seeding
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Seed Users
export async function seedUsers() {
  console.log('Seeding users...');
  for (const user of sampleUsers) {
    await setDoc(doc(db, 'users', user.id), user);
    console.log(`✓ Added user: ${user.fullName} (${user.initials})`);
  }
}

// Seed Animals
export async function seedAnimals() {
  console.log('Seeding animals...');
  for (const animal of sampleAnimals) {
    await setDoc(doc(db, 'animals', animal.id), animal);
    console.log(`✓ Added animal: ${animal.name} (${animal.species})`);
  }
}

// Create handler-animal certifications (initially all current)
export async function seedHandlerCertifications() {
  console.log('Seeding handler certifications...');
  
  // Create certification records for each handler-animal pair
  for (const user of sampleUsers) {
    for (const animal of sampleAnimals) {
      // Sanitize initials for use in document ID (replace / with -)
      const sanitizedInitials = user.initials.replace(/\//g, '-');
      const certificationId = `${sanitizedInitials}_${animal.id}`;
      const now = Timestamp.now();
      const sixMonthsFromNow = Timestamp.fromDate(
        new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000) // 6 months from now
      );
      
      const certification: HandlerAnimalCertification = {
        id: certificationId,
        handlerInitials: user.initials,
        animalId: animal.id,
        animalName: animal.name,
        lastHandledAt: now, // Set to now so they start as current
        isOverdue: false,
        overdueDate: sixMonthsFromNow,
        createdAt: now,
        updatedAt: now
      };
      
      await setDoc(doc(db, 'handler-certifications', certificationId), certification);
      console.log(`✓ Added certification: ${user.initials} - ${animal.name}`);
    }
  }
}

// Main seeding function
export async function seedFirestore() {
  try {
    console.log('🌱 Starting Firestore seeding...');
    
    await seedUsers();
    await seedAnimals();
    await seedHandlerCertifications();
    
    console.log('✅ Firestore seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding Firestore:', error);
    throw error;
  }
}

// Run seeding
seedFirestore()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));