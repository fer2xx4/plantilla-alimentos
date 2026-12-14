import { describe, expect, it } from "vitest";
import { buildUniqueSlug, parsePriceToCents } from "@/lib/catalog";
import { getStorageProvider } from "@/lib/storage";

describe("catalog helpers", () => {
  it("generates unique slugs by appending incremental suffixes when taken", async () => {
    const taken = new Set(["tacos-al-pastor", "tacos-al-pastor-2"]);
    const slug = await buildUniqueSlug("Tacos al Pastor", async (candidate) =>
      taken.has(candidate)
    );
    expect(slug).toBe("tacos-al-pastor-3");
  });

  it("falls back to 'item' when raw name produces an empty slug", async () => {
    const slug = await buildUniqueSlug("!!!", async () => false);
    expect(slug).toBe("item");
  });

  it("parses string and numeric prices into integer cents", () => {
    expect(parsePriceToCents("135.50")).toBe(13550);
    expect(parsePriceToCents("99,9")).toBe(9990);
    expect(parsePriceToCents(45)).toBe(4500);
    expect(() => parsePriceToCents("-10")).toThrow();
  });
});

describe("storage validation", () => {
  it("rejects unsupported MIME types", async () => {
    const provider = getStorageProvider();
    const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    await expect(provider.saveImage(badFile, "products")).rejects.toThrow(
      /Formato no permitido/
    );
  });

  it("rejects empty files", async () => {
    const provider = getStorageProvider();
    const emptyFile = new File([], "empty.png", { type: "image/png" });
    await expect(provider.saveImage(emptyFile, "products")).rejects.toThrow(
      /entre 1 byte/
    );
  });
});
