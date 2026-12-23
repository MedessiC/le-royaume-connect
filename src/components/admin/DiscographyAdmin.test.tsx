import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DiscographyAdmin from "./DiscographyAdmin";
import { AudioPlayerProvider } from "@/context/AudioPlayerContext";

const mockAdminTracks = [
  {
    id: "admin-track-1",
    title: "Cantique Royal",
    slug: "cantique-royal",
    artist_name: "ZOVIZO",
    release_type: "cantique",
    album_name: null,
    track_number: 1,
    release_year: 2025,
    duration_seconds: 210,
    theme: "Louange",
    description: "Description test",
    lyrics: "Paroles test",
    cover_image_url: null,
    audio_url: "https://example.com/cantique.mp3",
    video_url: null,
    youtube_url: null,
    spotify_url: null,
    apple_music_url: null,
    audiomack_url: null,
    is_featured: false,
    is_published: true,
    order_index: 0,
    plays_count: 5,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    created_by: null,
  },
];

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "admin-user-1", email: "admin@example.com" },
    session: null,
    profile: null,
    isAdmin: true,
    loading: false,
    signOut: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/components/MediaUpload", () => ({
  default: ({ label }: { label?: string }) => <div data-testid="media-upload">{label}</div>,
}));

vi.mock("@/integrations/supabase/client", () => {
  const createBuilder = () => {
    const chain: Record<string, unknown> = {
      select: () => chain,
      order: () => chain,
      then: (resolve: (value: { data: unknown; error: null }) => void) =>
        Promise.resolve({ data: mockAdminTracks, error: null }).then(resolve),
    };
    return chain;
  };

  return {
    supabase: {
      from: () => createBuilder(),
      rpc: () => Promise.resolve({ error: null }),
    },
  };
});

class MockAudio {
  src = "";
  currentTime = 0;
  duration = 210;
  volume = 1;
  muted = false;
  preload = "auto";
  addEventListener() {}
  removeEventListener() {}
  play() {
    return Promise.resolve();
  }
  pause() {}
}

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe("DiscographyAdmin", () => {
  beforeEach(() => {
    vi.stubGlobal("Audio", MockAudio);
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
  });

  it("renders existing tracks and opens creation editor", async () => {
    render(
      <AudioPlayerProvider>
        <DiscographyAdmin />
      </AudioPlayerProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Cantique Royal")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Ajouter un titre/i }));

    await waitFor(() => {
      expect(screen.getByText(/Ajouter un titre à la Discographie/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Titre du chant \/ morceau/i)).toBeInTheDocument();
    });
  });
});
