-- =====================================================================
-- Discographie du Roi (ZOVIZO) — Table, index, RLS, RPC & permissions
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.discography_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE,
  artist_name TEXT NOT NULL DEFAULT 'ZOVIZO',
  release_type TEXT NOT NULL DEFAULT 'single' CHECK (release_type IN ('single', 'ep', 'album', 'cantique', 'hymne')),
  album_name TEXT,
  track_number INTEGER NOT NULL DEFAULT 1,
  release_year INTEGER,
  duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  theme TEXT,
  description TEXT,
  lyrics TEXT,
  cover_image_url TEXT,
  audio_url TEXT,
  video_url TEXT,
  youtube_url TEXT,
  spotify_url TEXT,
  apple_music_url TEXT,
  audiomack_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  plays_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT discography_tracks_title_length CHECK (char_length(trim(title)) >= 1 AND char_length(title) <= 160)
);

CREATE INDEX IF NOT EXISTS idx_discography_tracks_published_order
  ON public.discography_tracks (is_published, is_featured DESC, order_index ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_discography_tracks_release_type
  ON public.discography_tracks (release_type);

CREATE INDEX IF NOT EXISTS idx_discography_tracks_album_name
  ON public.discography_tracks (album_name);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_discography_tracks_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_discography_tracks_updated_at ON public.discography_tracks;
CREATE TRIGGER trg_discography_tracks_updated_at
  BEFORE UPDATE ON public.discography_tracks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_discography_tracks_updated_at();

-- Enable RLS
ALTER TABLE public.discography_tracks ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Allow anyone to view published discography tracks" ON public.discography_tracks;
CREATE POLICY "Allow anyone to view published discography tracks"
  ON public.discography_tracks
  FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Allow admins to view all discography tracks" ON public.discography_tracks;
CREATE POLICY "Allow admins to view all discography tracks"
  ON public.discography_tracks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Allow admins to insert discography tracks" ON public.discography_tracks;
CREATE POLICY "Allow admins to insert discography tracks"
  ON public.discography_tracks
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Allow admins to update discography tracks" ON public.discography_tracks;
CREATE POLICY "Allow admins to update discography tracks"
  ON public.discography_tracks
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Allow admins to delete discography tracks" ON public.discography_tracks;
CREATE POLICY "Allow admins to delete discography tracks"
  ON public.discography_tracks
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Safe play-counter increment RPC for public listeners
CREATE OR REPLACE FUNCTION public.increment_track_play_count(track_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.discography_tracks
  SET plays_count = COALESCE(plays_count, 0) + 1
  WHERE id = track_id AND is_published = true;
END;
$$;

-- Grants (matching PG15+ schema permissions migration)
GRANT SELECT ON public.discography_tracks TO anon;
GRANT ALL ON public.discography_tracks TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_track_play_count(UUID) TO anon, authenticated;
