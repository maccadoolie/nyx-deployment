import { supabase, type UserProfile } from './supabase'
import type { User } from '@supabase/supabase-js'
import { isAdminEmail, MIN_AGE_REQUIREMENT } from './config'

// Calculate age from date of birth
export function calculateAge(dateOfBirth: string): number {
  const today = new Date()
  const birthDate = new Date(dateOfBirth)
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  
  return age
}

// Validate age is 18+
export function isAgeValid(dateOfBirth: string): boolean {
  const age = calculateAge(dateOfBirth)
  return age >= MIN_AGE_REQUIREMENT
}

// Sign up new user
export async function signUp(email: string, password: string, dateOfBirth: string, name: string) {
  // Validate age first
  if (!isAgeValid(dateOfBirth)) {
    throw new Error('You must be 18 years or older to use Nyx Vision.')
  }

  // Validate name
  if (!name || name.trim().length < 2) {
    throw new Error('Please enter a valid name (at least 2 characters)')
  }

  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  })

  if (authError) throw authError
  if (!authData.user) throw new Error('Failed to create user account')

  // Create user profile
  const age = calculateAge(dateOfBirth)
  const userEmail = authData.user.email || email
  
  // Check if this email should be an admin
  const shouldBeAdmin = isAdminEmail(userEmail)
  
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: authData.user.id,
      email: userEmail,
      name: name.trim(),
      date_of_birth: dateOfBirth,
      age: age,
      created_at: new Date().toISOString(),
      is_admin: shouldBeAdmin, // ✨ Auto-admin for configured emails
      is_banned: false,
      flagged_for_review: false,
    })

  if (profileError) throw profileError

  return authData.user
}

// Sign in existing user
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) throw error
  if (!data.user) throw new Error('Failed to sign in')

  // Check if user profile exists and is valid
  const profile = await getUserProfile(data.user.id)
  
  if (!profile) {
    throw new Error('User profile not found. Please contact support.')
  }

  if (profile.is_banned) {
    await supabase.auth.signOut()
    throw new Error('Your account has been banned. Please contact support.')
  }

  if (!isAgeValid(profile.date_of_birth)) {
    await supabase.auth.signOut()
    throw new Error('You must be 18 years or older to use Nyx Vision.')
  }

  // Update last active
  await supabase
    .from('profiles')
    .update({ last_active: new Date().toISOString() })
    .eq('id', data.user.id)

  return { user: data.user, profile }
}

// Sign out
export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

// Get current session
export async function getSession() {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

// Get user profile
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) {
    console.error('Error fetching user profile:', error)
    return null
  }

  return data as UserProfile
}

// Update user profile
export async function updateUserProfile(userId: string, updates: Partial<UserProfile>) {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)

  if (error) throw error
}

// Listen to auth state changes
export function onAuthStateChange(callback: (user: User | null) => void) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null)
  })
}
