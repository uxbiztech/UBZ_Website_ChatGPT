import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth, getFirebaseDb, getFirebaseStorage } from './firebase';

// ============================================================================
// 1. Firestore — Project Inquiries (/contact)
// ============================================================================
export interface ProjectInquiryInput {
  name: string;
  company?: string;
  email: string;
  phone?: string;
  budget?: string;
  timeline?: string;
  projectType?: string[];
  message: string;
  attachmentUrl?: string;
}

export async function submitProjectInquiry(input: ProjectInquiryInput): Promise<string> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase Firestore가 초기화되지 않았습니다. 환경변수를 확인해 주세요.');
  }

  const docRef = await addDoc(collection(db, 'inquiries'), {
    ...input,
    status: 'new',
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

// ============================================================================
// 2. Firestore — Portfolio Items (Section 4 Selected Works)
// ============================================================================
export interface PortfolioItem {
  id: string;
  title: string;
  client: string;
  category: string;
  year: string;
  summary: string;
  coverImageUrl: string;
  liveUrl?: string;
  tags: string[];
  order: number;
  published: boolean;
  createdAt?: Timestamp;
}

export async function fetchPublishedPortfolios(): Promise<PortfolioItem[]> {
  const db = getFirebaseDb();
  if (!db) return [];

  const q = query(
    collection(db, 'portfolios'),
    where('published', '==', true),
    orderBy('order', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as Omit<PortfolioItem, 'id'>),
  }));
}

// ============================================================================
// 3. Firebase Storage — Image / Attachment Uploads
// ============================================================================
export async function uploadStorageFile(
  file: File,
  folder: 'portfolios' | 'inquiries' = 'portfolios'
): Promise<{ url: string; path: string }> {
  const storage = getFirebaseStorage();
  if (!storage) {
    throw new Error('Firebase Storage가 초기화되지 않았습니다.');
  }

  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const path = `${folder}/${safeName}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
  const url = await getDownloadURL(storageRef);
  return { url, path };
}

// ============================================================================
// 4. Firebase Authentication — Admin Login Helpers
// ============================================================================
export async function signInAdmin(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Auth가 초기화되지 않았습니다.');
  }
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signOutAdmin(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export function subscribeAdminAuth(callback: (user: User | null) => void): Unsubscribe {
  const auth = getFirebaseAuth();
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
}
