// Edge Function: správa účtov (iba pre admina). Používa service-role kľúč, ktorý je len na serveri.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: caller } = await admin.auth.getUser(token);
    if (!caller.user) return json({ error: 'Neprihlásený.' }, 401);
    const { data: prof, error: profErr } = await admin.from('profiles').select('role').eq('id', caller.user.id).maybeSingle();
    if (profErr) return json({ error: 'Chyba čítania profilu: ' + profErr.message }, 500);
    if (prof?.role !== 'admin') return json({ error: 'Len pre administrátora.' }, 403);

    const b = await req.json();
    if (b.action === 'create') {
      if (!/^[a-z0-9._-]{2,30}$/.test(b.username ?? '')) return json({ error: 'Meno: 2–30 znakov a-z, 0-9, . _ -' }, 400);
      if ((b.password ?? '').length < 6) return json({ error: 'Heslo musí mať aspoň 6 znakov.' }, 400);
      const { data, error } = await admin.auth.admin.createUser({ email: b.email, password: b.password, email_confirm: true });
      if (error) return json({ error: error.message }, 400);
      const { error: e2 } = await admin.from('profiles').insert({
        id: data.user.id, username: b.username, display_name: b.display_name || null, role: 'user'
      });
      if (e2) { await admin.auth.admin.deleteUser(data.user.id); return json({ error: e2.message.includes('duplicate') ? 'Také meno už existuje.' : e2.message }, 400); }
      return json({ ok: true, id: data.user.id });
    }
    if (b.action === 'reset') {
      if ((b.password ?? '').length < 6) return json({ error: 'Heslo musí mať aspoň 6 znakov.' }, 400);
      const { error } = await admin.auth.admin.updateUserById(b.id, { password: b.password });
      return error ? json({ error: error.message }, 400) : json({ ok: true });
    }
    if (b.action === 'delete') {
      if (b.id === caller.user.id) return json({ error: 'Nemôžeš zmazať sám seba.' }, 400);
      const { error } = await admin.auth.admin.deleteUser(b.id); // profil a pokusy zmizne kaskádovo
      return error ? json({ error: error.message }, 400) : json({ ok: true });
    }
    return json({ error: 'Neznáma akcia.' }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
