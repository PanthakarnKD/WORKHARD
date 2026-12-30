import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { firebaseConfig } from './lib/firebase/config'
import { saveRecentAccount } from './lib/recentAccounts'

export type AuthUser = {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  emailVerified: boolean
}

type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  configured: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  register: (
    email: string,
    password: string,
    nickname: string,
    locale?: string,
  ) => Promise<AuthUser>
  loginGoogle: (loginHint?: string) => Promise<AuthUser>
  resendVerification: (locale?: string) => Promise<void>
  resetPassword: (email: string, locale?: string) => Promise<void>
  refreshUser: () => Promise<AuthUser | null>
  signOut: () => Promise<void>
}

const defaultValue: AuthContextValue = {
  user: null,
  loading: false,
  configured: false,
  login: async () => {
    throw new Error('auth/not-configured')
  },
  register: async () => {
    throw new Error('auth/not-configured')
  },
  loginGoogle: async () => {
    throw new Error('auth/not-configured')
  },
  resendVerification: async () => {
    throw new Error('auth/not-configured')
  },
  resetPassword: async () => {
    throw new Error('auth/not-configured')
  },
  refreshUser: async () => null,
  signOut: async () => {},
}

const AuthContext = createContext<AuthContextValue>(defaultValue)

function toAuthUser(user: {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  emailVerified: boolean
}): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    emailVerified: user.emailVerified,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = firebaseConfig.missing.length === 0
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(configured)

  useEffect(() => {
    if (!configured) return
    let active = true
    let unsubscribe: (() => void) | undefined
    import('./lib/firebase/auth')
      .then(({ observeAuth }) => {
        if (!active) return
        unsubscribe = observeAuth((next) => {
          if (!active) return
          // Only remember verified accounts so unverified registrations don't clutter recent accounts
          if (next?.email && next.emailVerified) {
            const isGoogle = next.providerData.some(
              (p) => p.providerId === 'google.com',
            )
            saveRecentAccount({
              email: next.email,
              displayName: next.displayName || '',
              provider: isGoogle ? 'google' : 'password',
            })
          }
          setUser(next ? toAuthUser(next) : null)
          setLoading(false)
        })
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [configured])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      configured,
      login: async (email, password) => {
        const { loginWithEmail } = await import('./lib/firebase/auth')
        const signed = toAuthUser(await loginWithEmail(email, password))
        if (signed.email && signed.emailVerified) {
          saveRecentAccount({
            email: signed.email,
            displayName: signed.displayName || '',
            provider: 'password',
          })
        }
        setUser(signed)
        setLoading(false)
        return signed
      },
      register: async (email, password, nickname, locale) => {
        const { registerWithEmail } = await import('./lib/firebase/auth')
        const created = toAuthUser(
          await registerWithEmail(email, password, nickname, locale),
        )
        setUser(created)
        setLoading(false)
        return created
      },
      loginGoogle: async (loginHint) => {
        const { loginWithGoogle } = await import('./lib/firebase/auth')
        const signed = toAuthUser(await loginWithGoogle(loginHint))
        if (signed.email && signed.emailVerified) {
          saveRecentAccount({
            email: signed.email,
            displayName: signed.displayName || '',
            provider: 'google',
          })
        }
        setUser(signed)
        setLoading(false)
        return signed
      },
      resendVerification: async (locale) => {
        const { resendVerificationEmail } = await import('./lib/firebase/auth')
        await resendVerificationEmail(locale)
      },
      resetPassword: async (email, locale) => {
        const { sendResetPasswordEmail } = await import('./lib/firebase/auth')
        await sendResetPasswordEmail(email, locale)
      },
      refreshUser: async () => {
        const { reloadCurrentUser } = await import('./lib/firebase/auth')
        const updated = await reloadCurrentUser()
        const next = updated ? toAuthUser(updated) : null
        setUser(next)
        return next
      },
      signOut: async () => {
        const { logout } = await import('./lib/firebase/auth')
        await logout()
        setUser(null)
      },
    }),
    [user, loading, configured],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
