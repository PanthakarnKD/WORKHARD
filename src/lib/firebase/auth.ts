import {
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { getWorkhardFirestore } from './firestore'

let persistenceReady = false

export function getWorkhardAuth(locale?: string) {
  const app = getWorkhardFirestore().app
  const auth = getAuth(app)
  if (!persistenceReady) {
    persistenceReady = true
    void setPersistence(auth, browserLocalPersistence).catch(() => {})
  }
  if (locale === 'th' || locale === 'en') {
    auth.languageCode = locale
  }
  return auth
}

function verificationActionSettings() {
  return {
    url: `${window.location.origin}/welcome?verified=1`,
    handleCodeInApp: false,
  }
}

export function observeAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(getWorkhardAuth(), callback)
}

export async function loginWithEmail(email: string, password: string) {
  const auth = getWorkhardAuth()
  await setPersistence(auth, browserLocalPersistence).catch(() => {})
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  )
  return credential.user
}

export async function registerWithEmail(
  email: string,
  password: string,
  nickname: string,
  locale?: string,
) {
  const credential = await createUserWithEmailAndPassword(
    getWorkhardAuth(locale),
    email.trim(),
    password,
  )
  const cleanName = nickname.trim().slice(0, 40)
  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName })
  }
  await sendEmailVerification(credential.user, verificationActionSettings())
  return credential.user
}

export async function resendVerificationEmail(locale?: string) {
  const auth = getWorkhardAuth(locale)
  if (!auth.currentUser) throw new Error('auth/no-current-user')
  await sendEmailVerification(auth.currentUser, verificationActionSettings())
}

export async function sendResetPasswordEmail(email: string, locale?: string) {
  const auth = getWorkhardAuth(locale)
  await sendPasswordResetEmail(auth, email.trim().toLowerCase(), {
    url: `${window.location.origin}/welcome`,
    handleCodeInApp: false,
  })
}

export async function reloadCurrentUser() {
  const auth = getWorkhardAuth()
  if (!auth.currentUser) return null
  await reload(auth.currentUser)
  return auth.currentUser
}

export async function loginWithGoogle(loginHint?: string) {
  const auth = getWorkhardAuth()
  await setPersistence(auth, browserLocalPersistence).catch(() => {})
  const provider = new GoogleAuthProvider()
  if (loginHint && loginHint.includes('@')) {
    provider.setCustomParameters({ login_hint: loginHint.trim().toLowerCase() })
  }
  const credential = await signInWithPopup(auth, provider)
  return credential.user
}

export async function getCurrentIdToken(): Promise<string | null> {
  const current = getWorkhardAuth().currentUser
  if (!current) return null
  return current.getIdToken()
}

export async function logout() {
  await firebaseSignOut(getWorkhardAuth())
}

export function authErrorCode(error: unknown) {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String(error.code)
  }
  if (error instanceof Error) return error.message
  return 'unknown'
}
