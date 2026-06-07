import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Check if Firebase environment variables are set
const isFirebaseConfigured = 
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY && 
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY !== 'your_api_key_here';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app;
let auth: any;
let db: any;
let storage: any;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
  } catch (error) {
    console.error('Firebase initialization failed, falling back to mock services:', error);
  }
}

// ----------------------------------------------------
// MOCK IMPLEMENTATION (Runs if Firebase is not configured)
// ----------------------------------------------------
class MockAuth {
  private listeners: Function[] = [];
  private currentUser: any = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedUser = localStorage.getItem('studybuddy_mock_user');
      if (savedUser) {
        this.currentUser = JSON.parse(savedUser);
      }
    }
  }

  onAuthStateChanged(callback: Function) {
    this.listeners.push(callback);
    // Trigger immediately with current state
    setTimeout(() => callback(this.currentUser), 0);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notify() {
    this.listeners.forEach(l => l(this.currentUser));
  }

  async signInWithEmailAndPassword(email: string, _: string) {
    const name = email.split('@')[0];
    this.currentUser = {
      uid: 'mock-user-id',
      email,
      displayName: name.charAt(0).toUpperCase() + name.slice(1),
      photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('studybuddy_mock_user', JSON.stringify(this.currentUser));
    }
    this.notify();
    return { user: this.currentUser };
  }

  async createUserWithEmailAndPassword(email: string, _: string) {
    return this.signInWithEmailAndPassword(email, _);
  }

  async signInWithGoogle() {
    this.currentUser = {
      uid: 'mock-user-id',
      email: 'alex.study@gmail.com',
      displayName: 'Alex Carter',
      photoURL: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Alex',
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('studybuddy_mock_user', JSON.stringify(this.currentUser));
    }
    this.notify();
    return { user: this.currentUser };
  }

  async signOut() {
    this.currentUser = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('studybuddy_mock_user');
    }
    this.notify();
  }

  async updateProfile(updates: { displayName?: string; photoURL?: string }) {
    if (this.currentUser) {
      this.currentUser = { ...this.currentUser, ...updates };
      if (typeof window !== 'undefined') {
        localStorage.setItem('studybuddy_mock_user', JSON.stringify(this.currentUser));
      }
      this.notify();
    }
  }
}

class MockDatabase {
  private getStorageData(key: string, defaultVal: any) {
    if (typeof window === 'undefined') return defaultVal;
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultVal;
  }

  private setStorageData(key: string, data: any) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(data));
    }
  }

  // Helper to get collections
  private getCollection(name: string) {
    return this.getStorageData(`sb_db_${name}`, []);
  }

  private setCollection(name: string, data: any[]) {
    this.setStorageData(`sb_db_${name}`, data);
  }

  async getDocs(collectionName: string) {
    return this.getCollection(collectionName);
  }

  async addDoc(collectionName: string, docData: any) {
    const collection = this.getCollection(collectionName);
    const newDoc = {
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      ...docData,
    };
    collection.push(newDoc);
    this.setCollection(collectionName, collection);
    return newDoc;
  }

  async updateDoc(collectionName: string, docId: string, updates: any) {
    const collection = this.getCollection(collectionName);
    const updated = collection.map((doc: any) => 
      doc.id === docId ? { ...doc, ...updates } : doc
    );
    this.setCollection(collectionName, updated);
  }

  async deleteDoc(collectionName: string, docId: string) {
    const collection = this.getCollection(collectionName);
    const filtered = collection.filter((doc: any) => doc.id !== docId);
    this.setCollection(collectionName, filtered);
  }
}

class MockStorage {
  async uploadFile(file: File) {
    // Return a mock URL and name
    return {
      name: file.name,
      size: file.size,
      url: URL.createObjectURL(file),
      type: file.type
    };
  }
}

// Initialise default mocks
const mockAuth = new MockAuth();
const mockDb = new MockDatabase();
const mockStorage = new MockStorage();

