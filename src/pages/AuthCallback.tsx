import Chargement from "@/components/millenium/Chargement";
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Attendre que Supabase traite la session depuis l'URL
        // Supabase gère automatiquement le callback OAuth et crée une session
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Vérifier si une session a été créée
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          console.error('Supabase OAuth session error:', error);
          navigate('/auth', { replace: true });
          return;
        }

        if (!session) {
          console.warn('No session found after OAuth callback');
          navigate('/auth', { replace: true });
          return;
        }

        console.log('OAuth authentication successful, redirecting to /feed');
        navigate('/feed', { replace: true });
      } catch (err) {
        console.error('OAuth callback exception:', err);
        navigate('/auth', { replace: true });
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <Chargement page quoi="Connexion en cours" />
  );
};

export default AuthCallback;
