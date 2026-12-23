import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { useToast } from "@/hooks/use-toast";
import MediaUpload from "@/components/MediaUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type DiscographyTrack,
  type ReleaseType,
  RELEASE_TYPE_OPTIONS,
  formatTrackDuration,
  getReleaseTypeLabel,
  parseDurationToSeconds,
  slugifyTrackTitle,
  toAudioTrack,
} from "@/lib/discography";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Crown,
  Disc3,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Image as ImageIcon,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";

type FormState = {
  title: string;
  artist_name: string;
  release_type: ReleaseType;
  album_name: string;
  track_number: number;
  release_year: string;
  duration_input: string;
  theme: string;
  description: string;
  lyrics: string;
  cover_image_url: string | null;
  audio_url: string | null;
  video_url: string | null;
  youtube_url: string;
  spotify_url: string;
  apple_music_url: string;
  audiomack_url: string;
  is_featured: boolean;
  is_published: boolean;
  order_index: number;
};

const createEmptyForm = (nextOrder = 0): FormState => ({
  title: "",
  artist_name: "ZOVIZO",
  release_type: "single",
  album_name: "",
  track_number: 1,
  release_year: String(new Date().getFullYear()),
  duration_input: "",
  theme: "",
  description: "",
  lyrics: "",
  cover_image_url: null,
  audio_url: null,
  video_url: null,
  youtube_url: "",
  spotify_url: "",
  apple_music_url: "",
  audiomack_url: "",
  is_featured: false,
  is_published: true,
  order_index: nextOrder,
});

