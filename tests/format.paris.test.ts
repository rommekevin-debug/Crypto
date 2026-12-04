import { describe, expect, it } from "vitest";
import { paris, timeUtcParis, utcParis } from "@/lib/ui/format";

describe("heure de Paris", () => {
  it("hiver : UTC + 1", () => {
    expect(paris("2026-01-15T14:32:10Z")).toBe("15:32 heure de Paris");
  });
  it("été : UTC + 2", () => {
    expect(paris("2026-07-15T14:32:10Z")).toBe("16:32 heure de Paris");
  });
  it("change de jour après minuit à Paris", () => {
    expect(paris("2026-11-29T23:40:00Z")).toBe("30/11 à 00:40 heure de Paris");
  });
  it("forme complète et heure seule", () => {
    expect(utcParis("2026-01-15T14:32:10Z")).toBe("2026-01-15 14:32:10 UTC · 15:32 heure de Paris");
    expect(timeUtcParis("2026-01-15T14:32:10Z")).toBe("14:32:10 UTC · 15:32 heure de Paris");
    expect(utcParis(null)).toBe("non confirmée");
  });
});
