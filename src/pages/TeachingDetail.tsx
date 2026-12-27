import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Chargement from "@/components/millenium/Chargement";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommentsSection from "@/components/CommentsSection";
import TeachingSEO from "@/components/TeachingSEO";
import ShareButton from "@/components/ShareButton";
import SaveButton from "@/components/SaveButton";
import { getTeachingPath } from "@/lib/teachingUrl";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { FileDown, Heart, Pause, Play } from "lucide-react";
import VideoPlayer from "@/components/VideoPlayer";
import Miniature from "@/components/millenium/Miniature";
import TexteAjuste from "@/components/millenium/TexteAjuste";
import useHeure from "@/hooks/useHeure";
import useLectureVocale from "@/hooks/useLectureVocale";
import { aDuTexte, enTete, enTexte, lieuEtDate, titreLisible } from "@/lib/couverture";

type Profile = { id: string; full_name: string | null; avatar_url?: string | null; has_gold_badge?: boolean };

type TeachingComment = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  parent_id?: string | null;
  author?: Profile | null;
  likes_count?: number;
  liked_by_me?: boolean;
};

type ReplyTo = { id: string; name: string } | null;

type Teaching = {
  id: string;
  slug: string | null;
  title: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  video_url: string | null;
  video_thumbnail_url?: string | null;
  audio_url: string | null;
  country: string | null;
  author_id: string | null;
  author?: Profile | null;
  isAuthorAdmin?: boolean;
  created_at: string;
  categories?: { name: string; slug: string } | null;
};

const sanitizeHtml = (html: string) =>
  html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "");

/** Découpe le texte en blocs, pour que l'heure du ciel suive la lecture. */
const enBlocs = (contenu: string): string[] => {
  if (!/<[a-z][\s\S]*>/i.test(contenu)) {
    return contenu.split(/\n+/).filter((l) => l.trim()).map((l) => `<p>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`);
  }
  const corps = new DOMParser().parseFromString(sanitizeHtml(contenu), "text/html").body;
  return Array.from(corps.childNodes)
    .map((n) => (n instanceof Element ? n.outerHTML : n.textContent?.trim() ? `<p>${n.textContent}</p>` : ""))
    .filter((html) => html && !/^<p[^>]*>\s*(<br[^>]*>)?\s*<\/p>$/i.test(html));
};

