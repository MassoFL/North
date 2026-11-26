-- ===== MUSIC =====
-- Section privée pour documenter la création d'un album :
-- un album contient des chansons, chaque chanson a un fichier audio
-- et des paroles (importées depuis un fichier texte).
-- Tout est privé : seul le propriétaire voit et modifie ses albums.

-- Albums
CREATE TABLE IF NOT EXISTS music_albums (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE music_albums ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can view own albums" ON music_albums
    FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Owner can insert own albums" ON music_albums
    FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owner can update own albums" ON music_albums
    FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owner can delete own albums" ON music_albums
    FOR DELETE USING (auth.uid() = owner_id);

CREATE INDEX IF NOT EXISTS idx_music_albums_owner ON music_albums(owner_id);


-- Chansons
CREATE TABLE IF NOT EXISTS music_songs (
    id BIGSERIAL PRIMARY KEY,
    album_id BIGINT REFERENCES music_albums(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    audio_path TEXT,          -- chemin dans le bucket "music-media"
    audio_name TEXT,          -- nom du fichier d'origine
    lyrics TEXT,              -- contenu du fichier texte des paroles
    lyrics_name TEXT,         -- nom du fichier texte d'origine
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE music_songs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can view own songs" ON music_songs
    FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Owner can insert own songs" ON music_songs
    FOR INSERT WITH CHECK (
        auth.uid() = owner_id
        AND EXISTS (SELECT 1 FROM music_albums a WHERE a.id = album_id AND a.owner_id = auth.uid())
    );
CREATE POLICY "Owner can update own songs" ON music_songs
    FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owner can delete own songs" ON music_songs
    FOR DELETE USING (auth.uid() = owner_id);

CREATE INDEX IF NOT EXISTS idx_music_songs_album ON music_songs(album_id, position);


-- Bucket PRIVÉ pour les fichiers audio (lus via des liens signés temporaires)
INSERT INTO storage.buckets (id, name, public)
VALUES ('music-media', 'music-media', false)
ON CONFLICT (id) DO NOTHING;

-- Chaque utilisateur n'accède qu'à son propre dossier (préfixe = son user id)
DROP POLICY IF EXISTS "Owner read music-media" ON storage.objects;
CREATE POLICY "Owner read music-media" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'music-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Owner upload music-media" ON storage.objects;
CREATE POLICY "Owner upload music-media" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'music-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Owner delete music-media" ON storage.objects;
CREATE POLICY "Owner delete music-media" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'music-media' AND (storage.foldername(name))[1] = auth.uid()::text);
