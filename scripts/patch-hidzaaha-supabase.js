import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const envPath = path.join(rootDir, '.env');
const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const env = {};
envContent.split(/\r?\n/).forEach(line => {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#')) {
    const [k, ...v] = trimmed.split('=');
    if (k && v.length) env[k.trim()] = v.join('=').trim().replace(/^["']|["']$/g, '');
  }
});

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Patch 3 hidzaaha items with correct makan_arab
const ids = ['rumuz-50', 'rumuz-51', 'rumuz-52'];

const { data, error } = await supabase
  .from('rumus_logat')
  .update({
    makan_arab: 'حِذَاءَهَا',
    position_label: 'Samping (حذاءها)'
  })
  .in('id', ids)
  .select('id, symbol, makan_arab, position_label');

if (error) {
  console.error('Error:', error.message);
} else {
  console.log('Updated', data.length, 'hidzaaha items:');
  data.forEach(r => console.log(' -', r.id, r.symbol, '→', r.makan_arab));
}

