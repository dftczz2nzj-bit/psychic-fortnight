// Version 3 : diagnostic de la liaison AI.
// Worker Cloudflare pour l'atelier de sprites (à coller dans votre Worker, à la place du worker.js d'origine).
// Réglages requis dans Cloudflare : variable secrète API_KEY + liaison Workers AI nommée AI.
const MODEL = '@cf/stabilityai/stable-diffusion-xl-base-1.0';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};
const json = (obj, status) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (request.headers.get('Authorization') !== `Bearer ${env.API_KEY}`) return json({ error: 'Unauthorized' }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'JSON invalide' }, 400); }
    if (!body.prompt) return json({ error: 'prompt manquant' }, 400);
    const inputs = {
      prompt: String(body.prompt).slice(0, 1000),
      negative_prompt: body.negative_prompt ? String(body.negative_prompt).slice(0, 500) : undefined,
      width: Math.min(1024, Math.max(256, Number(body.width) || 768)),
      height: Math.min(1024, Math.max(256, Number(body.height) || 768)),
      num_steps: Math.min(20, Math.max(4, Number(body.num_steps) || 20)),
      seed: body.seed != null ? Number(body.seed) : undefined,
    };
    if (!env.AI) return json({ error: `Liaison AI absente de cette version du Worker (liaisons vues : ${Object.keys(env).join(', ') || 'aucune'})` }, 500);
    try {
      const out = await env.AI.run(MODEL, inputs);
      return new Response(out, { headers: { 'Content-Type': 'image/png', ...CORS } });
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  },
};
