import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'

const supabaseUrl = 'https://bcpgsawjcbgvzfldcick.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJjcGdzYXdqY2JndnpmbGRjaWNrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQyODU3ODIsImV4cCI6MjA2OTg2MTc4Mn0.4YyOuUi5dJY5TUhAQqqESawClpYixwkKpDO2OFHtLkE'

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)