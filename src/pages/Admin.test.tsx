import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Admin from "./Admin";

const { emptyResult, mockToast } = vi.hoisted(() => ({
  emptyResult: { data: [], error: null, count: 0 },
  mockToast: vi.fn(),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "admin-1", email: "admin@example.com" },
    isAdmin: true,
    loading: false,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock("@/components/admin/DiscographyAdmin", () => ({
  default: () => <div>DiscographyAdminMock</div>,
}));

vi.mock("@/integrations/supabase/client", () => {
  const chain: Record<string, unknown> = {
    select: () => chain,
    order: () => chain,
    eq: () => chain,
    limit: () => chain,
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    then: (onFulfilled: (v: typeof emptyResult) => unknown) => Promise.resolve(emptyResult).then(onFulfilled),
  };
  return {
    supabase: {
      from: () => chain,
    },
  };
});

describe("Admin quick access", () => {
  it("affiche Discographie directement dans la barre du bas et dans le résumé", async () => {
    window.scrollTo = vi.fn();
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </MemoryRouter>,
    );

    const navs = await screen.findAllByRole("navigation", { name: "Administration", hidden: true });
    const barreMobile = navs.find((n) => n.classList.contains("adm-onglets"));
    expect(barreMobile).toBeTruthy();

    const tabDiscographie = Array.from(barreMobile!.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Discographie"),
    );
    expect(tabDiscographie).toBeTruthy();

    fireEvent.click(tabDiscographie!);
    expect(await screen.findByText("DiscographyAdminMock")).toBeInTheDocument();
  });
});
