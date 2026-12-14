// Vercel serverless function — synthèse vocale via ElevenLabs.
// La clé ELEVENLABS_API_KEY reste côté serveur (variable d'environnement Vercel),
// elle n'est jamais exposée au navigateur.
//
// Variables d'environnement :
//   ELEVENLABS_API_KEY   (obligatoire) clé API ElevenLabs
//   ELEVENLABS_VOICE_ID  (optionnel)   voix à utiliser, sinon la voix par défaut ci-dessous
//   TTS_ALLOWED_EMAILS   (optionnel)   emails autorisés, séparés par des virgules.
//                                      Si vide, tout utilisateur connecté peut générer.
//
// Requête : POST { text } avec l'en-tête Authorization: Bearer <jeton Supabase>
// Réponse : audio/mpeg

const SUPABASE_URL = 'https://xfiytwnqkljoqvlqghjq.supabase.co';
// Clé "anon" publique (déjà présente dans script.js), utilisée uniquement pour vérifier le jeton.
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmaXl0d25xa2xqb3F2bHFnaGpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzNzQ5MTIsImV4cCI6MjA3ODk1MDkxMn0.1tRrcRHy3AHIydP6d5PE18T4R6ys4sZTIlW6uDQZIyo';

const DEFAULT_VOICE_ID = 'CwhRBWXzGAHq8TQ4Fs17';
const MODEL_ID = 'eleven_multilingual_v2';
const MAX_CHARS = 2500;

// Vérifie que l'appel vient d'un utilisateur connecté au site (protège les crédits ElevenLabs).
async function getUser(req) {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return null;
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
    });
    if (!r.ok) return null;
    return r.json();
}

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed' });
        return;
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
        res.status(500).json({ error: "La clé ELEVENLABS_API_KEY n'est pas configurée sur le serveur." });
        return;
    }

    try {
        const user = await getUser(req);
        if (!user || !user.id) {
            res.status(401).json({ error: 'Vous devez être connecté pour générer la voix.' });
            return;
        }
        const allowed = (process.env.TTS_ALLOWED_EMAILS || '')
            .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
        if (allowed.length && !allowed.includes(String(user.email || '').toLowerCase())) {
            res.status(403).json({ error: "Votre compte n'est pas autorisé à générer la voix." });
            return;
        }

        const body = (req.body && typeof req.body === 'object')
            ? req.body
            : JSON.parse(req.body || '{}');
        const text = String(body.text || '').trim();
        if (!text) {
            res.status(400).json({ error: 'Texte vide.' });
            return;
        }
        if (text.length > MAX_CHARS) {
            res.status(400).json({ error: `Texte trop long (${text.length} caractères, maximum ${MAX_CHARS}).` });
            return;
        }

        const voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID;
        const r = await fetch(
            `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
            {
                method: 'POST',
                headers: {
                    'xi-api-key': apiKey,
                    'Content-Type': 'application/json',
                    Accept: 'audio/mpeg'
                },
                body: JSON.stringify({ text, model_id: MODEL_ID })
            }
        );

        if (!r.ok) {
            res.status(502).json({ error: 'Erreur ElevenLabs: ' + (await r.text()).slice(0, 500) });
            return;
        }

        const audio = Buffer.from(await r.arrayBuffer());
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).send(audio);
    } catch (e) {
        res.status(500).json({ error: 'Erreur serveur: ' + (e.message || String(e)) });
    }
};
