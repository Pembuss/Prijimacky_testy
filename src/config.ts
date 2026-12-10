// Prístupové údaje k Supabase (anon kľúč je verejný – bezpečnosť zabezpečuje Row Level Security v databáze).
// Kým sú prázdne, aplikácia beží v LOKÁLNOM režime (bez prihlásenia, výsledky len v tomto zariadení).
export const SUPABASE_URL = 'https://rvzpfucfjrhnlnhscqxh.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ2enBmdWNmanJobmxuaHNjcXhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NDk3NzQsImV4cCI6MjExMjEyNTc3NH0.0lPDbqA0qN-m8eGkuHcjJf9SjkadYVMSgJsU3DnqLJg';

/** Používateľské meno sa v Supabase mapuje na fiktívny e-mail (žiadne e-maily sa neposielajú). */
export const EMAIL_DOMAIN = 'prijimacky.app';

/** Verejná adresa aplikácie – posiela sa v pozvánke pre žiaka. */
export const APP_URL = 'https://pembuss.github.io/Prijimacky_testy/';
