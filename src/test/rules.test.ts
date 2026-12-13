import { describe, expect, it } from "vitest";
import { ALLOWED_HOSTS, OFFICIAL_PORTALS, buildSearchLinks } from "@/lib/opportunities";
import { roadmapProgress } from "@/lib/progress";

describe("opportunities only link to known real sites", () => {
  it("search links stay on the allowed job sites and carry the student's search", () => {
    for (const type of ["internship", "job"] as const) {
      const links = buildSearchLinks("Data Analyst", "Hyderabad", type);
      expect(links.length).toBeGreaterThan(0);
      for (const l of links) {
        expect(ALLOWED_HOSTS).toContain(new URL(l.url).host);
        expect(decodeURIComponent(l.url).toLowerCase().replace(/[-+]/g, " ")).toContain(
          "data analyst",
        );
      }
    }
  });
  it("gives no links without a role to search for", () => {
    expect(buildSearchLinks("  ", "Hyderabad", "job")).toEqual([]);
  });
  it("official portals are on the allowed list", () => {
    for (const p of OFFICIAL_PORTALS) expect(ALLOWED_HOSTS).toContain(new URL(p.url).host);
  });
});

describe("roadmap progress", () => {
  it("is the share of steps marked done", () => {
    expect(roadmapProgress([])).toBe(0);
    expect(
      roadmapProgress([{ done: true }, { done: false }, { done: false }, { done: true }]),
    ).toBe(50);
  });
});
