import { useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, ChevronUp, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import Pochette from "@/components/millenium/Pochette";
import Telecharger from "@/components/Telecharger";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { getTeachingPath } from "@/lib/teachingUrl";

const duree = (secondes: number) => {
  if (!Number.isFinite(secondes) || secondes <= 0) return "0:00";
  return `${Math.floor(secondes / 60)}:${String(Math.floor(secondes % 60)).padStart(2, "0")}`;
};

/** Une barre fine posée au-dessus des onglets ; on la touche pour ouvrir le grand lecteur. */
const FloatingAudioPlayer = () => {
  const {
    currentTrack: chant, queue, currentIndex, hasNext, hasPrevious, isPlaying, currentTime, duration, isMuted,
    togglePlay, nextTrack, previousTrack, seek, toggleMute, closePlayer,
  } = useAudioPlayer();
  const [grand, setGrand] = useState(false);
  const { pathname, search } = useLocation();

  useEffect(() => setGrand(false), [pathname, search]);

  if (!chant) return null;

  const sousTitre = chant.subtitle || chant.authorName || "Enseignement Millenium";
  const fiche = chant.href || getTeachingPath(chant);
  const plusieurs = queue.length > 1;
  const avance = { "--avance": `${duration ? Math.min(100, (currentTime / duration) * 100) : 0}%` } as CSSProperties;

  const position = (
    <div className="mil-position" style={avance}>
      <input
        type="range" min={0} max={duration || 1} step="any" value={Math.min(currentTime, duration || 1)} disabled={!duration}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Position dans le chant" aria-valuetext={`${duree(currentTime)} sur ${duree(duration)}`}
      />
      <span>{duree(currentTime)}</span>
      <span>{duree(duration)}</span>
    </div>
  );
  const commandes = (
    <div className="mil-commandes">
      {plusieurs && <button type="button" className="mil-rond" onClick={previousTrack} disabled={!hasPrevious && currentTime <= 3} aria-label="Titre précédent"><SkipBack className="fill-current" /></button>}
      <button type="button" className="mil-rond mil-jouer" onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Lecture"}>{isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current" />}</button>
      {plusieurs && <button type="button" className="mil-rond" onClick={nextTrack} disabled={!hasNext} aria-label="Titre suivant"><SkipForward className="fill-current" /></button>}
    </div>
  );

  return (
    <>
      <section className="mil-piste" aria-label="Lecteur" style={avance}>
        <button type="button" className="mil-piste-titre" onClick={() => setGrand(true)} aria-label={`Ouvrir le lecteur, ${chant.title}`}>
          <Pochette titre={chant.title} image={chant.coverUrl ?? null} />
          <span><b>{chant.title}</b><small>{sousTitre}</small></span>
          <ChevronUp aria-hidden="true" />
        </button>
        <div className="mil-piste-centre">{commandes}{position}</div>
        <div className="mil-piste-fin">
          <Telecharger lien={chant.downloadUrl} titre={chant.title} court />
          <button type="button" className="mil-rond mil-son" onClick={toggleMute} aria-label={isMuted ? "Activer le son" : "Couper le son"}>{isMuted ? <VolumeX /> : <Volume2 />}</button>
          <button type="button" className="mil-rond" onClick={closePlayer} aria-label="Fermer le lecteur"><X /></button>
        </div>
      </section>

      <Dialog open={grand} onOpenChange={setGrand}>
        <DialogContent className="mil-grand">
          <div className="mil-grand-tete">
            <button type="button" className="mil-rond" onClick={() => setGrand(false)} aria-label="Réduire le lecteur"><ChevronDown /></button>
            {plusieurs && currentIndex >= 0 && <p>{currentIndex + 1} sur {queue.length}</p>}
          </div>
          <div className="mil-grand-image"><Pochette titre={chant.title} image={chant.coverUrl ?? null} grande /></div>
          <div className="mil-grand-bas">
            <DialogTitle>{chant.title}</DialogTitle>
            <DialogDescription>{sousTitre}</DialogDescription>
            {position}
            {commandes}
            <div className="mil-boutons">
              <Telecharger lien={chant.downloadUrl} titre={chant.title} />
              <Link className="mil-bouton" to={fiche} onClick={() => setGrand(false)}>{chant.downloadUrl ? "Paroles" : "Voir la page"}</Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FloatingAudioPlayer;
