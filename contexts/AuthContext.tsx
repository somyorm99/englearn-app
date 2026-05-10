'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { getSupabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'
import type { Plan } from '@/lib/supabase'

interface UserProfile {
  id: string
  email: string
  plan: Plan
  usage_today: number
  image_today: number
  plan_expires_at: string | null
}

interface AuthContextType {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = async (userId: string) => {
    const sb = getSupabase()
    const { data } = await sb.from('users').select('id, email, plan, usage_today, image_today, plan_expires_at').eq('id', userId).single()
    if (data) setProfile(data as UserProfile)
  }

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id)
  }

  useEffect(() => {
    try {
      const sb = getSupabase()

      // Get initial session
      sb.auth.getSession()
        .then(({ data: { session } }) => {
          setUser(session?.user ?? null)
          if (session?.user) fetchProfile(session.user.id)
          setLoading(false)
        })
        .catch(err => {
          console.error("Supabase getSession error:", err)
          setLoading(false)
        })

      // Listen for auth changes
      const { data: { subscription } } = sb.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          fetchProfile(session.user.id)
        } else {
          setProfile(null)
        }
      })

      return () => subscription.unsubscribe()
    } catch (err) {
      console.error("Supabase init error:", err)
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signIn = async (email: string, password: string) => {
    const sb = getSupabase()
    const { error } = await sb.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }

  const signUp = async (email: string, password: string) => {
    const sb = getSupabase()
    const { error } = await sb.auth.signUp({ email, password })
    return { error: error?.message ?? null }
  }

  const signOut = async () => {
    const sb = getSupabase()
    await sb.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
