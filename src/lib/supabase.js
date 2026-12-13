// Supabase-клиент. Пока переменных окружения нет, приложение работает
// в локальном режиме на localStorage. Как только VITE_SUPABASE_URL и
// VITE_SUPABASE_ANON_KEY заданы, auth и данные переключаются на Supabase.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Нужно для возврата после Google OAuth: Supabase сам разберёт
        // session в URL и восстановит вход.
        detectSessionInUrl: true,
      },
    })
  : null
