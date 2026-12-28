import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Discography from "./Discography";
import { AudioPlayerProvider } from "@/context/AudioPlayerContext";
import FloatingAudioPlayer from "@/components/FloatingAudioPlayer";
import { LocaleProvider } from "@/i18n";

const mockTracks = [
  {
    id: "track-1",
    title: "Hymne de Sion",
    slug: "hymne-de-sion",
    artist_name: "ZOVIZO",
    release_type: "hymne",
    album_name: "Sion Vol. 1",
    track_number: 1,
    release_year: 2025,
    duration_seconds: 245,
    theme: "Royauté",
    description: "Cantique inaugural de Sion.",
    lyrics: "[Couplet 1]\nLumière sur Banikoara",
    cover_image_url: null,
    audio_url: "https://example.com/hymne.mp3",
    video_url: null,
    youtube_url: null,
    spotify_url: null,
    apple_music_url: null,
    audiomack_url: null,
    is_featured: true,
    is_published: true,
    order_index: 0,
    plays_count: 42,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    created_by: null,
  },
  {
    id: "track-2",
    title: "Enfant du Feu",
    slug: "enfant-du-feu",
    artist_name: "ZOVIZO",
    release_type: "single",
    album_name: null,
    track_number: 1,
    release_year: 2024,
    duration_seconds: 198,
    theme: "Prophétique",
    description: "Composition spirituelle.",
    lyrics: "[Refrain]\nEnfant du feu",
    cover_image_url: null,
    audio_url: "https://example.com/feu.mp3",
    video_url: "https://youtube.com/watch?v=dQw4w9WgXcQ",
    youtube_url: null,
    spotify_url: null,
    apple_music_url: null,
    audiomack_url: null,
    is_featured: false,
    is_published: true,
    order_index: 1,
    plays_count: 15,
    created_at: "2026-01-02T00:00:00Z",
    updated_at: "2026-01-02T00:00:00Z",
    created_by: null,
  },
];

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    session: null,
    profile: null,
    isAdmin: false,
    loading: false,
    signOut: vi.fn(),
  }),
}));

vi.mock("@/integrations/supabase/client", () => {
  const createBuilder = (table: string) => {
    const chain: Record<string, unknown> = {
      select: () => chain,
      eq: () => chain,
      order: () => chain,
      limit: () => chain,
      maybeSingle: () => Promise.resolve({ data: { youtube_channel_url: null }, error: null }),
      then: (resolve: (value: { data: unknown; error: null }) => void) => {
        if (table === "discography_tracks") {
          return Promise.resolve({ data: mockTracks, error: null }).then(resolve);
        }
        return Promise.resolve({ data: [], error: null }).then(resolve);
      },
    };
    return chain;
  };

  return {
    supabase: {
      from: (table: string) => createBuilder(table),
      rpc: () => Promise.resolve({ error: null }),
      auth: {
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
        getSession: () => Promise.resolve({ data: { session: null } }),
      },
    },
  };
});

class MockAudio {
  src = "";
  currentTime = 0;
  duration = 245;
  volume = 1;
  muted = false;
  preload = "auto";
  private listeners: Record<string, Array<() => void>> = {};

  addEventListener(event: string, cb: () => void) {
    this.listeners[event] = this.listeners[event] || [];
    this.listeners[event].push(cb);
  }
  removeEventListener(event: string, cb: () => void) {
    this.listeners[event] = (this.listeners[event] || []).filter((fn) => fn !== cb);
  }
  play() {
    (this.listeners.play || []).forEach((fn) => fn());
    return Promise.resolve();
  }
  pause() {
    (this.listeners.pause || []).forEach((fn) => fn());
  }
}

describe("Discography page", () => {
  beforeEach(() => {
    vi.stubGlobal("Audio", MockAudio);
  });

  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={["/discographie"]}>
        <LocaleProvider>
          <AudioPlayerProvider>
            <Discography />
            <FloatingAudioPlayer />
          </AudioPlayerProvider>
        </LocaleProvider>
      </MemoryRouter>,
    );

  it("renders tracks, filters by search, opens lyrics, and plays queue", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getAllByText("Hymne de Sion").length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText("Enfant du Feu").length).toBeGreaterThan(0);

    // Filter by search
    const searchInput = screen.getByPlaceholderText(/Un chant, une parole/i);
    fireEvent.change(searchInput, { target: { value: "Feu" } });
    expect(screen.getAllByText("Enfant du Feu").length).toBeGreaterThan(0);

    // Clear search and start queue playback
    fireEvent.change(searchInput, { target: { value: "" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Écouter$/i })[0]);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Ouvrir le lecteur/i })).toBeInTheDocument();
    });

    // Advance to next track via FloatingAudioPlayer
    fireEvent.click(screen.getByRole("button", { name: /Titre suivant/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Ouvrir le lecteur, Enfant du Feu/i })).toBeInTheDocument();
    });

    // Le grand lecteur : la place dans la liste et le téléchargement
    fireEvent.click(screen.getByRole("button", { name: /Ouvrir le lecteur/i }));
    expect(await screen.findByText("2 sur 2")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Télécharger Enfant du Feu/i })[0]).toHaveAttribute("href", "https://example.com/feu.mp3");
    fireEvent.click(screen.getByRole("button", { name: /Réduire le lecteur/i }));

    // Open lyrics dialog for featured track
    fireEvent.click(screen.getAllByRole("button", { name: /^Paroles$/i })[0]);
    await waitFor(() => {
      expect(screen.getByText(/Lumière sur Banikoara/i)).toBeInTheDocument();
    });
  });
});
