import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App once
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);

// Standard Admin Google Provider
export const googleProvider = new GoogleAuthProvider();

// Google Workspace Sheets Provider (Scope Minimized: spreadsheets only)
export const SHEETS_SCOPES = ['https://www.googleapis.com/auth/spreadsheets'] as const;
export const sheetsGoogleProvider = new GoogleAuthProvider();
SHEETS_SCOPES.forEach((scope) => sheetsGoogleProvider.addScope(scope));

export const PRIMARY_ADMIN_EMAIL = 'tintvillenigeria@gmail.com';

// Strict in-memory cache for Google Sheets OAuth access token (never localStorage/sessionStorage)
let isSheetsSigningIn = false;
let cachedSheetsAccessToken: string | null = null;

// Test connection on boot
async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network unavailable.');
    }
  }
}
testFirestoreConnection();

/**
 * Initialize listener that clears the in-memory Google Sheets access token on sign out.
 */
export const initGoogleSheetsAuth = (
  onAuthSuccess?: (user: User, accessToken: string) => void,
  onAuthUnavailable?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedSheetsAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedSheetsAccessToken);
      } else if (!isSheetsSigningIn) {
        cachedSheetsAccessToken = null;
        if (onAuthUnavailable) onAuthUnavailable();
      }
    } else {
      cachedSheetsAccessToken = null;
      if (onAuthUnavailable) onAuthUnavailable();
    }
  });
};

/**
 * Sign in with Google specifically to obtain a Google Sheets access token in memory.
 */
export const signInForGoogleSheets = async (): Promise<{
  user: User | null;
  accessToken: string | null;
  error: string | null;
}> => {
  try {
    isSheetsSigningIn = true;
    const result = await signInWithPopup(auth, sheetsGoogleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      return {
        user: result.user,
        accessToken: null,
        error: 'Could not retrieve Google Sheets access permission. Please grant spreadsheet permission when prompted.',
      };
    }
    cachedSheetsAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedSheetsAccessToken, error: null };
  } catch (err: any) {
    console.error('Google Sheets Sign-In Error:', err);
    return {
      user: null,
      accessToken: null,
      error: err?.message || 'Google Sign-In for Sheets failed.',
    };
  } finally {
    isSheetsSigningIn = false;
  }
};

export const getSheetsAccessToken = (): string | null => cachedSheetsAccessToken;

export const logoutGoogleSheets = async (): Promise<void> => {
  cachedSheetsAccessToken = null;
  await signOut(auth);
};

/**
 * Checks whether an email address is authorized for admin access.
 */
export function isAuthorizedAdmin(userEmail: string | null | undefined): boolean {
  if (!userEmail) return false;
  const normalized = userEmail.trim().toLowerCase();
  return (
    normalized === PRIMARY_ADMIN_EMAIL.toLowerCase() ||
    normalized.endsWith('@tintville.com') ||
    normalized.endsWith('@mimikaypoliticalmovement.com')
  );
}

/**
 * Sign in using Google OAuth Popup (Admin Portal)
 */
export async function signInWithGoogle(): Promise<{ user: User | null; error: string | null; isDomainError?: boolean }> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, error: null };
  } catch (err: any) {
    console.error('Google Sign-In Error:', err);
    const isDomainError =
      err.code === 'auth/unauthorized-domain' ||
      (err.message && err.message.includes('auth/unauthorized-domain'));

    if (isDomainError) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'mpm-website.mimikay.workers.dev';
      return {
        user: null,
        error: `Firebase Domain Error: '${hostname}' is not yet added to Firebase Console -> Authentication -> Settings -> Authorized Domains. Please sign in with your admin password below.`,
        isDomainError: true,
      };
    }
    return { user: null, error: err.message || 'Google Sign-In failed' };
  }
}

/**
 * Sign in using Email & Password
 */
export async function signInWithEmail(email: string, password: string): Promise<{ user: User | null; error: string | null }> {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return { user: result.user, error: null };
  } catch (err: any) {
    if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
      try {
        const createResult = await createUserWithEmailAndPassword(auth, email, password);
        return { user: createResult.user, error: null };
      } catch (createErr: any) {
        return { user: null, error: createErr.message || 'Authentication failed' };
      }
    }
    return { user: null, error: err.message || 'Email authentication failed' };
  }
}

/**
 * Sign out
 */
export async function logoutAdmin(): Promise<void> {
  cachedSheetsAccessToken = null;
  await signOut(auth);
}
