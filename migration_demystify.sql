-- ===== DEMYSTIFY =====
-- Section : partir d'une grande question, la découper en sous-questions.
-- Chaque question peut avoir une réponse ET/OU des sous-questions (récursif).
-- Public en lecture seule : tout utilisateur connecté voit tous les arbres,
-- seul le créateur peut modifier le sien.
--
-- Arbre stocké en JSONB. Un nœud : { id, question, answer, children: [ ...nœuds ] }
-- La colonne "tree" contient le nœud racine complet.

CREATE TABLE IF NOT EXISTS demystify (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,                       -- copie de la question racine (pour l'affichage des cartes)
    tree JSONB NOT NULL DEFAULT '{}'::jsonb,   -- nœud racine { id, question, answer, children }
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE demystify ENABLE ROW LEVEL SECURITY;

-- Tout utilisateur connecté peut voir tous les arbres
CREATE POLICY "Authenticated can view demystify" ON demystify
    FOR SELECT USING (auth.role() = 'authenticated');

-- Seul le créateur peut créer / modifier / supprimer son arbre
CREATE POLICY "Owner can insert demystify" ON demystify
    FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owner can update demystify" ON demystify
    FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owner can delete demystify" ON demystify
    FOR DELETE USING (auth.uid() = owner_id);

CREATE INDEX idx_demystify_owner ON demystify(owner_id);
CREATE INDEX idx_demystify_created ON demystify(created_at DESC);
