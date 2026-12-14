import { describe, expect, it } from "vitest";
import { supabaseAuthHeaders } from "@/lib/storage";

describe("supabaseAuthHeaders", () => {
  it("envía las claves nuevas solo en apikey", () => {
    expect(supabaseAuthHeaders("sb_secret_abc")).toEqual({
      apikey: "sb_secret_abc",
    });
  });

  it("agrega Authorization con la clave JWT antigua", () => {
    expect(supabaseAuthHeaders("eyJabc")).toEqual({
      apikey: "eyJabc",
      Authorization: "Bearer eyJabc",
    });
  });
});
