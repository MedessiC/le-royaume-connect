import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Upload, X, Mic, CircleStop } from "lucide-react";
import {
  uploadToBunnyStream,
  isBunnyStreamConfigured,
} from "@/lib/bunny";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { uploadToOracleStorage, isOracleStorageConfigured } from "@/lib/oracleStorage";
import VideoPlayer from "@/components/VideoPlayer";
import { isPlayableVideoUrl } from "@/lib/video";

type Props = {
  value?: string | null;
  onChange?: (url: string | null) => void;
  onUpload?: (url: string | null) => void;
  currentUrl?: string | null;
  bucket?: string;
  accept?: "image" | "video" | "audio";
  label?: string;
  /** Prévient la page qu'un envoi est en cours, pour ne pas publier trop tôt. */
  onBusy?: (enCours: boolean) => void;
};

const MediaUpload = ({ value, onChange, onUpload, currentUrl, accept = "image", label, onBusy }: Props) => {
  const resolvedValue = value ?? currentUrl ?? null;
  const inputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  const clearLocalPreview = () => {
    setLocalPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  };

  const hasVideoPreview = accept === "video" && Boolean(localPreviewUrl || (resolvedValue && isPlayableVideoUrl(resolvedValue)));
  const canRecordAudio = accept === "audio" && typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  const handleFile = async (file: File) => {
    if (accept === "video" && !isBunnyStreamConfigured) {
      return toast({
        title: "Configuration vidéo requise",
        description: "Le service de téléversement vidéo doit être configuré.",
        variant: "destructive",
      });
    }

    const isLargeVideo = accept === "video" && file.size > 100 * 1024 * 1024;
    if (isLargeVideo) {
      toast({
        title: "Fichier volumineux",
        description: "Le traitement de la vidéo est en cours...",
      });
    }

    setUploading(true);
    onBusy?.(true);
    setUploadProgress(0);

    if (accept === "video") {
      clearLocalPreview();
      setLocalPreviewUrl(URL.createObjectURL(file));
    }

    try {
      let url: string;

      if (accept === "video") {
        const result = await uploadToBunnyStream(file, (percent) => setUploadProgress(percent));
        url = result.embedUrl;
      } else {
        try {
          url = await uploadToCloudinary(file, `le-royaume/${accept}s`);
        } catch (err: any) {
          if (isOracleStorageConfigured) {
            url = await uploadToOracleStorage(file, `le-royaume/${accept}s`);
          } else {
            throw err;
          }
        }
      }

      onChange?.(url);
      onUpload?.(url);
      toast({ title: "Fichier téléversé ✓" });
    } catch (error: any) {
      toast({ title: "Erreur d'upload", description: error.message, variant: "destructive" });
    } finally {
      setUploading(false);
      onBusy?.(false);
      setUploadProgress(0);
    }
  };

  const uploadBlob = async (blob: Blob, extension = "webm") => {
    const file = new File([blob], `audio-recording.${extension}`, { type: blob.type });
    await handleFile(file);
  };

  const startRecording = async () => {
    if (!canRecordAudio) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType =
          recorder.mimeType ||
          (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : "audio/mp4");
        const extension = mimeType.includes("mp4") || mimeType.includes("m4a") ? "m4a" : "webm";
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        setRecording(false);
        await uploadBlob(blob, extension);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        recordedChunksRef.current = [];
      };

      recorder.start();
      setRecording(true);
    } catch (error) {
      toast({ title: "Erreur d'enregistrement", description: "Accès au microphone refusé.", variant: "destructive" });
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await handleFile(file);
    }
  };

  const triggerFileSelect = () => {
    if (!uploading && !recording) {
      inputRef.current?.click();
    }
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const MOTS = {
    image: { choisir: "Choisir une image", lien: "Coller le lien d’une image" },
    video: { choisir: "Choisir une vidéo", lien: "Coller un lien YouTube ou Bunny" },
    audio: { choisir: "Choisir un audio", lien: "Coller le lien d’un audio" },
  }[accept];

  const changer = (url: string | null) => {
    clearLocalPreview();
    onChange?.(url);
    onUpload?.(url);
  };

  return (
    <div className="mil-envoi" role="group" aria-label={label} data-survol={dragActive || undefined} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
      {resolvedValue && accept === "image" && <img src={resolvedValue} alt="" />}
      {hasVideoPreview && (
        <div className="mil-envoi-video">
          {localPreviewUrl ? <video src={localPreviewUrl} controls playsInline /> : <VideoPlayer src={resolvedValue!} title="Aperçu de la vidéo" variant="compact" lazy={false} framed={false} />}
        </div>
      )}
      {resolvedValue && accept === "audio" && <audio controls src={resolvedValue} />}

      {uploading ? (
        <div className="mil-envoi-cours" role="status">
          <p>{uploadProgress > 0 ? `Envoi en cours, ${Math.round(uploadProgress)} %` : "Envoi en cours…"}</p>
          <i><u style={{ width: `${uploadProgress || 8}%` }} /></i>
          <small>Gardez cette page ouverte.</small>
        </div>
      ) : (
        <div className="mil-envoi-gestes">
          <button type="button" onClick={triggerFileSelect} disabled={recording}><Upload aria-hidden="true" />{resolvedValue ? "Remplacer" : MOTS.choisir}</button>
          {accept === "audio" && canRecordAudio && (
            <button type="button" onClick={recording ? stopRecording : startRecording} data-rouge={recording || undefined}>
              {recording ? <CircleStop aria-hidden="true" /> : <Mic aria-hidden="true" />}{recording ? "Arrêter" : "Enregistrer ma voix"}
            </button>
          )}
          {resolvedValue && <button type="button" onClick={() => changer(null)}><X aria-hidden="true" />Retirer</button>}
        </div>
      )}
      {!uploading && (
        <details>
          <summary>{MOTS.lien}</summary>
          <Input type="url" inputMode="url" value={resolvedValue ?? ""} onChange={(e) => changer(e.target.value || null)} placeholder="https://" aria-label={MOTS.lien} />
        </details>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept === "image" ? "image/*" : accept === "video" ? "video/*,.mp4,.mov,.webm,.m4v,.ogg" : "audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm"}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
};

export default MediaUpload;
