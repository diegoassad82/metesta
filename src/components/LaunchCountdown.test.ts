import { describe, expect, it } from "vitest";
import { daysUntilLaunch, launchMessage } from "@/components/LaunchCountdown";

describe("contagem para o lançamento", () => {
  it("conta dias até 01/01/2027 no horário de Brasília", () => {
    expect(daysUntilLaunch(new Date("2026-12-10T12:00:00-03:00"))).toBe(22);
    expect(daysUntilLaunch(new Date("2026-12-31T08:00:00-03:00"))).toBe(1);
    expect(daysUntilLaunch(new Date("2027-01-01T00:00:01-03:00"))).toBe(0);
  });

  it("usa as frases especiais de 7 dias, 1 dia e lançamento", () => {
    expect(launchMessage(22)).toBe("Faltam 22 dias para o palco abrir");
    expect(launchMessage(7)).toMatch(/Uma semana/);
    expect(launchMessage(1)).toBe("Amanhã o palco é seu.");
    expect(launchMessage(0)).toMatch(/palco abriu/);
  });
});
