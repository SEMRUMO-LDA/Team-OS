/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

const getEnv = (name: string): string | undefined => {
  const viteVal = import.meta.env[name];
  if (viteVal && viteVal !== `MY_${name.replace('VITE_', '')}`) return viteVal;
  
  if (name.startsWith('VITE_')) {
    const nonPrefixed = name.replace('VITE_', '');
    const nonPrefixedVal = import.meta.env[nonPrefixed];
    if (nonPrefixedVal) return nonPrefixedVal;
  }

  // Fallback to provided keys if env is missing
  if (name === 'VITE_SUPABASE_URL') return 'https://nkpmwgbjixhevyshiiqu.supabase.co';
  if (name === 'VITE_SUPABASE_ANON_KEY') return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5rcG13Z2JqaXhoZXZ5c2hpaXF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI1NDgzMjYsImV4cCI6MjA4ODEyNDMyNn0.Tp1Vp8f_xsg-2dFVwHpL8yGf1i85ann62CjZve6VKVc';

  return undefined;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL')?.trim();
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY')?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase configuration missing. Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in the Secrets panel.');
}

const isValidUrl = (url: string) => {
  try {
    return url && (url.startsWith('http://') || url.startsWith('https://')) && url.includes('.');
  } catch {
    return false;
  }
};

export const supabase = (supabaseUrl && supabaseAnonKey && isValidUrl(supabaseUrl) && supabaseUrl !== 'MY_SUPABASE_URL') 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null as any;
