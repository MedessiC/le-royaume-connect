import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type AudioTrack = {
  id: string;
  slug?: string | null;
  title: string;
  authorName?: string;
  subtitle?: string;
  audioUrl: string;
  /** Présent seulement si on a le droit de garder le fichier (les chants). */
  downloadUrl?: string | null;
  coverUrl?: string | null;
  country?: string | null;
  href?: string;
  onStartPlay?: () => void;
};

type AudioPlayerContextType = {
  currentTrack: AudioTrack | null;
  queue: AudioTrack[];
  currentIndex: number;
  hasNext: boolean;
  hasPrevious: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  /** Le grand lecteur, plein écran. */
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  playTrack: (track: AudioTrack, nextQueue?: AudioTrack[]) => void;
  playQueue: (tracks: AudioTrack[], startIndex?: number) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  pause: () => void;
  resume: () => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  closePlayer: () => void;
};

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export const AudioPlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTrack, setCurrentTrack] = useState<AudioTrack | null>(null);
  const [queue, setQueue] = useState<AudioTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isOpen, setOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<AudioTrack[]>([]);
  const currentTrackRef = useRef<AudioTrack | null>(null);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const startAudioElement = useCallback((track: AudioTrack) => {
    if (!audioRef.current) return;
    setCurrentTrack(track);
    currentTrackRef.current = track;
    setCurrentTime(0);
    setDuration(0);
    audioRef.current.src = track.audioUrl;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(console.error);
    track.onStartPlay?.();
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration || 0);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      const q = queueRef.current;
      const cur = currentTrackRef.current;
      if (cur && q.length > 1) {
        const idx = q.findIndex((item) => item.id === cur.id);
        if (idx >= 0 && idx < q.length - 1) {
          startAudioElement(q[idx + 1]);
          return;
        }
      }
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.pause();
    };
  }, [startAudioElement]);

  const playTrack = useCallback(
    (track: AudioTrack, nextQueue?: AudioTrack[]) => {
      if (!audioRef.current || !track.audioUrl) return;

      if (nextQueue && nextQueue.length > 0) {
        const playable = nextQueue.filter((item) => Boolean(item.audioUrl));
        setQueue(playable);
        queueRef.current = playable;
      } else if (!queueRef.current.some((item) => item.id === track.id)) {
        const single = [track];
        setQueue(single);
        queueRef.current = single;
      }

      if (currentTrackRef.current?.id === track.id) {
        if (isPlayingRef.current) {
          audioRef.current.pause();
        } else {
          audioRef.current.play().catch(console.error);
        }
        return;
      }

      startAudioElement(track);
    },
    [startAudioElement],
  );

  const playQueue = useCallback(
    (tracks: AudioTrack[], startIndex = 0) => {
      const playable = tracks.filter((item) => Boolean(item.audioUrl));
      if (!playable.length) return;
      const safeIndex = Math.max(0, Math.min(startIndex, playable.length - 1));
      setQueue(playable);
      queueRef.current = playable;
      startAudioElement(playable[safeIndex]);
    },
    [startAudioElement],
  );

  const currentIndex = useMemo(() => {
    if (!currentTrack) return -1;
    return queue.findIndex((item) => item.id === currentTrack.id);
  }, [queue, currentTrack]);

  const hasNext = currentIndex >= 0 && currentIndex < queue.length - 1;
  const hasPrevious = currentIndex > 0;

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    const cur = currentTrackRef.current;
    if (!cur || !q.length) return;
    const idx = q.findIndex((item) => item.id === cur.id);
    if (idx >= 0 && idx < q.length - 1) {
      startAudioElement(q[idx + 1]);
    }
  }, [startAudioElement]);

  const previousTrack = useCallback(() => {
    const audio = audioRef.current;
    const q = queueRef.current;
    const cur = currentTrackRef.current;
    if (!audio || !cur) return;

    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const idx = q.findIndex((item) => item.id === cur.id);
    if (idx > 0) {
      startAudioElement(q[idx - 1]);
    } else {
      audio.currentTime = 0;
      setCurrentTime(0);
    }
  }, [startAudioElement]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const resume = useCallback(() => {
    audioRef.current?.play().catch(console.error);
  }, []);

  const togglePlay = useCallback(() => {
    if (!audioRef.current || !currentTrackRef.current) return;
    if (isPlayingRef.current) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
  }, []);

  const seek = useCallback((time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const setVolume = useCallback((vol: number) => {
    if (!audioRef.current) return;
    audioRef.current.volume = vol;
    setVolumeState(vol);
    setIsMuted(vol === 0);
  }, []);

  const toggleMute = useCallback(() => {
    if (!audioRef.current) return;
    const nextMuted = !audioRef.current.muted;
    audioRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  }, []);

  // L'écran verrouillé et les écouteurs : titre, pochette, pause, suivant, précédent.
  useEffect(() => {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    const session = navigator.mediaSession;
    session.metadata = currentTrack
      ? new MediaMetadata({
          title: currentTrack.title,
          artist: currentTrack.authorName || "Le Règne Millénaire",
          artwork: currentTrack.coverUrl ? [{ src: currentTrack.coverUrl }] : [],
        })
      : null;
    const gestes: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", currentTrack ? resume : null],
      ["pause", currentTrack ? pause : null],
      ["nexttrack", hasNext ? nextTrack : null],
      ["previoustrack", hasPrevious ? previousTrack : null],
    ];
    gestes.forEach(([geste, action]) => {
      try { session.setActionHandler(geste, action); } catch { /* geste inconnu de ce navigateur */ }
    });
  }, [currentTrack, hasNext, hasPrevious, resume, pause, nextTrack, previousTrack]);

  const closePlayer = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    setOpen(false);
    setCurrentTrack(null);
    currentTrackRef.current = null;
    setQueue([]);
    queueRef.current = [];
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  return (
    <AudioPlayerContext.Provider
      value={{
        currentTrack,
        queue,
        currentIndex,
        hasNext,
        hasPrevious,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        isOpen,
        setOpen,
        playTrack,
        playQueue,
        nextTrack,
        previousTrack,
        pause,
        resume,
        togglePlay,
        seek,
        setVolume,
        toggleMute,
        closePlayer,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
};

export const useAudioPlayer = () => {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error("useAudioPlayer must be used within an AudioPlayerProvider");
  }
  return context;
};
