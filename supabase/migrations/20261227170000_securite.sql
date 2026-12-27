-- ============================================================
-- Sécurité du site Le Règne Millénaire
-- À coller en entier dans Supabase > SQL Editor > Run.
-- Peut être relancé sans danger. Ne supprime aucune donnée.
-- À lancer APRÈS la mise en ligne du site (sinon le téléphone n'apparaît plus dans « Mon compte »).
-- ============================================================
BEGIN;

-- 1. Les téléphones et préférences des membres ne sont plus lisibles par les autres.
REVOKE SELECT ON public.profiles FROM PUBLIC, anon, authenticated;
DO $$
DECLARE publiques text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ') INTO publiques
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'profiles'
    AND column_name IN ('id','full_name','avatar_url','country','bio','created_at','updated_at','has_gold_badge','followers_count','following_count');
  EXECUTE format('GRANT SELECT (%s) ON public.profiles TO anon, authenticated', publiques);
END $$;

CREATE OR REPLACE FUNCTION public.mon_telephone()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT phone FROM public.profiles WHERE id = auth.uid() $$;
REVOKE ALL ON FUNCTION public.mon_telephone() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mon_telephone() TO authenticated;

-- 2. Un membre ne peut plus se donner le badge doré ni gonfler ses abonnés.
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM PUBLIC, anon, authenticated;
DO $$
DECLARE modifiables text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ') INTO modifiables
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'profiles'
    AND column_name IN ('full_name','avatar_url','country','bio','phone','notif_news','notif_reply');
  EXECUTE format('GRANT UPDATE (%s) ON public.profiles TO authenticated', modifiables);
  EXECUTE format('GRANT INSERT (id, %s) ON public.profiles TO authenticated', modifiables);
END $$;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- 3. La liste e-mail de la newsletter n'est lisible que par les administrateurs.
DROP POLICY IF EXISTS "Public read for active subscribers count" ON public.newsletter_subscribers;
REVOKE ALL ON public.newsletter_subscribers FROM anon;
GRANT INSERT (email) ON public.newsletter_subscribers TO anon;

-- 4. Les pop-ups du site : réservés aux vrais administrateurs.
--    Avant, il suffisait d'une adresse e-mail contenant « admin ».
DROP POLICY IF EXISTS "Only admin can manage popups" ON public.popups;
CREATE POLICY "Only admin can manage popups" ON public.popups
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Les notifications ne viennent que de la base : personne ne peut en fabriquer une fausse.
DROP POLICY IF EXISTS "Authenticated users can insert notifications for actors" ON public.notifications;
DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notifications;
DO $$
DECLARE f record;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'public' AND p.proname = 'create_notification'
  LOOP EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig); END LOOP;
END $$;

-- 6. Les compteurs d'abonnés sont tenus par la base, pas par le membre.
DO $$ BEGIN
  IF to_regprocedure('public.update_follow_counts()') IS NOT NULL THEN
    ALTER FUNCTION public.update_follow_counts() SECURITY DEFINER SET search_path = public;
  END IF;
END $$;

-- 7. La salle d'appel : un membre peut l'ouvrir et la fermer, pas la renommer ni la transformer.
CREATE OR REPLACE FUNCTION public.proteger_salle() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    IF NEW.id IS DISTINCT FROM OLD.id OR NEW.name IS DISTINCT FROM OLD.name OR NEW.title IS DISTINCT FROM OLD.title OR NEW.type IS DISTINCT FROM OLD.type
       OR (NEW.host_id IS DISTINCT FROM OLD.host_id AND NEW.host_id IS DISTINCT FROM auth.uid()) THEN
      RAISE EXCEPTION 'Modification réservée aux administrateurs';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DO $$ BEGIN
  IF to_regclass('public.community_rooms') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS proteger_salle ON public.community_rooms;
    CREATE TRIGGER proteger_salle BEFORE UPDATE ON public.community_rooms FOR EACH ROW EXECUTE FUNCTION public.proteger_salle();
  END IF;
END $$;

-- 8. Les signalements : les administrateurs peuvent enfin les voir et les traiter.
DO $$ BEGIN
  IF to_regclass('public.reports') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Allow users view own reports" ON public.reports;
    CREATE POLICY "Allow users view own reports" ON public.reports FOR SELECT TO authenticated
      USING (auth.uid() = reporter_id OR public.has_role(auth.uid(), 'admin'));
    DROP POLICY IF EXISTS "Allow admins update reports" ON public.reports;
    CREATE POLICY "Allow admins update reports" ON public.reports FOR UPDATE TO authenticated
      USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;

-- 9. Photos rangées dans Supabase : chacun ne touche qu'aux siennes.
DROP POLICY IF EXISTS "Allow authenticated update own avatars" ON storage.objects;
CREATE POLICY "Allow authenticated update own avatars" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND owner_id = auth.uid()::text) WITH CHECK (bucket_id = 'avatars' AND owner_id = auth.uid()::text);
DROP POLICY IF EXISTS "Allow authenticated delete own avatars" ON storage.objects;
CREATE POLICY "Allow authenticated delete own avatars" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND owner_id = auth.uid()::text);

-- 10. Vider ou détourner une table entière n'est jamais nécessaire depuis le site.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

COMMIT;
NOTIFY pgrst, 'reload schema';

-- Contrôle : les trois valeurs doivent être « false ».
SELECT has_column_privilege('anon', 'public.profiles', 'phone', 'SELECT')            AS telephones_lisibles,
       has_table_privilege('anon', 'public.newsletter_subscribers', 'SELECT')        AS emails_lisibles,
       has_column_privilege('authenticated', 'public.profiles', 'has_gold_badge', 'UPDATE') AS badge_modifiable;
