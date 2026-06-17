// supabaseClient.js

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL =
  'https://badglodjcvnnogkqzspb.supabase.co'

const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJhZGdsb2RqY3Zubm9na3F6c3BiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyMjMxNTUsImV4cCI6MjA5Njc5OTE1NX0.W4KsgDeZE1C_LjWQh1yXwUa7sEHdWPZPr1fRHWzQeIk'

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
)