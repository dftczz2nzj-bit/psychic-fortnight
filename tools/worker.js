// Version 4 : essaie plusieurs modèles d'image (Cloudflare en retire régulièrement).
// Worker Cloudflare pour l'atelier de sprites (à coller dans votre Worker, à la place du worker.js d'origine).
// Réglages requis dans Cloudflare : variable secrète API_KEY + liaison Workers AI nommée AI.
const MODELS = [
  { id: '@cf/bytedance/stable-diffusion-xl-lightning', kind: 'sd' },
  { id: '@cf/black-forest-labs/flux-1-schnell', kind: 'flux' },
  { id: '@cf/leonardo/lucid-origin', kind: 'lucid' },
  { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', kind: 'sd' },
];
const b64ToBytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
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
    const prompt = String(body.prompt).slice(0, 1000);
    const w = inputs.width, h = inputs.height;
    const errors = [];
    for (const m of MODELS) {
      try {
        const args = m.kind === 'sd' ? inputs : m.kind === 'flux' ? { prompt, steps: 6 } : { prompt, width: w, height: h, steps: 20 };
        const out = await env.AI.run(m.id, args);
        let bytes = out;
        if (out && typeof out === 'object' && typeof out.image === 'string') bytes = b64ToBytes(out.image);
        return new Response(bytes, { headers: { 'Content-Type': m.kind === 'sd' ? 'image/png' : 'image/jpeg', 'X-Model': m.id, 'Access-Control-Expose-Headers': 'X-Model', ...CORS } });
      } catch (e) { errors.push(`${m.id.split('/').pop()}: ${String(e && e.message || e).slice(0, 120)}`); }
    }
    return json({ error: errors.join(' | ') }, 500);
  },
};