const DiscographyAdmin = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { currentTrack, isPlaying, playTrack } = useAudioPlayer();

  const [tracks, setTracks] = useState<DiscographyTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<FormState>(() => createEmptyForm(0));

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const loadTracks = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("discography_tracks")
      .select("*")
      .order("order_index", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      const msg = error.message || "";
      if (
        error.code === "42P01" ||
        error.code === "PGRST205" ||
        msg.includes("discography_tracks")
      ) {
        setSchemaMissing(true);
      } else {
        toast({ title: "Erreur de chargement", description: msg, variant: "destructive" });
      }
      setLoading(false);
      return;
    }

    setSchemaMissing(false);
    setTracks(data ?? []);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  // Auto-detect duration when an audio URL is provided and duration_input is empty
  useEffect(() => {
    if (!isEditorOpen || !form.audio_url || form.duration_input.trim()) return;

    const probe = new Audio();
    probe.preload = "metadata";
    const handleMeta = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        const formatted = formatTrackDuration(Math.round(probe.duration));
        if (formatted !== "—") {
          setForm((prev) => (prev.duration_input.trim() ? prev : { ...prev, duration_input: formatted }));
        }
      }
    };
    probe.addEventListener("loadedmetadata", handleMeta);
    probe.src = form.audio_url;

    return () => {
      probe.removeEventListener("loadedmetadata", handleMeta);
      probe.src = "";
    };
  }, [form.audio_url, form.duration_input, isEditorOpen]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artist_name.toLowerCase().includes(q) ||
        (t.album_name && t.album_name.toLowerCase().includes(q)) ||
        (t.theme && t.theme.toLowerCase().includes(q));
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "published" ? t.is_published : !t.is_published);
      const matchesType = typeFilter === "all" || t.release_type === typeFilter;
      return matchesQuery && matchesStatus && matchesType;
    });
  }, [tracks, query, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    const published = tracks.filter((t) => t.is_published).length;
    const withAudio = tracks.filter((t) => Boolean(t.audio_url)).length;
    const withVideo = tracks.filter((t) => Boolean(t.video_url)).length;
    return { total: tracks.length, published, withAudio, withVideo };
  }, [tracks]);

  const startCreate = () => {
    setEditingId(null);
    setForm(createEmptyForm(tracks.length));
    setIsEditorOpen(true);
  };

  const startEdit = (track: DiscographyTrack) => {
    setEditingId(track.id);
    setForm({
      title: track.title,
      artist_name: track.artist_name || "ZOVIZO",
      release_type: (track.release_type as ReleaseType) || "single",
      album_name: track.album_name || "",
      track_number: track.track_number ?? 1,
      release_year: track.release_year ? String(track.release_year) : "",
      duration_input: track.duration_seconds ? formatTrackDuration(track.duration_seconds) : "",
      theme: track.theme || "",
      description: track.description || "",
      lyrics: track.lyrics || "",
      cover_image_url: track.cover_image_url,
      audio_url: track.audio_url,
      video_url: track.video_url,
      youtube_url: track.youtube_url || "",
      spotify_url: track.spotify_url || "",
      apple_music_url: track.apple_music_url || "",
      audiomack_url: track.audiomack_url || "",
      is_featured: track.is_featured,
      is_published: track.is_published,
      order_index: track.order_index,
    });
    setIsEditorOpen(true);
  };

  const cancelEditor = () => {
    setIsEditorOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      toast({ title: "Titre requis", description: "Veuillez saisir le titre du morceau.", variant: "destructive" });
      return;
    }

    const parsedYear = form.release_year.trim() ? Number.parseInt(form.release_year.trim(), 10) : null;
    if (parsedYear !== null && (Number.isNaN(parsedYear) || parsedYear < 1950 || parsedYear > 2100)) {
      toast({ title: "Année invalide", description: "Saisissez une année valide (ex: 2025).", variant: "destructive" });
      return;
    }

    const parsedDuration = form.duration_input.trim()
      ? parseDurationToSeconds(form.duration_input)
      : null;
    if (form.duration_input.trim() && parsedDuration === null) {
      toast({
        title: "Format de durée invalide",
        description: "Utilisez mm:ss (ex: 04:35) ou le nombre de secondes.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    const baseSlug = slugifyTrackTitle(title) || `titre-${Date.now()}`;
    const existingWithSameSlug = tracks.some(
      (t) => t.slug === baseSlug && t.id !== editingId,
    );
    const slug = existingWithSameSlug
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const payload = {
      title,
      slug: editingId ? undefined : slug,
      artist_name: form.artist_name.trim() || "ZOVIZO",
      release_type: form.release_type,
      album_name: form.album_name.trim() || null,
      track_number: Math.max(1, form.track_number || 1),
      release_year: parsedYear,
      duration_seconds: parsedDuration,
      theme: form.theme.trim() || null,
      description: form.description.trim() || null,
      lyrics: form.lyrics.trim() || null,
      cover_image_url: form.cover_image_url,
      audio_url: form.audio_url,
      video_url: form.video_url,
      youtube_url: form.youtube_url.trim() || null,
      spotify_url: form.spotify_url.trim() || null,
      apple_music_url: form.apple_music_url.trim() || null,
      audiomack_url: form.audiomack_url.trim() || null,
      is_featured: form.is_featured,
      is_published: form.is_published,
      order_index: Math.max(0, form.order_index || 0),
    };

    try {
      if (editingId) {
        const { slug: _omitSlug, ...updatePayload } = payload;
        const { error } = await supabase
          .from("discography_tracks")
          .update(updatePayload)
          .eq("id", editingId);
        if (error) throw error;
        toast({ title: "Titre mis à jour ✓" });
      } else {
        const { error } = await supabase
          .from("discography_tracks")
          .insert({ ...payload, created_by: user?.id ?? null });
        if (error) throw error;
        toast({ title: "Titre ajouté à la discographie ✓" });
      }
      cancelEditor();
      loadTracks();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Impossible de sauvegarder ce titre.";
      toast({
        title: "Erreur lors de l'enregistrement",
        description: message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const togglePublished = async (track: DiscographyTrack) => {
    const { error } = await supabase
      .from("discography_tracks")
      .update({ is_published: !track.is_published })
      .eq("id", track.id);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
      return;
    }
    loadTracks();
  };

  const toggleFeatured = async (track: DiscographyTrack) => {
    const { error } = await supabase
      .from("discography_tracks")
      .update({ is_featured: !track.is_featured })
      .eq("id", track.id);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
      return;
    }
    loadTracks();
  };

  const deleteTrack = async (track: DiscographyTrack) => {
    if (!confirm(`Supprimer définitivement « ${track.title} » ?`)) return;
    const { error } = await supabase.from("discography_tracks").delete().eq("id", track.id);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Titre supprimé" });
    if (editingId === track.id) cancelEditor();
    loadTracks();
  };

  if (loading) {
    return <div className="py-10 text-center text-sm text-muted-foreground">Chargement de la discographie...</div>;
  }

  if (schemaMissing) {
    return (
      <Card className="border-amber-500/40 bg-amber-500/10">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-amber-500">
            <AlertTriangle className="w-5 h-5" />
            Migration SQL requise sur Supabase
          </CardTitle>
          <CardDescription className="text-foreground/80">
            La table <code className="font-mono font-semibold">discography_tracks</code> n'existe pas encore sur votre base Supabase distante.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs sm:text-sm">
          <p>
            Exécutez le fichier{" "}
            <code className="px-1.5 py-0.5 rounded bg-background border border-border font-mono text-xs">
              supabase/migrations/20261223120000_add_discography_tracks.sql
            </code>{" "}
            dans le <strong>SQL Editor</strong> de votre tableau de bord Supabase, puis cliquez sur Actualiser.
          </p>
          <Button size="sm" variant="outline" onClick={loadTracks}>
            Actualiser
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isEditorOpen) {
    return (
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Sticky Action Header */}
        <div className="sticky top-16 md:top-20 z-30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-gold/30 bg-background/95 backdrop-blur-xl shadow-lg">
          <div className="flex items-center gap-3 min-w-0">
            <Button type="button" variant="ghost" size="sm" onClick={cancelEditor} className="gap-1.5 shrink-0">
              <ArrowLeft className="w-4 h-4" /> Retour
            </Button>
            <h2 className="font-display text-sm sm:text-base font-bold truncate">
              {editingId ? "Modifier le titre" : "Ajouter un titre à la Discographie"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-border/60">
            <div className="flex items-center gap-2">
              <Label htmlFor="track-published" className="text-xs font-bold cursor-pointer">
                {form.is_published ? "Publié" : "Brouillon"}
              </Label>
              <Switch
                id="track-published"
                checked={form.is_published}
                onCheckedChange={(val) => setForm({ ...form, is_published: val })}
              />
            </div>

            <div className="flex items-center gap-2">
              <Label htmlFor="track-featured" className="text-xs font-bold cursor-pointer text-gold">
                À la Une
              </Label>
              <Switch
                id="track-featured"
                checked={form.is_featured}
                onCheckedChange={(val) => setForm({ ...form, is_featured: val })}
              />
            </div>

            <Button type="submit" variant="hero" size="sm" disabled={submitting} className="gap-1.5 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? "Enregistrement..." : editingId ? "Mettre à jour" : "Enregistrer"}
            </Button>
          </div>
        </div>

        {/* 1. Informations générales */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-gold">
              1. Informations de l'œuvre
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="track-title" className="text-xs font-bold mb-1.5 block">
                  Titre du chant / morceau *
                </Label>
                <Input
                  id="track-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex: Hymne du Règne Millénaire"
                  className="h-10"
                />
              </div>

              <div>
                <Label htmlFor="track-artist" className="text-xs font-bold mb-1.5 block">
                  Artiste / Interprète
                </Label>
                <Input
                  id="track-artist"
                  value={form.artist_name}
                  onChange={(e) => setForm({ ...form, artist_name: e.target.value })}
                  placeholder="ZOVIZO"
                  className="h-10"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label className="text-xs font-bold mb-1.5 block">Format</Label>
                <Select
                  value={form.release_type}
                  onValueChange={(val) => setForm({ ...form, release_type: val as ReleaseType })}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RELEASE_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="track-album" className="text-xs font-bold mb-1.5 block">
                  Album / Projet (optionnel)
                </Label>
                <Input
                  id="track-album"
                  value={form.album_name}
                  onChange={(e) => setForm({ ...form, album_name: e.target.value })}
                  placeholder="Ex: Chants de Sion"
                  className="h-10"
                />
              </div>

              <div>
                <Label htmlFor="track-year" className="text-xs font-bold mb-1.5 block">
                  Année
                </Label>
                <Input
                  id="track-year"
                  type="number"
                  value={form.release_year}
                  onChange={(e) => setForm({ ...form, release_year: e.target.value })}
                  placeholder="2025"
                  className="h-10"
                />
              </div>

              <div>
                <Label htmlFor="track-duration" className="text-xs font-bold mb-1.5 block">
                  Durée (mm:ss)
                </Label>
                <Input
                  id="track-duration"
                  value={form.duration_input}
                  onChange={(e) => setForm({ ...form, duration_input: e.target.value })}
                  placeholder="Auto ou 04:30"
                  className="h-10"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="track-theme" className="text-xs font-bold mb-1.5 block">
                  Thème / Style
                </Label>
                <Input
                  id="track-theme"
                  value={form.theme}
                  onChange={(e) => setForm({ ...form, theme: e.target.value })}
                  placeholder="Ex: Louange, Prophétique, Unité"
                  className="h-10"
                />
              </div>

              <div>
                <Label htmlFor="track-num" className="text-xs font-bold mb-1.5 block">
                  N° de piste (Album)
                </Label>
                <Input
                  id="track-num"
                  type="number"
                  min={1}
                  value={form.track_number}
                  onChange={(e) =>
                    setForm({ ...form, track_number: Number.parseInt(e.target.value, 10) || 1 })
                  }
                  className="h-10"
                />
              </div>

              <div>
                <Label htmlFor="track-order" className="text-xs font-bold mb-1.5 block">
                  Ordre d'affichage (0 = premier)
                </Label>
                <Input
                  id="track-order"
                  type="number"
                  min={0}
                  value={form.order_index}
                  onChange={(e) =>
                    setForm({ ...form, order_index: Number.parseInt(e.target.value, 10) || 0 })
                  }
                  className="h-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Médias */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-gold">
              2. Médias (Pochette, Audio & Clip Vidéo)
            </CardTitle>
            <CardDescription className="text-xs">
              Téléversez un fichier ou collez directement une URL (Audio MP3/WAV, Image, YouTube ou Bunny).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
              <div>
                <Label className="text-xs font-bold mb-2 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-gold" /> Pochette / Cover
                </Label>
                <MediaUpload
                  accept="image"
                  value={form.cover_image_url}
                  onChange={(url) => setForm({ ...form, cover_image_url: url })}
                  label="Pochette du titre"
                />
              </div>

              <div>
                <Label className="text-xs font-bold mb-2 flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-gold" /> Fichier Audio (MP3 / WAV)
                </Label>
                <MediaUpload
                  accept="audio"
                  value={form.audio_url}
                  onChange={(url) => setForm({ ...form, audio_url: url })}
                  label="Audio du morceau"
                />
              </div>

              <div>
                <Label className="text-xs font-bold mb-2 flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-gold" /> Clip Vidéo (YouTube / Vidéo)
                </Label>
                <MediaUpload
                  accept="video"
                  value={form.video_url}
                  onChange={(url) => setForm({ ...form, video_url: url })}
                  label="Clip vidéo officiel"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Message, Paroles & Plateformes */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-gold">
              3. Message Spirituel, Paroles & Plateformes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="track-desc" className="text-xs font-bold mb-1.5 block">
                Présentation / Message spirituel
              </Label>
              <Textarea
                id="track-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Expliquez le contexte, la révélation ou l'inspiration de ce chant..."
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="track-lyrics" className="text-xs font-bold mb-1.5 block">
                Paroles complètes
              </Label>
              <Textarea
                id="track-lyrics"
                value={form.lyrics}
                onChange={(e) => setForm({ ...form, lyrics: e.target.value })}
                placeholder="[Couplet 1]&#10;...&#10;&#10;[Refrain]&#10;..."
                rows={7}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="link-yt" className="text-xs font-bold mb-1.5 block">
                  Lien YouTube (optionnel)
                </Label>
                <Input
                  id="link-yt"
                  type="url"
                  value={form.youtube_url}
                  onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
                  placeholder="https://youtube.com/..."
                />
              </div>
              <div>
                <Label htmlFor="link-spotify" className="text-xs font-bold mb-1.5 block">
                  Lien Spotify (optionnel)
                </Label>
                <Input
                  id="link-spotify"
                  type="url"
                  value={form.spotify_url}
                  onChange={(e) => setForm({ ...form, spotify_url: e.target.value })}
                  placeholder="https://open.spotify.com/..."
                />
              </div>
              <div>
                <Label htmlFor="link-apple" className="text-xs font-bold mb-1.5 block">
                  Lien Apple Music (optionnel)
                </Label>
                <Input
                  id="link-apple"
                  type="url"
                  value={form.apple_music_url}
                  onChange={(e) => setForm({ ...form, apple_music_url: e.target.value })}
                  placeholder="https://music.apple.com/..."
                />
              </div>
              <div>
                <Label htmlFor="link-audiomack" className="text-xs font-bold mb-1.5 block">
                  Lien Audiomack (optionnel)
                </Label>
                <Input
                  id="link-audiomack"
                  type="url"
                  value={form.audiomack_url}
                  onChange={(e) => setForm({ ...form, audiomack_url: e.target.value })}
                  placeholder="https://audiomack.com/..."
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header + CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
            <Crown className="w-5 h-5 text-gold" />
            <span>Gestion de la Discographie</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ajoutez, ordonnez et publiez les musiques, clips et paroles du Roi ZOVIZO.
          </p>
        </div>

        <Button variant="hero" size="sm" onClick={startCreate} className="gap-2 font-bold self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Ajouter un titre
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border-gold/20 bg-card/60">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-display text-2xl font-bold">{stats.total}</div>
              <div className="text-xs text-muted-foreground">Titres au total</div>
            </div>
            <Disc3 className="w-6 h-6 text-gold opacity-80" />
          </CardContent>
        </Card>
        <Card className="border-gold/20 bg-card/60">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-display text-2xl font-bold">{stats.published}</div>
              <div className="text-xs text-muted-foreground">Publiés</div>
            </div>
            <Eye className="w-6 h-6 text-emerald-400 opacity-80" />
          </CardContent>
        </Card>
        <Card className="border-gold/20 bg-card/60">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-display text-2xl font-bold">{stats.withAudio}</div>
              <div className="text-xs text-muted-foreground">Avec audio</div>
            </div>
            <Headphones className="w-6 h-6 text-gold opacity-80" />
          </CardContent>
        </Card>
        <Card className="border-gold/20 bg-card/60">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-display text-2xl font-bold">{stats.withVideo}</div>
              <div className="text-xs text-muted-foreground">Avec clip vidéo</div>
            </div>
            <Video className="w-6 h-6 text-red-400 opacity-80" />
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-border/70 p-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par titre, album, thème..."
              className="pl-9 h-10"
            />
          </div>

          <div className="flex gap-2">
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as "all" | "published" | "draft")}
            >
              <SelectTrigger className="w-[140px] h-10 text-xs">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous statuts</SelectItem>
                <SelectItem value="published">Publiés</SelectItem>
                <SelectItem value="draft">Brouillons</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[140px] h-10 text-xs">
                <SelectValue placeholder="Format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous formats</SelectItem>
                {RELEASE_TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Tracks List */}
      {filteredTracks.length === 0 ? (
        <Card className="p-8 text-center border-dashed space-y-3">
          <Music className="w-10 h-10 text-muted-foreground mx-auto opacity-50" />
          <div>
            <p className="text-sm font-bold text-foreground">Aucun titre trouvé</p>
            <p className="text-xs text-muted-foreground mt-1">
              Ajoutez votre première composition ou ajustez les filtres.
            </p>
          </div>
          <Button size="sm" variant="hero" onClick={startCreate} className="gap-1.5 font-bold">
            <Plus className="w-4 h-4" /> Ajouter un titre
          </Button>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filteredTracks.map((track) => {
            const isTrackPlaying = currentTrack?.id === track.id && isPlaying;
            return (
              <Card
                key={track.id}
                className="border-border/80 hover:border-gold/30 transition-all"
              >
                <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    {/* Cover + Preview Play */}
                    <button
                      type="button"
                      disabled={!track.audio_url}
                      onClick={() => track.audio_url && playTrack(toAudioTrack(track))}
                      aria-label={isTrackPlaying ? "Pause" : "Écouter"}
                      className="relative w-14 h-14 rounded-xl overflow-hidden border border-border bg-muted flex items-center justify-center shrink-0 group disabled:cursor-default"
                    >
                      {track.cover_image_url ? (
                        <img
                          src={track.cover_image_url}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Music className="w-6 h-6 text-gold" />
                      )}
                      {track.audio_url && (
                        <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-white opacity-85 group-hover:opacity-100">
                          {isTrackPlaying ? (
                            <Pause className="w-5 h-5 fill-current text-gold" />
                          ) : (
                            <Play className="w-5 h-5 fill-current text-gold ml-0.5" />
                          )}
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {track.is_published ? (
                          <Badge className="gap-1 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <Eye className="w-3 h-3" /> Publié
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="gap-1 bg-amber-500/15 text-amber-400 border border-amber-500/30">
                            <EyeOff className="w-3 h-3" /> Brouillon
                          </Badge>
                        )}

                        {track.is_featured && (
                          <Badge variant="outline" className="border-gold/40 text-gold bg-gold/10 gap-1">
                            <Sparkles className="w-3 h-3" /> À la Une
                          </Badge>
                        )}

                        <Badge variant="outline" className="text-xs">
                          {getReleaseTypeLabel(track.release_type)}
                        </Badge>

                        {track.audio_url && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Headphones className="w-3 h-3 text-gold" /> Audio
                          </span>
                        )}
                        {track.video_url && (
                          <span className="text-xs text-red-400 flex items-center gap-1">
                            <Video className="w-3 h-3" /> Clip
                          </span>
                        )}
                        {track.lyrics && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <FileText className="w-3 h-3" /> Paroles
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-sm text-foreground truncate">{track.title}</h3>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        #{track.order_index} · {track.artist_name}
                        {track.album_name ? ` · ${track.album_name}` : ""}
                        {track.release_year ? ` · ${track.release_year}` : ""}
                        {track.duration_seconds ? ` · ${formatTrackDuration(track.duration_seconds)}` : ""}
                        {track.plays_count > 0 ? ` · ${track.plays_count} écoutes` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-border/50">
                    <Button
                      size="sm"
                      variant={track.is_featured ? "hero" : "outline"}
                      onClick={() => toggleFeatured(track)}
                      className="text-xs gap-1"
                      title="Mettre à la Une"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {track.is_featured ? "À la Une" : "Épingler"}
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEdit(track)}
                      className="text-xs gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Modifier
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => togglePublished(track)}
                      className="text-xs"
                    >
                      {track.is_published ? "Dépublier" : "Publier"}
                    </Button>

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteTrack(track)}
                      aria-label={`Supprimer ${track.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DiscographyAdmin;
