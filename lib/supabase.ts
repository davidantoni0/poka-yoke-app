import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// Substitua pelas chaves reais do seu painel do Supabase (Project Settings -> API)
const SUPABASE_URL = 'https://giwjaqrxvpzbwtafoujd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_v-ygK9DhMbdY-xFcnm2yQw_EIM0E9Nf';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);