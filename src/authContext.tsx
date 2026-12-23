import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { firebaseConfig } from './lib/firebase/config'

export type AuthUser = {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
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
  ) => Promise<AuthUser>
  loginGoogle: () => Promise<AuthUser>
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
  signOut: async () => {},
}

const AuthContext = createContext<AuthContextValue>(defaultValue)

function toAuthUser(user: {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
}): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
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

  const value: AuthContextValue = {
    user,
    loading,
    configured,
    login: async (email, password) => {
      const { loginWithEmail } = await import('./lib/firebase/auth')
      const signed = toAuthUser(await loginWithEmail(email, password))
      setUser(signed)
      return signed
    },
    register: async (email, password, nickname) => {
      const { registerWithEmail } = await import('./lib/firebase/auth')
      const created = toAuthUser(
        await registerWithEmail(email, password, nickname),
      )
      setUser(created)
      return created
    },
    loginGoogle: async () => {
      const { loginWithGoogle } = await import('./lib/firebase/auth')
      const signed = toAuthUser(await loginWithGoogle())
      setUser(signed)
      return signed
    },
    signOut: async () => {
      const { logout } = await import('./lib/firebase/auth')
      await logout()
      setUser(null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
