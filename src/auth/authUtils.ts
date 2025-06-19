import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
  type User
} from 'firebase/auth';
import { auth } from '../firebaseconfig';

const ALLOWED_DOMAIN = '@oaklandzoo.org';

export const validateEmailDomain = (email: string): boolean => {
  return email.toLowerCase().endsWith(ALLOWED_DOMAIN.toLowerCase());
};

export const signUpWithEmailAndPassword = async (email: string, password: string): Promise<User> => {
  if (!validateEmailDomain(email)) {
    throw new Error('Only @oaklandzoo.org email addresses are allowed to create accounts.');
  }
  
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

export const signInWithEmailAndPasswordAuth = async (email: string, password: string): Promise<User> => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

export const sendMagicLink = async (email: string): Promise<void> => {
  const actionCodeSettings = {
    url: `${window.location.origin}/login`,
    handleCodeInApp: true,
  };
  
  await sendSignInLinkToEmail(auth, email, actionCodeSettings);
  localStorage.setItem('emailForSignIn', email);
};

export const signInWithMagicLink = async (email?: string): Promise<User> => {
  if (!isSignInWithEmailLink(auth, window.location.href)) {
    throw new Error('Invalid magic link');
  }
  
  const emailToUse = email || localStorage.getItem('emailForSignIn');
  if (!emailToUse) {
    throw new Error('Email not found for magic link sign in');
  }
  
  const userCredential = await signInWithEmailLink(auth, emailToUse, window.location.href);
  localStorage.removeItem('emailForSignIn');
  return userCredential.user;
};

export const signOutUser = async (): Promise<void> => {
  await signOut(auth);
};