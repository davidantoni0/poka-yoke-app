import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// Substitua pelas chaves reais do seu painel do Supabase (Project Settings -> API)

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);