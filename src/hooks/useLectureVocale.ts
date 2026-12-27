import { useCallback, useEffect, useRef, useState } from "react";

/** Lit un texte avec la voix du téléphone, paragraphe par paragraphe (les textes longs se coupent sinon). */
const useLectureVocale = (texte: string) => {
  const possible = typeof window !== "undefined" && "speechSynthesis" in window;
  const [etat, setEtat] = useState<"arret" | "lecture" | "pause">("arret");
  const [avance, setAvance] = useState(0);
  const tour = useRef(0);

  const arreter = useCallback(() => {
    tour.current += 1;
    if (possible) window.speechSynthesis.cancel();
    setEtat("arret");
    setAvance(0);
  }, [possible]);

  useEffect(() => arreter, [texte, arreter]);

  const basculer = useCallback(() => {
    if (!possible) return;
    const voix = window.speechSynthesis;
    if (etat === "lecture") { voix.pause(); setEtat("pause"); return; }
    if (etat === "pause") { voix.resume(); setEtat("lecture"); return; }

    const morceaux = texte.split(/\n+/).flatMap((p) => p.match(/[^.!?]+[.!?»]*\s*/g) ?? []).map((p) => p.trim()).filter(Boolean);
    if (!morceaux.length) return;
    const moi = (tour.current += 1);
    voix.cancel();
    const fr = voix.getVoices().filter((v) => v.lang.toLowerCase().startsWith("fr"));
    const dire = (i: number) => {
      if (moi !== tour.current) return;
      if (i >= morceaux.length) { setEtat("arret"); setAvance(0); return; }
      const u = new SpeechSynthesisUtterance(morceaux[i]);
      u.lang = "fr-FR";
      u.rate = 0.95;
      if (fr[0]) u.voice = fr[0];
      u.onend = () => { if (moi === tour.current) { setAvance((i + 1) / morceaux.length); dire(i + 1); } };
      u.onerror = () => { if (moi === tour.current) arreter(); };
      voix.speak(u);
    };
    setEtat("lecture");
    dire(0);
  }, [arreter, etat, possible, texte]);

  return { possible, etat, avance, basculer, arreter };
};

export default useLectureVocale;
