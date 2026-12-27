import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Chargement from "@/components/millenium/Chargement";
import UserAvatar from "@/components/UserAvatar";
import PageCiel from "@/components/millenium/PageCiel";
import RangEnseignement from "@/components/millenium/RangEnseignement";
import GoldBadge from "@/components/GoldBadge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type PublicProfile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  country: string | null;
  bio: string | null;
  created_at: string | null;
  has_gold_badge?: boolean;
};

type Teaching = {
  id: string;
  slug: string | null;
  title: string;
  excerpt: string | null;
  cover_image_url: string | null;
  video_url: string | null;
  video_thumbnail_url: string | null;
  created_at: string;
};

const Profile = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [teachings, setTeachings] = useState<Teaching[]>([]);
  const [derniers, setDerniers] = useState<Teaching[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let vivant = true;
    setLoading(true);

    const load = async () => {
      const [{ data: profileData }, { data: teachingsData }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, avatar_url, country, bio, created_at, has_gold_badge")
          .eq("id", id)
          .maybeSingle(),
        supabase
          .from("teachings")
          .select("id, slug, title, excerpt, cover_image_url, video_url, video_thumbnail_url, created_at")
          .eq("published", true)
          .eq("author_id", id)
          .order("created_at", { ascending: false })
          .limit(6),
      ]);

      let profileRecord = profileData ?? null;

      if (!profileRecord && user?.id === id) {
        const fullName = user.user_metadata?.full_name ?? user.user_metadata?.name ?? "";
        const avatarUrl = user.user_metadata?.avatar_url ?? null;
        const insertResult = await supabase.from("profiles").insert({
          id,
          full_name: fullName || null,
          avatar_url: avatarUrl,
          phone: user.user_metadata?.phone_number ?? null,
        }).select("id, full_name, avatar_url, country, bio, created_at, has_gold_badge").maybeSingle();

        profileRecord = insertResult.data ?? null;
      }

      // La plupart des membres n'enseignent pas : leur page propose alors de quoi continuer.
      const recents = teachingsData?.length ? [] : (await supabase
        .from("teachings")
        .select("id, slug, title, excerpt, cover_image_url, video_url, video_thumbnail_url, created_at")
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(3)).data ?? [];
      if (!vivant) return;
      setDerniers(recents as Teaching[]);
      setProfile(profileRecord);
      setTeachings((teachingsData ?? []) as Teaching[]);
      setLoading(false);
    };

    load();
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.id]);

  useEffect(() => {
    document.title = `${profile?.full_name || "Profil"} | Le Règne Millénaire`;
  }, [profile]);

  const moi = user?.id === id;

  if (loading) return <PageCiel><div data-heure="nuit"><Chargement page /></div></PageCiel>;

  if (!profile) {
    return (
      <PageCiel cle="vide">
        <div className="mil-large mil-tete-page mil-vide" data-heure="nuit">
          <h1>Ce profil n’existe pas.</h1>
          <p>Si c’est le vôtre, complétez-le depuis votre compte.</p>
          <Link to="/community" className="mil-bouton mil-plein">Aller à la communauté</Link>
        </div>
      </PageCiel>
    );
  }

  const depuis = profile.created_at && `Membre depuis ${new Date(profile.created_at).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`;
  const liste = teachings.length ? teachings : derniers;

  return (
    <PageCiel cle={profile.id}>
      <header className="mil-profil">
        <div className="mil-large">
          <UserAvatar src={profile.avatar_url} name={profile.full_name || "Membre"} className="h-32 w-32 text-4xl" />
          <h1>{profile.full_name || "Membre"} <GoldBadge hasGoldBadge={profile.has_gold_badge ?? false} /></h1>
          <p>{[profile.country, depuis].filter(Boolean).map((x) => <span key={x as string}>{x}</span>)}</p>
          {profile.bio && <p className="mil-bio">{profile.bio}</p>}
          {moi && !profile.bio && <p className="mil-bio">Ajoutez quelques mots sur vous pour que les autres membres vous connaissent.</p>}
          {moi
            ? <Link to="/account" className="mil-bouton">Modifier mon profil</Link>
            : <Link to="/community" className="mil-bouton">Aller à la communauté</Link>}
        </div>
      </header>
      {liste.length > 0 && (
        <div className="mil-large mil-mois-liste">
          <section>
            <h2>{teachings.length ? "Ses enseignements" : "Les derniers enseignements"}</h2>
            <ul>{liste.map((t) => <RangEnseignement key={t.id} {...t} />)}</ul>
          </section>
        </div>
      )}
    </PageCiel>
  );
};

export default Profile;
