import { createClient } from '@supabase/supabase-js'
import { supabaseKey, supabaseUrl } from './supabaseConfig.js'

export const supabase = createClient(supabaseUrl, supabaseKey)
