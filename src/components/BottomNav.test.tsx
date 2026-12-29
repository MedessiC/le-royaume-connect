import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BottomNav from "./BottomNav";

describe("BottomNav", () => {
  it("affiche l'onglet Discographie et l'active sur /discographie et /discography", () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={["/discographie"]}>
        <BottomNav />
      </MemoryRouter>,
    );

    const lien = screen.getByRole("link", { name: "Discographie" });
    expect(lien).toHaveAttribute("href", "/discographie");
    expect(lien).toHaveClass("ici");

    rerender(
      <MemoryRouter initialEntries={["/discography"]}>
        <BottomNav />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Discographie" })).toHaveClass("ici");
  });
});
