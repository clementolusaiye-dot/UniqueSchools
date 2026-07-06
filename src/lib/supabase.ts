import { createClient } from '@supabase/supabase-js';
import { AppState } from '../data/store';

// ============================================================================
// SUPABASE SQL SETUP INSTRUCTIONS:
// Run the following SQL command in your Supabase SQL Editor to create the table:
// 
// create table if not exists school_state (
//   id text primary key,
//   state jsonb not null,
//   updated_at timestamp with time zone default timezone('utc'::text, now()) not null
// );
// 
// Enable Realtime on the "school_state" table in Supabase (Database -> Replication -> Source -> school_state)
// to support multi-user real-time synchronization.
// ============================================================================

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || "https://your-project-id.supabase.co";
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || "your-supabase-anon-key";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const STATE_DOC_ID = 'nigeria_sms';

/**
 * Saves the current system state to Supabase via backend proxy (bypasses RLS safely)
 */
export async function saveStateToSupabase(state: AppState) {
  try {
    // Exclude active session's currentUser to prevent global login session overwrites
    const { currentUser, ...stateToSave } = state;

    const response = await fetch('/api/supabase/state', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ state: stateToSave })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      console.warn("Could not save state to Supabase via backend proxy:", errData.error || response.statusText);
    }
  } catch (error) {
    console.error("Failed saving state to Supabase via backend proxy:", error);
  }
}

/**
 * Loads the current system state from Supabase via backend proxy (bypasses RLS safely)
 */
export async function getStateFromSupabase(): Promise<any | null> {
  try {
    const response = await fetch('/api/supabase/state');
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      console.warn("Could not read from Supabase via backend proxy:", errData.error || response.statusText);
      return null;
    }
    const data = await response.json();
    return data.state;
  } catch (error) {
    console.error("Failed loading state from Supabase via backend proxy:", error);
    return null;
  }
}

/**
 * Subscribes to real-time state updates on the Supabase database
 */
export function subscribeToSupabaseChanges(callback: (state: any) => void) {
  try {
    const subscription = supabase
      .channel('school-state-sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'school_state',
          filter: `id=eq.${STATE_DOC_ID}`,
        },
        (payload) => {
          if (payload.new && (payload.new as any).state) {
            callback((payload.new as any).state);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  } catch (error) {
    console.error("Failed subscribing to Supabase changes:", error);
    return () => {};
  }
}
