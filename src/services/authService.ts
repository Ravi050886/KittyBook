import { supabase } from '../config/supabaseClient';
import type { IAuthService, UserSession } from '../types';
import { normalizePhoneNumber } from '../utils/phone';

class SupabaseAuthService implements IAuthService {
  private formatEmail(phone: string): string {
    // Normalise first, e.g. +919876543210
    const normalised = normalizePhoneNumber(phone);
    // Remove the leading '+' for a clean email format: 919876543210@kittybook.app
    return `${normalised.replace('+', '')}@kittybook.app`;
  }

  async login(phone: string, pin: string): Promise<UserSession> {
    const normalisedPhone = normalizePhoneNumber(phone);
    const email = this.formatEmail(normalisedPhone);

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password: pin,
    });

    if (authError) {
      throw new Error(authError.message);
    }

    if (!authData.user) {
      throw new Error('Authentication failed. No user found.');
    }

    // Fetch the organiser details from our public table
    let { data: organiser } = await supabase
      .from('organisers')
      .select('name')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (!organiser) {
      // Auto-create missing organiser profile
      const { data: newOrg, error: insertError } = await supabase
        .from('organisers')
        .insert({
          id: authData.user.id,
          name: authData.user.user_metadata?.name || 'Organiser',
          phone: normalisedPhone,
        })
        .select()
        .maybeSingle();

      if (insertError) {
        console.error('Failed to auto-create organiser profile on login:', insertError);
      } else {
        organiser = newOrg;
      }
    }

    return {
      uid: authData.user.id,
      phone: normalisedPhone,
      name: organiser?.name || authData.user.user_metadata?.name || 'Organiser',
    };
  }

  async register(name: string, phone: string, pin: string): Promise<UserSession> {
    const normalisedPhone = normalizePhoneNumber(phone);
    const email = this.formatEmail(normalisedPhone);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password: pin,
      options: {
        data: {
          name,
          phone: normalisedPhone,
        },
      },
    });

    if (authError) {
      throw new Error(authError.message);
    }

    if (!authData.user) {
      throw new Error('Registration failed. No user returned.');
    }

    return {
      uid: authData.user.id,
      phone: normalisedPhone,
      name,
    };
  }

  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  }

  async getCurrentSession(): Promise<UserSession | null> {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session || !session.user) {
      return null;
    }

    const userId = session.user.id;
    let { data: organiser } = await supabase
      .from('organisers')
      .select('name, phone')
      .eq('id', userId)
      .maybeSingle();

    if (!organiser) {
      // Auto-create missing organiser profile
      const { data: newOrg, error: insertError } = await supabase
        .from('organisers')
        .insert({
          id: userId,
          name: session.user.user_metadata?.name || 'Organiser',
          phone: session.user.user_metadata?.phone || '',
        })
        .select()
        .maybeSingle();

      if (insertError) {
        console.error('Failed to auto-create organiser profile in session recovery:', insertError);
      } else {
        organiser = newOrg;
      }
    }

    return {
      uid: userId,
      phone: organiser?.phone || session.user.user_metadata?.phone || '',
      name: organiser?.name || session.user.user_metadata?.name || 'Organiser',
    };
  }

  onSessionChange(callback: (session: UserSession | null) => void): () => void {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        // Fetch organiser details asynchronously
        const userId = session.user.id;
        let { data: organiser } = await supabase
          .from('organisers')
          .select('name, phone')
          .eq('id', userId)
          .maybeSingle();

        if (!organiser) {
          // Auto-create missing organiser profile
          const { data: newOrg, error: insertError } = await supabase
            .from('organisers')
            .insert({
              id: userId,
              name: session.user.user_metadata?.name || 'Organiser',
              phone: session.user.user_metadata?.phone || '',
            })
            .select()
            .maybeSingle();

          if (insertError) {
            console.error('Failed to auto-create organiser profile in session change:', insertError);
          } else {
            organiser = newOrg;
          }
        }

        callback({
          uid: userId,
          phone: organiser?.phone || session.user.user_metadata?.phone || '',
          name: organiser?.name || session.user.user_metadata?.name || 'Organiser',
        });
      } else {
        callback(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }
}

export const authService = new SupabaseAuthService();
