import { describe, expect, it } from "vitest";
import { ProfileContentError, resolveProfile } from "./profile-content";
import rawProfile from "../data/profile.json";

function entry({
  profileLinks = [
    { id: "github", label: "GitHub", url: "https://github.com/owner" },
    { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/owner" },
  ] as Record<string, unknown>[],
  personalBackground = {} as Record<string, unknown>,
  seo = { description: "Portfolio of a frontend developer." } as unknown,
  email = "owner@example.com" as unknown,
} = {}) {
  return {
    personalBackground: {
      name: "Ada Owner",
      headline: "Frontend developer",
      intro: ["First paragraph.", "Second paragraph."],
      ...personalBackground,
    },
    profileLinks,
    email,
    seo,
  };
}

function problemsOf(raw: unknown): readonly string[] {
  try {
    resolveProfile(raw);
  } catch (error) {
    expect(error).toBeInstanceOf(ProfileContentError);
    return (error as ProfileContentError).problems;
  }
  throw new Error("expected resolveProfile to throw");
}

describe("Profile content", () => {
  it("resolves the Personal background and Profile links in the order written", () => {
    const profile = resolveProfile(entry());

    expect(profile.name).toBe("Ada Owner");
    expect(profile.headline).toBe("Frontend developer");
    expect(profile.intro).toEqual(["First paragraph.", "Second paragraph."]);
    expect(profile.profileLinks.map((link) => link.id)).toEqual(["github", "linkedin"]);
    expect(profile.profileLinks[0]).toEqual({
      id: "github",
      label: "GitHub",
      href: "https://github.com/owner",
      accessibleName: "Ada Owner on GitHub (opens in a new tab)",
    });
  });

  it("rejects a missing name, an empty headline and no intro", () => {
    const problems = problemsOf(entry({ personalBackground: { name: undefined, headline: " ", intro: [] } }));
    expect(problems).toEqual([
      "`personalBackground.name` is required",
      "`personalBackground.headline` must not be empty",
      "`personalBackground.intro` must have at least one paragraph",
    ]);
  });

  it("rejects malformed Profile link URLs and duplicate ids", () => {
    expect(problemsOf(entry({ profileLinks: [{ id: "github", label: "GitHub", url: "github.com/owner" }] }))).toEqual([
      '`profileLinks item 1.url` must be a full http(s) URL, such as https://github.com/you (got "github.com/owner")',
    ]);
    expect(
      problemsOf(
        entry({
          profileLinks: [
            { id: "github", label: "GitHub", url: "https://github.com/a" },
            { id: "github", label: "GitHub", url: "https://github.com/b" },
          ],
        }),
      ),
    ).toEqual(['Duplicate Profile link `id` "github"']);
  });

  it("rejects unknown fields, so typos are caught", () => {
    expect(problemsOf({ ...entry(), profileLink: [] })).toEqual(["has unknown field `profileLink`"]);
  });

  it("has no Photo when the entry names none", () => {
    expect(resolveProfile(entry())).not.toHaveProperty("photo");
  });

  it("resolves the Photo through resolveImage", () => {
    const profile = resolveProfile(entry({ personalBackground: { photo: "me.jpg" } }), {
      resolveImage: (file) => (file === "me.jpg" ? { src: "/me.jpg" } : undefined),
    });
    expect(profile.photo).toEqual({ src: "/me.jpg" });
  });

  it("keeps the Photo's file name when no resolveImage is given", () => {
    expect(resolveProfile(entry({ personalBackground: { photo: "me.jpg" } })).photo).toBe("me.jpg");
  });

  it("rejects a Photo file that does not exist", () => {
    const resolveMissing = () =>
      resolveProfile(entry({ personalBackground: { photo: "gone.jpg" } }), { resolveImage: () => undefined });
    expect(resolveMissing).toThrow('`personalBackground.photo` file "gone.jpg" does not exist in src/img/');
  });

  it("resolves the SEO description", () => {
    expect(resolveProfile(entry()).seo).toEqual({ description: "Portfolio of a frontend developer." });
  });

  it("rejects a missing, empty or over-long SEO description", () => {
    const { seo: _seo, ...withoutSeo } = entry();
    expect(problemsOf(withoutSeo)).toEqual(["`seo` is required"]);
    expect(problemsOf(entry({ seo: { description: " " } }))).toEqual(["`seo.description` must not be empty"]);
    expect(problemsOf(entry({ seo: { description: "x".repeat(161) } }))).toEqual([
      "`seo.description` must be at most 160 characters (got 161)",
    ]);
  });

  it("resolves the email address", () => {
    expect(resolveProfile(entry()).email).toBe("owner@example.com");
  });

  it("rejects a missing, empty or malformed email address", () => {
    const { email: _email, ...withoutEmail } = entry();
    expect(problemsOf(withoutEmail)).toEqual(["`email` is required"]);
    expect(problemsOf(entry({ email: " " }))).toEqual([
      '`email` must be an email address, such as you@example.com (got " ")',
    ]);
    expect(problemsOf(entry({ email: "owner.example.com" }))).toEqual([
      '`email` must be an email address, such as you@example.com (got "owner.example.com")',
    ]);
  });

  it("accepts the Owner's Profile content, with the address Visitors write to", () => {
    expect(resolveProfile(rawProfile).email).toBe("chris.goh@mymaples.com");
  });
});
