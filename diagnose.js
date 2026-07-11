import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kkbgejkbfdzxxqjkpkbd.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseAnonKey) {
  console.error("VITE_SUPABASE_ANON_KEY is not defined in environment.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  console.log("Fetching RLS policies from user's Supabase database...");
  const { data, error } = await supabase.rpc('diagnose_policies');
  if (error) {
    console.error("Error fetching policies:", error.message);
  } else {
    console.table(data);
  }
}

run();
