import { describe, expect, it } from "vitest";
import { ALLOWED_HOSTS, OFFICIAL_PORTALS, buildSearchLinks } from "@/lib/opportunities";
import { roadmapProgress } from "@/lib/progress";
import { cacheActionFor } from "@/lib/session-cache";
import { comparableCareers, nextSteps, topCareers, type Career } from "@/lib/plan";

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

describe("one student's saved data is never shown to the next person on the device", () => {
  it("drops loaded data on sign-out", () => {
    expect(cacheActionFor("SIGNED_OUT", "a", null)).toBe("clear");
  });
  it("drops loaded data when a different student signs in", () => {
    expect(cacheActionFor("SIGNED_IN", "a", "b")).toBe("clear");
  });
  it("only refreshes when the same student signs in again", () => {
    expect(cacheActionFor("SIGNED_IN", "a", "a")).toBe("refresh");
    expect(cacheActionFor("SIGNED_IN", null, "a")).toBe("refresh");
    expect(cacheActionFor("USER_UPDATED", "a", "a")).toBe("refresh");
  });
});

describe("career plan", () => {
  const career = (title: string, compatibility: number): Career => ({
    title,
    description: "",
    compatibility,
    readiness: 50,
    why_match: "",
    required_skills: [],
    skills_you_have: [],
    skills_missing: [],
    typical_education: "",
    first_steps: [],
  });
  it("shows the three best-fitting careers, best first", () => {
    const top = topCareers([career("A", 60), career("B", 90), career("C", 40), career("D", 75)]);
    expect(top.map((c) => c.title)).toEqual(["B", "D", "A"]);
  });
  it("lists only roadmap steps not yet done, in roadmap order", () => {
    const steps = [
      { title: "third", done: false, position: 2 },
      { title: "first", done: true, position: 0 },
      { title: "second", done: false, position: 1 },
    ];
    expect(nextSteps(steps).map((s) => s.title)).toEqual(["second", "third"]);
  });
  it("lets a saved favourite from an older result be compared, without repeating a career", () => {
    const options = comparableCareers(
      [career("A", 60)],
      [
        { kind: "career", details: career("A", 10) },
        { kind: "career", details: career("Old", 70) },
        { kind: "pathway", details: { title: "B.Sc" } },
        { kind: "career", details: { title: "Broken" } },
      ],
    );
    expect(options.map((c) => [c.title, c.compatibility])).toEqual([
      ["A", 60],
      ["Old", 70],
    ]);
  });
});
