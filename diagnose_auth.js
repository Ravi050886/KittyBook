import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kkbgejkbfdzxxqjkpkbd.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseAnonKey) {
  console.error("VITE_SUPABASE_ANON_KEY is not defined in environment.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Normalise phone function matching SupabaseAuthService
function formatEmail(phone) {
  return `${phone.replace('+', '')}@kittybook.app`;
}

async function run() {
  console.log("Logging in as Test Org 2...");
  const email = '919876599999@kittybook.app';
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password: '123456',
  });

  if (authError) {
    console.error("Auth error:", authError.message);
    process.exit(1);
  }

  console.log("Authenticated successfully! User ID:", authData.user.id);

  console.log("\n--- FETCHING GROUPS ---");
  const { data: groups, error: gErr } = await supabase.from('groups').select('*');
  if (gErr) console.error("Groups select error:", gErr.message);
  else console.log("Groups found:", groups);

  console.log("\n--- FETCHING MEMBERS ---");
  const { data: members, error: mErr } = await supabase.from('members').select('*');
  if (mErr) console.error("Members select error:", mErr.message);
  else console.log("Members found:", members);

  console.log("\n--- FETCHING GROUP_MEMBERS ---");
  const { data: groupMembers, error: gmErr } = await supabase.from('group_members').select('*');
  if (gmErr) console.error("Group Members select error:", gmErr.message);
  else console.log("Group Members found:", groupMembers);

  console.log("\n--- RUNNING JOIN QUERY ---");
  const { data: joinData, error: joinErr } = await supabase
    .from('group_members')
    .select(`
      id,
      group_id,
      member_id,
      members!inner (
        id,
        name,
        phone,
        active,
        deleted_at,
        share_token
      )
    `)
    .eq('group_id', '80345b9a-77f2-479f-a7bd-49501499ca3b')
    .is('deleted_at', null)
    .is('members.deleted_at', null);

  if (joinErr) console.error("Join query error:", joinErr.message);
  else console.log("Join query returned:", joinData);
}

run();
