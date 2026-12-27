import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Send, Smile, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ReplyTo } from "./types";

const COMMON_EMOJIS = [
  "😀", "😂", "😍", "🙏", "❤️", "👍", "🔥", "✨",
  "🎉", "💪", "😊", "🤗", "😢", "🙌", "⭐", "💯",
  "👋", "🕊️", "📖", "🌍", "🇧🇯", "⛪", "🙇", "💬",
];

type ChatComposerProps = {
  content: string;
  posting: boolean;
  replyTo: ReplyTo;
  onContentChange: (value: string) => void;
  onSubmit: () => void;
  onCancelReply: () => void;
  onInsertEmoji: (emoji: string) => void;
  isLoggedIn: boolean;
};

const ChatComposer = ({
  content,
  posting,
  replyTo,
  onContentChange,
  onSubmit,
  onCancelReply,
  onInsertEmoji,
  isLoggedIn,
}: ChatComposerProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [content]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (content.trim() && !posting) onSubmit();
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="border-t border-[#d9ddea] bg-[#f0f2f8] px-4 py-4 text-center dark:border-[#2a2f58] dark:bg-[#14183a]">
        <p className="mb-3 text-sm font-medium text-[#0b1036] dark:text-[#f3f4fb]">
          Connectez-vous pour discuter
        </p>
        <Link to="/auth">
          <Button variant="hero" size="sm">
            Se connecter
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <footer className="shrink-0 border-t border-[#d9ddea] bg-[#f0f2f8] px-2 py-2 dark:border-[#2a2f58] dark:bg-[#14183a]">
      {replyTo && (
        <div className="mx-1 mb-2 flex items-start gap-2 rounded-lg border-l-4 border-gold bg-white px-3 py-2 dark:bg-[#1d2250]">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gold">{replyTo.name}</p>
            <p className="line-clamp-1 text-xs text-[#4d5478] dark:text-[#a5a9cc]">
              {replyTo.preview}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="rounded-full p-1 text-[#4d5478] hover:bg-[#f0f2f8] dark:hover:bg-[#14183a]"
            aria-label="Annuler la réponse"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0 rounded-full text-[#4d5478] hover:bg-[#f3f4fb] dark:hover:bg-[#1d2250]"
              aria-label="Emojis"
            >
              <Smile className="h-5 w-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="top" align="start" className="w-auto p-2">
            <div className="grid grid-cols-8 gap-1">
              {COMMON_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="rounded p-1.5 text-xl hover:bg-muted"
                  onClick={() => onInsertEmoji(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <div className="flex min-h-[42px] flex-1 items-end rounded-3xl bg-white px-4 py-2 dark:bg-[#1d2250]">
          <textarea
            ref={textareaRef}
            rows={1}
            maxLength={2000}
            placeholder={replyTo ? `Répondre à ${replyTo.name}…` : "Message"}
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
            onKeyDown={handleKeyDown}
            className="max-h-32 w-full resize-none bg-transparent text-[15px] text-[#0b1036] placeholder:text-[#4d5478] focus:outline-none dark:text-[#f3f4fb] dark:placeholder:text-[#a5a9cc]"
          />
        </div>

        <Button
          type="button"
          size="icon"
          disabled={posting || !content.trim()}
          onClick={onSubmit}
          className="h-11 w-11 shrink-0 rounded-full bg-gold text-slate-950 hover:bg-gold/90 disabled:opacity-50"
          aria-label="Envoyer"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
    </footer>
  );
};

export default ChatComposer;
