import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Bell } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import { chargerAvis, quand, titreAvis, type Avis as NotificationItem } from "@/lib/notifications";

const NotificationBell = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;

    let isMounted = true;

    loadNotifications();

    const topicPrefix = `user-notifications:${user.id}`;

    // Nettoyage défensif : supabase.removeChannel() est ASYNCHRONE en interne
    // (il attend la résolution de unsubscribe() avant de retirer le channel
    // de sa liste). Si cet effet se redéclenche avant que le cleanup du
    // montage précédent ait fini (StrictMode, ou `user` qui change de
    // référence à chaque render), supabase.channel(topic) risque de
    // RÉUTILISER un channel déjà subscribed portant le même topic, d'où
    // l'erreur "cannot add postgres_changes callbacks after subscribe()".
    // On force donc la suppression de tout channel résiduel avant de
    // recréer, ET on utilise un suffixe unique par montage pour ne jamais
    // dépendre d'un timing de nettoyage.
    supabase
      .getChannels()
      .filter((c) => c.topic === `realtime:${topicPrefix}` || c.topic.startsWith(`realtime:${topicPrefix}:`))
      .forEach((c) => {
        supabase.removeChannel(c);
      });

    const channel = supabase
      .channel(`${topicPrefix}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (!isMounted) return;
          const newNotif = payload.new as NotificationItem;
          toast({
            title: newNotif.title,
            description: newNotif.message || undefined,
          });
          loadNotifications();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          if (isMounted) loadNotifications();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && isMounted) {
          loadNotifications();
        }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("Realtime notification channel failed to subscribe", user.id, status);
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const loadNotifications = async () => {
    if (!user) return;

    try {
      const { avis } = await chargerAvis(user.id, 8);

      const { count } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("read", false);

      setNotifications(avis);
      setUnreadCount(count || 0);
    } catch (error) {
      console.warn("Failed to load notifications", error);
      setNotifications([]);
      setUnreadCount(0);
    }
  };

  const markAsRead = async (notif: NotificationItem) => {
    setOpen(false);
    if (notif.read) return;
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    await supabase.from("notifications").update({ read: true }).eq("id", notif.id);
  };

  const markAllAsRead = async () => {
    if (!user) return;
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);

    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  if (!user) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9 rounded-full hover:bg-gold/10 transition-all"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5 text-foreground/80" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-1 flex h-[18px] min-w-[18px] px-1 items-center justify-center rounded-full bg-gold text-[11px] font-extrabold text-slate-950">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="mil-cloche" align="end" collisionPadding={12}>
        <div>
          <h3>Notifications</h3>
          {unreadCount > 0 && <button type="button" onClick={markAllAsRead}>Tout est lu</button>}
        </div>
        {notifications.length === 0 ? (
          <p>Rien de nouveau. Vous serez prévenu ici quand un enseignement paraît ou quand quelqu’un vous répond.</p>
        ) : (
          <ul className="mil-avis">
            {notifications.map((n) => (
              <li key={n.id} data-neuf={!n.read || undefined}>
                <UserAvatar src={n.actor?.avatar_url ?? (n.type === "teaching" ? "/logo-regne-168.webp" : null)} name={n.actor?.full_name || "Le Règne"} className="h-10 w-10 text-sm" />
                <div>
                  <Link to={n.href || "/notifications"} onClick={() => markAsRead(n)}>{titreAvis(n.title)}</Link>
                  <small>{quand(n.created_at)}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Link to="/notifications" onClick={() => setOpen(false)}>Voir toutes les notifications</Link>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;