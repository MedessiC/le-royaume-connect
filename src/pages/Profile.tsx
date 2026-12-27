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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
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

      setProfile(profileRecord);
      setTeachings((teachingsData ?? []) as Teaching[]);
      setLoading(false);
    };

    load();
  }, [id, user]);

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

  return (
    <PageCiel cle={profile.id}>
      <header className="mil-large mil-tete-page mil-profil" data-heure="nuit">
        <UserAvatar src={profile.avatar_url} name={profile.full_name || "Membre"} className="h-28 w-28" />
        <div>
          <h1>{profile.full_name || "Membre"} <GoldBadge hasGoldBadge={profile.has_gold_badge ?? false} /></h1>
          <p>
            {[profile.country, profile.created_at && `membre depuis ${new Date(profile.created_at).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`].filter(Boolean).join(", ")}
          </p>
          {profile.bio && <p className="mil-bio">{profile.bio}</p>}
        </div>
      </header>
      <div className="mil-large mil-mois-liste" data-heure="nuit">
        {teachings.length > 0 && (
          <section>
            <h2>Ses enseignements</h2>
            <ul>{teachings.map((t) => <RangEnseignement key={t.id} {...t} />)}</ul>
          </section>
        )}
      </div>
    </PageCiel>
  );
};

export default Profile;
