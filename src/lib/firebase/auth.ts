import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { getWorkhardFirestore } from './firestore'

function getWorkhardAuth() {
  const app = getWorkhardFirestore().app
  return getAuth(app)
}

export function observeAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(getWorkhardAuth(), callback)
}

export async function loginWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(
    getWorkhardAuth(),
    email.trim(),
    password,
  )
  return credential.user
}

export async function registerWithEmail(
  email: string,
  password: string,
  nickname: string,
) {
  const credential = await createUserWithEmailAndPassword(
    getWorkhardAuth(),
    email.trim(),
    password,
  )
  const cleanName = nickname.trim().slice(0, 40)
  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName })
  }
  return credential.user
}

export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const credential = await signInWithPopup(getWorkhardAuth(), provider)
  return credential.user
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
