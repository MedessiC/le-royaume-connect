import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { quand, titreAvis } from "./notifications";

describe("notifications", () => {
  const t = new Date(2026, 11, 27, 16, 0);
  it("dit quand, simplement", () => {
    expect(quand(new Date(2026, 11, 27, 15, 55).toISOString(), t)).toBe("il y a 5 min");
    expect(quand(new Date(2026, 11, 27, 9, 5).toISOString(), t)).toBe("aujourd’hui à 09:05");
    expect(quand(new Date(2026, 11, 26, 18, 20).toISOString(), t)).toBe("hier à 18:20");
    expect(quand(new Date(2026, 10, 6, 8, 0).toISOString(), t)).toBe("6 nov.");
  });
  it("rend les titres lisibles et laisse les autres", () => {
    expect(titreAvis("Nouvel enseignement : ENSEIGNEMENT: ESAÏE 52 VERSET 1 A 15")).not.toMatch(/ENSEIGNEMENT/);
    expect(titreAvis("Awa a répondu à votre commentaire")).toBe("Awa a répondu à votre commentaire");
  });
});
