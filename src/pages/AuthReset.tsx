import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import PageCiel from "@/components/millenium/PageCiel";
import { useTranslation } from "@/i18n";

const AuthReset = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [readyToReset, setReadyToReset] = useState<boolean>(!!user);
  const { t } = useTranslation();

  useEffect(() => {
    document.title = "Nouveau mot de passe | Le Règne Millénaire";
  }, []);

  // Try to obtain session from URL tokens on mount (so the form can show)
  useEffect(() => {
    const tryRestoreSession = async () => {
      if (user) {
        setReadyToReset(true);
        return;
      }

      try {
        const qs = new URLSearchParams(window.location.search);
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, "?"));
        const access_token = qs.get("access_token") || hash.get("access_token");
        const refresh_token = qs.get("refresh_token") || hash.get("refresh_token");
        if (access_token) {
          await supabase.auth.setSession({ access_token, refresh_token: refresh_token ?? undefined });
          const { data } = await supabase.auth.getUser();
          if (data.user) setReadyToReset(true);
        }
      } catch (err) {
        // ignore — user will see help text
        console.debug("No session tokens found in URL or failed to set session", err);
      }
    };

    tryRestoreSession();
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!readyToReset) {
      setError(t("auth.invalidCredentialsDescription") || "Lien invalide ou expiré.");
      return;
    }
    if (password.length < 6) {
      setError(t("auth.invalidPasswordDescription") || "Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.passwordMismatchDescription") || "Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      setLoading(false);
      if (error) {
        setError(error.message || "Impossible de mettre à jour le mot de passe.");
        return;
      }
      setSuccess(t("auth.resetSuccess") || "Mot de passe mis à jour avec succès.");
      // show toast as well
      toast({ title: t("auth.resetSuccess") || "Mot de passe mis à jour", description: "Vous pouvez maintenant vous connecter." });
      setTimeout(() => navigate("/auth"), 1800);
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || String(err) || "Erreur inattendue");
    }
  };

  return (
    <PageCiel cle={readyToReset}>
      <div className="mil-large mil-tete-page mil-vide mil-etroit">
        {!readyToReset ? (
          <>
            <h1>Ce lien ne marche plus.</h1>
            <p>Ouvrez le dernier e-mail reçu, sur ce même téléphone ou ordinateur. Sinon, demandez un nouveau lien avec « Mot de passe oublié ».</p>
            <Link to="/auth" className="mil-bouton mil-plein">Demander un nouveau lien</Link>
          </>
        ) : success ? (
          <>
            <h1>C’est changé.</h1>
            <p>Votre nouveau mot de passe est enregistré.</p>
          </>
        ) : (
          <>
            <h1>Nouveau mot de passe</h1>
            <form onSubmit={submit} className="mil-form">
              {error && <p role="alert" className="mil-alerte">{error}</p>}
              <label>Nouveau mot de passe<input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" /><small>6 caractères au moins.</small></label>
              <label>Le même, encore une fois<input type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" /></label>
              <button type="button" className="mil-lien" onClick={() => setShowPassword((s) => !s)}>{showPassword ? "Masquer" : "Afficher"} le mot de passe</button>
              <button type="submit" className="mil-bouton mil-plein" disabled={loading || !password || !confirmPassword}>{loading ? "Enregistrement…" : "Enregistrer"}</button>
            </form>
          </>
        )}
      </div>
    </PageCiel>
  );
};

export default AuthReset;