const TeachingDetail = () => {
  const { id: slugOrId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { playTrack, currentTrack, isPlaying, togglePlay } = useAudioPlayer();
  const [teaching, setTeaching] = useState<Teaching | null>(null);
  const [loading, setLoading] = useState(true);
  const [related, setRelated] = useState<Array<{
    id: string;
    slug: string | null;
    title: string;
    excerpt: string | null;
    cover_image_url: string | null;
    video_url?: string | null;
    video_thumbnail_url?: string | null;
    country: string | null;
    author_id: string | null;
    created_at: string;
    author?: Profile | null;
    category_name?: string;
    is_admin?: boolean;
  }>>([]);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [comments, setComments] = useState<TeachingComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<ReplyTo>(null);
  const [replyText, setReplyText] = useState("");
  const [gros, setGros] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const [collections, setCollections] = useState<Array<{ id: string; name: string }>>([]);
  const [savedCollectionIds, setSavedCollectionIds] = useState<string[]>([]);

  useEffect(() => {
    if (!slugOrId) return;
    setLoading(true);

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);
    let query = supabase
      .from("teachings")
      .select("id, slug, title, excerpt, content, cover_image_url, video_url, video_thumbnail_url, audio_url, country, author_id, created_at, category_id");

    if (isUuid) {
      query = query.or(`id.eq.${slugOrId},slug.eq.${slugOrId}`);
    } else {
      query = query.eq("slug", slugOrId);
    }

    query
      .eq("published", true)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (!data) {
          setTeaching(null);
          setLoading(false);
          return;
        }

        if (data.slug && data.slug !== slugOrId) {
          navigate(`${getTeachingPath(data)}${window.location.hash}`, { replace: true });
        }

        const categoryRes = data.category_id
          ? await supabase.from("categories").select("name, slug").eq("id", data.category_id).maybeSingle()
          : { data: null };

        const [authorRes, roleRes, commentsRes, likesRes] = await Promise.all([
          data.author_id
            ? supabase.from("profiles").select("id, full_name, avatar_url, has_gold_badge").eq("id", data.author_id).maybeSingle()
            : Promise.resolve({ data: null }),
          data.author_id
            ? supabase.from("user_roles").select("user_id").eq("role", "admin").eq("user_id", data.author_id).maybeSingle()
            : Promise.resolve({ data: null }),
          supabase
            .from("teaching_comments")
            .select("id, content, created_at, user_id, parent_id")
            .eq("teaching_id", data.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("teaching_likes")
            .select("user_id")
            .eq("teaching_id", data.id),
        ]);

        if (commentsRes.error) {
          console.error("Failed to load teaching comments", commentsRes.error);
        }
        if (likesRes.error) {
          console.error("Failed to load teaching likes", likesRes.error);
        }

        const commentAuthors: Record<string, Profile> = {};
        if (commentsRes.data?.length) {
          const authorIds = Array.from(new Set(commentsRes.data.map((comment) => comment.user_id)));
          const profilesRes = await supabase.from("profiles").select("id, full_name, avatar_url, has_gold_badge").in("id", authorIds);
          if (profilesRes.data) {
            profilesRes.data.forEach((profile) => {
              commentAuthors[profile.id] = profile;
            });
          }
        }

        const commentIds = commentsRes.data?.map((comment) => comment.id) ?? [];
        const commentLikesRes = commentIds.length
          ? await supabase
              .from("teaching_comment_likes")
              .select("comment_id, user_id")
              .in("comment_id", commentIds)
          : { data: [] };

        const commentLikeCounts = new Map<string, number>();
        const commentLikedByMe = new Set<string>();
        if (commentLikesRes.data) {
          commentLikesRes.data.forEach((like) => {
            commentLikeCounts.set(like.comment_id, (commentLikeCounts.get(like.comment_id) ?? 0) + 1);
            if (user?.id && like.user_id === user.id) {
              commentLikedByMe.add(like.comment_id);
            }
          });
        }

        setTeaching({
          ...data,
          author: authorRes.data || null,
          isAuthorAdmin: !!roleRes.data,
          categories: categoryRes.data ? { name: categoryRes.data.name, slug: categoryRes.data.slug } : null,
        });

        setComments(
          (commentsRes.data ?? []).map((comment) => ({
            ...comment,
            author: commentAuthors[comment.user_id] ?? null,
            likes_count: commentLikeCounts.get(comment.id) ?? 0,
            liked_by_me: commentLikedByMe.has(comment.id),
          })),
        );
        setLikesCount(likesRes.data?.length ?? 0);
        setIsLiked(!!likesRes.data?.find((like) => like.user_id === user?.id));
        setLoading(false);

        document.title = `${data.title} – MILLENIUM`;
        supabase
          .from("teachings")
          .select("id, slug, title, excerpt, cover_image_url, video_url, video_thumbnail_url, country, author_id, created_at, category_id")
          .eq("published", true)
          .neq("id", data.id)
          .order("created_at", { ascending: false })
          .limit(3)
          .then(async ({ data: rel }) => {
            if (!rel) return;

            const authorIds = Array.from(new Set(rel.map((r: any) => r.author_id).filter(Boolean)));
            const categoryIds = Array.from(new Set(rel.map((r: any) => r.category_id).filter(Boolean)));

            let authorMap: Record<string, Profile> = {};
            let adminIds = new Set<string>();
            let categoryMap: Record<string, string> = {};

            if (authorIds.length) {
              const [profilesRes, rolesRes] = await Promise.all([
                supabase.from("profiles").select("id, full_name, avatar_url").in("id", authorIds),
                supabase.from("user_roles").select("user_id").eq("role", "admin").in("user_id", authorIds),
              ]);

              if (profilesRes.data) {
                authorMap = Object.fromEntries(profilesRes.data.map((p) => [p.id, p]));
              }
              if (rolesRes.data) {
                rolesRes.data.forEach((role) => adminIds.add(role.user_id));
              }
            }

            if (categoryIds.length) {
              const categoriesRes = await supabase.from("categories").select("id, name").in("id", categoryIds);
              if (categoriesRes.data) {
                categoryMap = Object.fromEntries(categoriesRes.data.map((c) => [c.id, c.name]));
              }
            }

            const enrichedRel = rel.map((r: any) => ({
              ...r,
              author: authorMap[r.author_id] || null,
              category_name: categoryMap[r.category_id] || undefined,
              is_admin: adminIds.has(r.author_id),
            }));

            setRelated(enrichedRel);
          });
      });
  }, [slugOrId, user]);

  useEffect(() => {
    const loadCollections = async () => {
      if (!user || !teaching?.id) {
        setCollections([]);
        setSavedCollectionIds([]);
        return;
      }

      const { data: collectionsData, error: collectionsError } = await supabase
        .from("teaching_collections")
        .select("id, name")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (collectionsError) {
        console.error("Failed to load collections", collectionsError);
        return;
      }

      setCollections(collectionsData ?? []);
      if (!collectionsData?.length) {
        setSavedCollectionIds([]);
        return;
      }

      const { data: itemData, error: itemError } = await supabase
        .from("teaching_collection_items")
        .select("collection_id")
        .eq("teaching_id", teaching.id)
        .in("collection_id", collectionsData.map((collection) => collection.id));

      if (itemError) {
        console.error("Failed to load saved teaching collections", itemError);
        setSavedCollectionIds([]);
        return;
      }

      setSavedCollectionIds(itemData?.map((item) => item.collection_id) ?? []);
    };

    loadCollections();
  }, [user, teaching?.id]);

  const handleToggleCollection = async (collectionId: string) => {
    if (!user || !teaching) return;

    const alreadySaved = savedCollectionIds.includes(collectionId);
    if (alreadySaved) {
      const { error } = await supabase
        .from("teaching_collection_items")
        .delete()
        .eq("collection_id", collectionId)
        .eq("teaching_id", teaching.id);
      if (!error) {
        setSavedCollectionIds((current) => current.filter((id) => id !== collectionId));
      }
      return;
    }

    const { error } = await supabase
      .from("teaching_collection_items")
      .insert({ collection_id: collectionId, teaching_id: teaching.id });
    if (!error) {
      setSavedCollectionIds((current) => [...current, collectionId]);
    }
  };

  const handleToggleLike = async () => {
    if (!user || !teaching) return;

    if (isLiked) {
      const { error } = await supabase
        .from("teaching_likes")
        .delete()
        .eq("teaching_id", teaching.id)
        .eq("user_id", user.id);
      if (!error) {
        setIsLiked(false);
        setLikesCount((count) => Math.max(count - 1, 0));
      }
      return;
    }

    const { error } = await supabase.from("teaching_likes").insert({ teaching_id: teaching.id, user_id: user.id });
    if (!error) {
      setIsLiked(true);
      setLikesCount((count) => count + 1);
    }
  };

  useEffect(() => {
    if (!teaching || window.location.hash !== "#comments") return;

    const timer = window.setTimeout(() => {
      document.getElementById("comments")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);

    return () => window.clearTimeout(timer);
  }, [teaching]);

  const handleSendComment = async () => {
    if (!user || !teaching || !commentText.trim()) return;

    const content = commentText.trim();
    const { data, error } = await supabase
      .from("teaching_comments")
      .insert({
        teaching_id: teaching.id,
        user_id: user.id,
        content,
      })
      .select("id, content, created_at, user_id, parent_id")
      .single();

    if (!error && data) {
      setComments((current) => [
        ...current,
        {
          ...data,
          author: {
            id: user.id,
            full_name: profile?.full_name ?? user.user_metadata?.full_name ?? null,
            avatar_url: profile?.avatar_url ?? null,
          },
          likes_count: 0,
          liked_by_me: false,
        },
      ]);
      setCommentText("");
      setLikesCount((count) => count);
    }
  };

  const handleSendReply = async () => {
    if (!user || !teaching || !replyTo || !replyText.trim()) return;

    const content = replyText.trim();
    const { data, error } = await supabase
      .from("teaching_comments")
      .insert({
        teaching_id: teaching.id,
        user_id: user.id,
        content,
        parent_id: replyTo.id,
      })
      .select("id, content, created_at, user_id, parent_id")
      .single();

    if (!error && data) {
      setComments((current) => [
        ...current,
        {
          ...data,
          author: {
            id: user.id,
            full_name: profile?.full_name ?? user.user_metadata?.full_name ?? null,
            avatar_url: profile?.avatar_url ?? null,
          },
          likes_count: 0,
          liked_by_me: false,
        },
      ]);
      setReplyText("");
      setReplyTo(null);
    }
  };

  const handleToggleCommentLike = async (commentId: string) => {
    if (!user) return;

    const comment = comments.find((c) => c.id === commentId);
    if (!comment) return;

    if (comment.liked_by_me) {
      const { error } = await supabase
        .from("teaching_comment_likes")
        .delete()
        .eq("comment_id", commentId)
        .eq("user_id", user.id);
      if (!error) {
        setComments((current) =>
          current.map((c) =>
            c.id === commentId
              ? {
                  ...c,
                  liked_by_me: false,
                  likes_count: Math.max((c.likes_count ?? 1) - 1, 0),
                }
              : c,
          ),
        );
      }
      return;
    }

    const { error } = await supabase
      .from("teaching_comment_likes")
      .insert({ comment_id: commentId, user_id: user.id });
    if (!error) {
      setComments((current) =>
        current.map((c) =>
          c.id === commentId
            ? {
                ...c,
                liked_by_me: true,
                likes_count: (c.likes_count ?? 0) + 1,
              }
            : c,
        ),
      );
    }
  };

  const avecTexte = aDuTexte(teaching?.content);
  const texte = useMemo(() => (avecTexte ? enTexte(teaching!.content) : ""), [avecTexte, teaching]);
  const morceaux = useMemo(() => (avecTexte ? enBlocs(teaching!.content) : []), [avecTexte, teaching]);
  const voix = useLectureVocale(texte);
  const peutEcouter = !!teaching?.audio_url || (avecTexte && voix.possible);
  useHeure(page, teaching?.id);

  // ── Chargement, puis introuvable ──────────────────────────────────
  if (loading || !teaching) {
    return (
      <div className="mil" data-ciel="nuit">
        <Navbar surCiel />
        <main className="mil-lecture mil-tete" aria-busy={loading}>
          {loading ? (
            <Chargement page quoi="Chargement de l’enseignement" />
          ) : (
            <>
              <h1 className="font-display text-4xl font-extrabold ">Cet enseignement n’existe pas, ou plus.</h1>
              <Link className="mil-bouton mil-plein mt-8" to="/feed">Voir les enseignements</Link>
            </>
          )}
        </main>
      </div>
    );
  }

  const grand = enTete(teaching.title);
  const sousTitre = titreLisible(teaching.title).replace(`${grand}, versets`, "Versets");
  const donne = lieuEtDate(teaching.excerpt);
  const enLecture = teaching.audio_url ? currentTrack?.id === teaching.id && isPlaying : voix.etat === "lecture";
  const date = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const ecouter = () => {
    if (!teaching.audio_url) return voix.basculer();
    if (currentTrack?.id === teaching.id) return togglePlay();
    playTrack({
      id: teaching.id,
      slug: teaching.slug,
      title: titreLisible(teaching.title),
      authorName: "@leregnemillenaire",
      audioUrl: teaching.audio_url,
      coverUrl: teaching.cover_image_url,
      country: teaching.country,
    });
  };

  // ── Reading time estimate ─────────────────────────────────────────
  const readingTime = Math.max(1, Math.ceil(teaching.content.replace(/<[^>]+>/g, "").split(/\s+/).length / 200));

  // ── PDF Export ────────────────────────────────────────────────────
  const handleExportPdf = () => {
    const printStyle = document.createElement("style");
    printStyle.id = "pdf-print-style";
    printStyle.textContent = `
      @media print {
        body > *:not(#pdf-print-content) { display: none !important; }
        #pdf-print-content { display: block !important; }
        @page { margin: 2cm; }
      }
      #pdf-print-content {
        display: none;
        font-family: 'Georgia', serif;
        line-height: 1.8;
        color: #1e293b;
        max-width: 800px;
        margin: 0 auto;
      }
      #pdf-print-content h1 { font-size: 2em; font-weight: 800; margin-bottom: 0.5em; color: #0f172a; }
      #pdf-print-content .pdf-meta { font-size: 0.85em; color: #64748b; border-bottom: 2px solid #d4af37; padding-bottom: 0.75em; margin-bottom: 1.5em; }
      #pdf-print-content .pdf-excerpt { font-style: italic; border-left: 4px solid #d4af37; padding-left: 1em; color: #475569; margin-bottom: 1.5em; font-size: 1.05em; }
      #pdf-print-content p { margin-bottom: 1em; }
      #pdf-print-content h2, #pdf-print-content h3 { font-weight: 700; margin: 1.5em 0 0.5em; color: #0f172a; }
      #pdf-print-content .pdf-footer { margin-top: 2em; padding-top: 1em; border-top: 1px solid #e2e8f0; font-size: 0.8em; color: #94a3b8; text-align: center; }
    `;
    document.head.appendChild(printStyle);

    let printDiv = document.getElementById("pdf-print-content");
    if (!printDiv) {
      printDiv = document.createElement("div");
      printDiv.id = "pdf-print-content";
      document.body.appendChild(printDiv);
    }
    const date = new Date(teaching.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    printDiv.innerHTML = `
      <h1>${teaching.title}</h1>
      <div class="pdf-meta">
        <strong>@leregnemillenaire</strong> &nbsp;·&nbsp; ${teaching.categories?.name ?? "Enseignement"} &nbsp;·&nbsp; ${date} &nbsp;·&nbsp; ${readingTime} min de lecture
      </div>
      ${teaching.excerpt ? `<div class="pdf-excerpt">${teaching.excerpt}</div>` : ""}
      <div class="pdf-body">${teaching.content}</div>
      <div class="pdf-footer">Fiche d'Enseignement — Le Règne Millénaire · leregnemillenaire.com</div>
    `;

    window.print();

    setTimeout(() => {
      document.head.removeChild(printStyle);
      if (printDiv && printDiv.parentNode) {
        printDiv.parentNode.removeChild(printDiv);
      }
    }, 1000);
  };

  return (
    <div>
      <TeachingSEO
        title={teaching.title}
        description={teaching.excerpt || teaching.content.substring(0, 160)}
        path={getTeachingPath(teaching)}
        image={teaching.cover_image_url || undefined}
        keywords={[teaching.categories?.name, teaching.country].filter(Boolean) as string[]}
        author={{ name: "Le Règne Millénaire", id: "official" }}
        publishedDate={teaching.created_at}
        modifiedDate={teaching.created_at}
        content={teaching.content}
        categoryName={teaching.categories?.name}
        country={teaching.country || undefined}
        videoUrl={teaching.video_url || undefined}
      />

      <div className="mil" ref={page} data-ciel="nuit">
        <Navbar surCiel sansOnglets={peutEcouter} />

        <main>
          <header className="mil-lecture mil-tete" data-heure="nuit">
            <TexteAjuste as="h1" haut={104}>{grand}</TexteAjuste>
            <p>{sousTitre}</p>
            <p className="mil-ou">
              {donne ? `${donne.lieu}, ${date(donne.date)}` : date(new Date(teaching.created_at))}
              {avecTexte ? `. ${readingTime} min de lecture.` : ""}
            </p>
            {teaching.video_url && (
              <div className="mil-video">
                <VideoPlayer src={teaching.video_url} title={teaching.title} poster={teaching.video_thumbnail_url ?? teaching.cover_image_url} framed={false} />
              </div>
            )}
            {!donne && teaching.excerpt && <p className="mil-chapeau">{teaching.excerpt}</p>}
          </header>

          {avecTexte && (
            <article id="lire" className={`mil-lecture mil-texte ${gros ? "gros" : ""}`}>
              {morceaux.map((html, i) => (
                <div
                  key={i}
                  data-heure={i / morceaux.length < 0.34 ? "nuit" : i / morceaux.length < 0.6 ? "aube" : "jour"}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ))}
            </article>
          )}

          <div className="mil-lecture mil-actions" data-heure={avecTexte ? "jour" : "aube"}>
            {avecTexte && <button type="button" className="mil-aa" onClick={() => setGros((g) => !g)} aria-pressed={gros} aria-label="Agrandir le texte">Aa</button>}
            <button type="button" onClick={() => (user ? handleToggleLike() : navigate("/auth"))} aria-pressed={isLiked}>
              <Heart className={isLiked ? "fill-current" : ""} />{likesCount > 0 ? `${likesCount} j’aime` : "J’aime"}
            </button>
            {avecTexte && <button type="button" onClick={handleExportPdf}><FileDown />Fiche PDF</button>}
            <SaveButton
              teachingId={teaching.id}
              teachingTitle={teaching.title}
              size="md"
              isSaved={savedCollectionIds.length > 0}
              savedCollectionIds={savedCollectionIds}
              collections={collections}
              onToggleCollection={handleToggleCollection}
            />
            <ShareButton
              title={titreLisible(teaching.title)}
              description={teaching.excerpt || enTexte(teaching.content).substring(0, 160)}
              url={getTeachingPath(teaching)}
              size="md"
            />
          </div>

          {related.length > 0 && (
            <section className="mil-lecture mil-apres" data-heure="jour">
              <h2>Continuer</h2>
              <div className="mil-rang">
                {related.map((r) => (
                  <Link key={r.id} to={getTeachingPath(r)}>
                    <Miniature fiche={r} />
                    <span>{titreLisible(r.title)}</span>
                    <small>{(lieuEtDate(r.excerpt)?.date ?? new Date(r.created_at)).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</small>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div id="comments" className="mil-lecture mil-questions mil-clair" data-heure="jour">
            <CommentsSection
              comments={comments}
              commentText={commentText}
              onCommentChange={setCommentText}
              onPublishComment={handleSendComment}
              isPublishingComment={false}
              user={user}
              likesCount={likesCount}
              isLiked={isLiked}
              onToggleLike={handleToggleLike}
              onReply={(commentId, authorName) => {
                setReplyTo({ id: commentId, name: authorName });
                setReplyText("");
              }}
              onToggleCommentLike={handleToggleCommentLike}
              replyingTo={replyTo}
              replyText={replyText}
              onReplyChange={setReplyText}
              onPublishReply={handleSendReply}
              isPublishingReply={false}
              onCancelReply={() => {
                setReplyTo(null);
                setReplyText("");
              }}
            />
          </div>
        </main>

        {peutEcouter && (
          <div className="mil-lecteur" id="ecouter">
            <div>
              <button type="button" onClick={ecouter} aria-label={enLecture ? "Mettre en pause" : "Écouter"}>
                {enLecture ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current" />}
              </button>
              <div className="flex-1">
                <p>Écouter en lisant<span>{teaching.audio_url ? "Audio seul, moins de forfait" : "Lu par la voix de votre téléphone"}</span></p>
                {!teaching.audio_url && <i><u style={{ width: `${voix.avance * 100}%` }} /></i>}
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default TeachingDetail;
