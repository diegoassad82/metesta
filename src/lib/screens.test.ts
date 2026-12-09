import { describe, expect, it } from "vitest";
import { APP_SCREENS, isScreenActive } from "@/lib/screens";

describe("APP_SCREENS — as 5 telas do protótipo", () => {
  it("expõe exatamente as 5 rotas do Me Testa", () => {
    expect(APP_SCREENS).toHaveLength(5);
    expect(APP_SCREENS.map((s) => s.id)).toEqual([
      "vitrine",
      "explorar",
      "publicar",
      "conexoes",
      "carteira",
    ]);
    expect(APP_SCREENS.map((s) => s.href)).toEqual([
      "/",
      "/explorar",
      "/publicar",
      "/conexoes",
      "/carteira",
    ]);
  });

  it("marca rota ativa sem confundir a Vitrine com subrotas", () => {
    expect(isScreenActive("/", "/")).toBe(true);
    expect(isScreenActive("/explorar", "/")).toBe(false);
    expect(isScreenActive("/explorar", "/explorar")).toBe(true);
    expect(isScreenActive("/carteira", "/carteira")).toBe(true);
    expect(isScreenActive("/perfil/abc", "/carteira")).toBe(false);
  });
});