// Seed initial mock data if localStorage is empty
if (typeof window !== 'undefined') {
  const seedMockData = () => {
    // 1. Initial tasks seed
    if (!localStorage.getItem('sb_db_tasks')) {
      localStorage.setItem('sb_db_tasks', JSON.stringify([
        { id: 't1', title: 'Revise Chemistry Chapter 3', completed: true, date: new Date().toISOString().split('T')[0] },
        { id: 't2', title: 'Practice Physics Quiz', completed: false, date: new Date().toISOString().split('T')[0] },
        { id: 't3', title: 'Outline Literature Essay', completed: false, date: new Date().toISOString().split('T')[0] }
      ]));
    }
    // 2. Initial exams/events seed
    if (!localStorage.getItem('sb_db_exams')) {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 5);
      const inTwoWeeks = new Date();
      inTwoWeeks.setDate(inTwoWeeks.getDate() + 12);
      
      localStorage.setItem('sb_db_exams', JSON.stringify([
        { id: 'e1', title: 'Organic Chemistry Midterm', subject: 'Chemistry', date: nextWeek.toISOString().split('T')[0] },
        { id: 'e2', title: 'Classical Physics Final', subject: 'Physics', date: inTwoWeeks.toISOString().split('T')[0] }
      ]));
    }
    // 3. Initial stats seed
    if (!localStorage.getItem('sb_db_stats')) {
      localStorage.setItem('sb_db_stats', JSON.stringify({
        streak: 5,
        dailyGoalMinutes: 120,
        todayStudyMinutes: 45,
        totalHours: 24.5,
        quizzesTaken: 12,
        notesUploaded: 4,
        averageQuizScore: 82,
        subjectProgress: [
          { subject: 'Chemistry', progress: 75, color: '#e066ff' },
          { subject: 'Physics', progress: 55, color: '#4facfe' },
          { subject: 'Mathematics', progress: 90, color: '#00f2fe' },
          { subject: 'Biology', progress: 40, color: '#240b36' }
        ],
        weeklyStudyHistory: [
          { day: 'Mon', minutes: 80 },
          { day: 'Tue', minutes: 110 },
          { day: 'Wed', minutes: 60 },
          { day: 'Thu', minutes: 150 },
          { day: 'Fri', minutes: 45 },
          { day: 'Sat', minutes: 120 },
          { day: 'Sun', minutes: 90 }
        ]
      }));
    }
    // 4. Initial notes seed
    if (!localStorage.getItem('sb_db_notes')) {
      localStorage.setItem('sb_db_notes', JSON.stringify([
        {
          id: 'n1',
          name: 'Introduction to Organic Chemistry.pdf',
          subject: 'Chemistry',
          size: 1048576, // 1MB
          uploadDate: new Date(Date.now() - 86400000 * 2).toISOString(),
          textContent: 'Organic chemistry is the study of the structure, properties, composition, reactions, and preparation of carbon-containing compounds. Most organic compounds contain carbon and hydrogen, but they may also include any number of other elements (e.g., nitrogen, oxygen, halogens, phosphorus, silicon, sulfur). Hydrocarbons are compounds composed exclusively of carbon and hydrogen. Alkanes are saturated hydrocarbons containing only single covalent bonds. Alkenes contain carbon-carbon double bonds. Alkynes contain carbon-carbon triple bonds. Functional groups are specific groupings of atoms within molecules that have their own characteristic properties, regardless of the other atoms present in a molecule. Examples include hydroxyl groups in alcohols, carbonyl groups in aldehydes/ketones, and carboxyl groups in carboxylic acids.',
          summary: '• **Organic Chemistry Fundamentals**: Focuses on carbon-based compounds, their structure, properties, and reactions.\n• **Hydrocarbons classification**: Alkanes (single bonds, saturated), Alkenes (double bonds, unsaturated), and Alkynes (triple bonds, unsaturated).\n• **Functional Groups**: Specific groupings of atoms (such as alcohols -OH, aldehydes -CHO, and carboxylic acids -COOH) that determine chemical behavior and reactions.',
          flashcards: [
            { front: 'What is Organic Chemistry?', back: 'The study of carbon-containing compounds, their structure, properties, and reactions.' },
            { front: 'Define Alkanes, Alkenes, and Alkynes.', back: 'Alkanes contain single carbon bonds (saturated); Alkenes contain double bonds; Alkynes contain triple bonds (both unsaturated).' },
            { front: 'What is a Functional Group?', back: 'A specific group of atoms within a molecule that determines its chemical properties (e.g., -OH for alcohols).' }
          ],
          quiz: [
            { question: 'Which of the following compounds contains a carbon-carbon triple bond?', options: ['Alkanes', 'Alkenes', 'Alkynes', 'Alcohols'], answerIndex: 2 },
            { question: 'What element is the core of all organic compounds?', options: ['Oxygen', 'Carbon', 'Nitrogen', 'Hydrogen'], answerIndex: 1 }
          ],
          questions: [
            { question: 'Explain why carbon forms a vast variety of compounds.', answer: 'Carbon is tetravalent (has 4 valence electrons) and can form strong covalent bonds with other carbon atoms (catenation) as well as with hydrogen, oxygen, nitrogen, etc., leading to chains, rings, and complex 3D structures.' },
            { question: 'What is the general formula for alkanes?', answer: 'The general chemical formula for alkanes is C_n H_{2n+2}.' }
          ]
        }
      ]));
    }
  };
  seedMockData();
}

export {
  isFirebaseConfigured,
  auth,
  db,
  storage,
  mockAuth,
  mockDb,
  mockStorage
};
