import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc as firestoreUpdateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  Timestamp,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../firebaseconfig';
import type { HandlingSession } from '../../firestore-schema';

export interface CreateHandlingSessionData {
  date: Date;
  animalId: string;
  handlerInitials: string;
  program?: string;
  timeOut?: Date;
  timeIn?: Date;
  publicContact?: boolean;
  treats?: string;
  defecation?: boolean;
  comments?: string;
}

export interface UpdateHandlingSessionData extends Partial<CreateHandlingSessionData> {
  id: string;
}

class HandlingRecordsService {
  private collectionName = 'handling-sessions';

  async getAllSessions(): Promise<HandlingSession[]> {
    try {
      const sessionsRef = collection(db, this.collectionName);
      const q = query(sessionsRef, orderBy('date', 'desc'));
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as HandlingSession));
    } catch (error) {
      console.error('Error fetching handling sessions:', error);
      throw new Error('Failed to fetch handling sessions');
    }
  }

  async getSessionById(id: string): Promise<HandlingSession | null> {
    try {
      const docRef = doc(db, this.collectionName, id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data()
        } as HandlingSession;
      }
      return null;
    } catch (error) {
      console.error('Error fetching handling session:', error);
      throw new Error('Failed to fetch handling session');
    }
  }

  async getSessionsByAnimal(animalId: string): Promise<HandlingSession[]> {
    try {
      const sessionsRef = collection(db, this.collectionName);
      const q = query(
        sessionsRef, 
        where('animalId', '==', animalId),
        orderBy('date', 'desc')
      );
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as HandlingSession));
    } catch (error) {
      console.error('Error fetching sessions by animal:', error);
      throw new Error('Failed to fetch sessions by animal');
    }
  }

  async getSessionsByHandler(handlerInitials: string): Promise<HandlingSession[]> {
    try {
      const sessionsRef = collection(db, this.collectionName);
      const q = query(
        sessionsRef, 
        where('handlerInitials', '==', handlerInitials),
        orderBy('date', 'desc')
      );
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as HandlingSession));
    } catch (error) {
      console.error('Error fetching sessions by handler:', error);
      throw new Error('Failed to fetch sessions by handler');
    }
  }

  async createSession(sessionData: CreateHandlingSessionData): Promise<string> {
    try {
      const now = Timestamp.now();
      const date = Timestamp.fromDate(sessionData.date);
      
      const sessionDoc: Omit<HandlingSession, 'id'> = {
        date,
        animalId: sessionData.animalId,
        handlerInitials: sessionData.handlerInitials,
        program: sessionData.program,
        timeOut: sessionData.timeOut ? Timestamp.fromDate(sessionData.timeOut) : undefined,
        timeIn: sessionData.timeIn ? Timestamp.fromDate(sessionData.timeIn) : undefined,
        publicContact: sessionData.publicContact,
        treats: sessionData.treats,
        defecation: sessionData.defecation,
        comments: sessionData.comments,
        month: sessionData.date.getMonth() + 1,
        year: sessionData.date.getFullYear(),
        createdAt: now,
        updatedAt: now
      };

      const docRef = await addDoc(collection(db, this.collectionName), sessionDoc);
      return docRef.id;
    } catch (error) {
      console.error('Error creating handling session:', error);
      throw new Error('Failed to create handling session');
    }
  }

  async updateSession(updateData: UpdateHandlingSessionData): Promise<void> {
    try {
      const { id, ...data } = updateData;
      const docRef = doc(db, this.collectionName, id);
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const updateDoc: any = {
        updatedAt: Timestamp.now()
      };

      if (data.animalId) updateDoc.animalId = data.animalId;
      if (data.handlerInitials) updateDoc.handlerInitials = data.handlerInitials;
      if (data.program !== undefined) updateDoc.program = data.program;
      if (data.publicContact !== undefined) updateDoc.publicContact = data.publicContact;
      if (data.treats !== undefined) updateDoc.treats = data.treats;
      if (data.defecation !== undefined) updateDoc.defecation = data.defecation;
      if (data.comments !== undefined) updateDoc.comments = data.comments;

      if (data.date) {
        updateDoc.date = Timestamp.fromDate(data.date);
        updateDoc.month = data.date.getMonth() + 1;
        updateDoc.year = data.date.getFullYear();
      }

      if (data.timeOut) {
        updateDoc.timeOut = Timestamp.fromDate(data.timeOut);
      }

      if (data.timeIn) {
        updateDoc.timeIn = Timestamp.fromDate(data.timeIn);
      }

      await firestoreUpdateDoc(docRef, updateDoc);
    } catch (error) {
      console.error('Error updating handling session:', error);
      throw new Error('Failed to update handling session');
    }
  }

  async deleteSession(id: string): Promise<void> {
    try {
      const docRef = doc(db, this.collectionName, id);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error deleting handling session:', error);
      throw new Error('Failed to delete handling session');
    }
  }

  subscribeToSessions(callback: (sessions: HandlingSession[]) => void): () => void {
    const sessionsRef = collection(db, this.collectionName);
    const q = query(sessionsRef, orderBy('date', 'desc'));
    
    return onSnapshot(q, (querySnapshot) => {
      const sessions = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as HandlingSession));
      callback(sessions);
    }, (error) => {
      console.error('Error in sessions subscription:', error);
    });
  }
}

export const handlingRecordsService = new HandlingRecordsService();