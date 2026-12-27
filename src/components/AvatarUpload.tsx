import { useRef, useState } from "react";
import UserAvatar from "@/components/UserAvatar";
import { useToast } from "@/hooks/use-toast";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { uploadToOracleStorage, isOracleStorageConfigured } from "@/lib/oracleStorage";

type Props = {
  currentAvatarUrl?: string | null;
  userName: string;
  userId: string;
  onAvatarChange: (url: string) => Promise<void> | void;
  onAvatarDelete: () => Promise<void> | void;
};

/** La photo du membre : on touche la photo ou le bouton pour la changer. */
const AvatarUpload = ({ currentAvatarUrl, userName, userId, onAvatarChange, onAvatarDelete }: Props) => {
  const { toast } = useToast();
  const [envoi, setEnvoi] = useState(false);
  const champ = useRef<HTMLInputElement>(null);
  const refuser = (title: string, description: string) => toast({ title, description, variant: "destructive" });

  const choisir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    e.target.value = "";
    if (!fichier) return;
    if (!fichier.type.startsWith("image/")) return refuser("Ce fichier n’est pas une photo", "Choisissez une image JPG, PNG ou WebP.");
    if (fichier.size > 5 * 1024 * 1024) return refuser("Photo trop lourde", "Choisissez une photo de moins de 5 Mo.");
    setEnvoi(true);
    try {
      const dossier = `le-royaume/avatars/${userId}`;
      const url = await uploadToCloudinary(fichier, dossier).catch((err) => {
        if (isOracleStorageConfigured) return uploadToOracleStorage(fichier, dossier);
        throw err;
      });
      await onAvatarChange(url);
    } catch (err) {
      refuser("La photo n’est pas partie", err instanceof Error ? err.message : "Réessayez dans un instant.");
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="mil-photo">
      <button type="button" onClick={() => champ.current?.click()} disabled={envoi} aria-label="Changer la photo">
        <UserAvatar src={currentAvatarUrl} name={userName} className="h-24 w-24 text-3xl" />
        {envoi && <i aria-hidden="true" />}
      </button>
      <div>
        <button type="button" className="mil-lien" onClick={() => champ.current?.click()} disabled={envoi}>
          {envoi ? "Envoi de la photo…" : currentAvatarUrl ? "Changer la photo" : "Ajouter une photo"}
        </button>
        {currentAvatarUrl && !envoi && <button type="button" className="mil-lien" onClick={() => onAvatarDelete()}>Retirer</button>}
      </div>
      <input ref={champ} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={choisir} hidden />
    </div>
  );
};

export default AvatarUpload;
