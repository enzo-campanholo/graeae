import { describe, expect, it } from "vitest";
import { catalogFor, catalogs } from "../src/app/lib/i18n/catalogs.ts";
import { LOCALES } from "../src/app/lib/i18n/locale.ts";

// Persona 4's copy: a few strings in a broadcast voice, laid over each locale's own
// catalog while that appearance is on. Every other appearance reads the baseline.

const textOf = (parts: readonly { text: string }[]) => parts.map((part) => part.text).join("");

describe("Persona 4 copy", () => {
  it("speaks in a broadcast voice in English", () => {
    const p4 = catalogFor("en", { persona4: true });
    expect(p4.rooms.title).toBe("Channels");
    expect(p4.room.bar.here).toBe("Party");
    expect(p4.room.shareButtons.shareScreen).toBe("Broadcast screen");
    expect(p4.room.shareButtons.shareWebcam).toBe("Broadcast webcam");
    expect(p4.room.shareButtons.starting).toBe("Tuning signal…");
    expect(p4.room.shareButtons.screenLive).toBe("Screen on air");
    expect(p4.room.shareButtons.webcamLive).toBe("Webcam on air");
    expect(p4.room.stage.empty.noOneSharing).toBe("No signal yet.");
  });

  it("speaks in a broadcast voice in Brazilian Portuguese", () => {
    const p4 = catalogFor("pt-BR", { persona4: true });
    expect(p4.rooms.title).toBe("Canais");
    expect(p4.room.bar.here).toBe("Equipe");
    expect(p4.room.shareButtons.shareScreen).toBe("Transmitir tela");
    expect(p4.room.shareButtons.shareWebcam).toBe("Transmitir webcam");
    expect(p4.room.shareButtons.starting).toBe("Sintonizando…");
    expect(p4.room.shareButtons.screenLive).toBe("Tela no ar");
    expect(p4.room.shareButtons.webcamLive).toBe("Webcam no ar");
    expect(p4.room.stage.empty.noOneSharing).toBe("Sem sinal ainda.");
  });

  it("in Brazilian Portuguese, says transmitir and no ar wherever the room puts a share into words on screen, never compartilhar or ao vivo", () => {
    const room = catalogFor("pt-BR", { persona4: true }).room;
    const shown = [
      room.handOver.title("screen"),
      room.handOver.body,
      room.handOver.action,
      room.ownShare.handedOver,
      room.ownShare.failed("screen"),
      room.ownShare.noteUpload("720p30"),
      room.ownShare.noteVideoOnly,
      room.screenNotice.firefox,
      room.stage.empty.budgetUsedUpOwner,
      room.stage.empty.budgetUsedUpMember,
      room.stage.empty.followingHint,
      room.stage.empty.onlyYouSharing,
      room.stage.empty.pickShareHint,
      room.stage.empty.startSharingHint,
    ];
    for (const text of shown) expect(text).not.toMatch(/compartilh|ao vivo/i);
    // Accessible names keep the baseline's meaning (Design Bible §8).
    expect(room.ownShare.stopLabel("screen")).toBe("Parar de compartilhar sua tela");
  });

  it("counts shares on air, one and many, in both languages", () => {
    const en = catalogFor("en", { persona4: true });
    const pt = catalogFor("pt-BR", { persona4: true });
    expect(en.rooms.sharesLive(1)).toBe("1 share on air");
    expect(en.rooms.sharesLive(3)).toBe("3 shares on air");
    expect(pt.rooms.sharesLive(1)).toBe("1 transmissão no ar");
    expect(pt.rooms.sharesLive(3)).toBe("3 transmissões no ar");
  });

  it("counts what Watch everything brings, one and many, in both languages and outside Persona 4", () => {
    const en = catalogFor("en", { persona4: true });
    const pt = catalogFor("pt-BR", { persona4: true });
    expect(en.room.stage.empty.everythingCount(1)).toBe("1 share");
    expect(en.room.stage.empty.everythingCount(3)).toBe("3 shares");
    expect(pt.room.stage.empty.everythingCount(1)).toBe("1 transmissão");
    expect(pt.room.stage.empty.everythingCount(3)).toBe("3 transmissões");
    expect(catalogs.en.room.stage.empty.everythingCount(2)).toBe("2 shares");
    expect(catalogs["pt-BR"].room.stage.empty.everythingCount(1)).toBe("1 compartilhamento");
    expect(catalogs["pt-BR"].room.stage.empty.everythingCount(2)).toBe("2 compartilhamentos");
  });

  it("fills names and share kinds into its sentences in both languages", () => {
    const en = catalogFor("en", { persona4: true });
    const pt = catalogFor("pt-BR", { persona4: true });
    expect(en.room.stage.empty.followingIdle("Bia")).toBe("Bia is off air for now.");
    expect(pt.room.stage.empty.followingIdle("Bia")).toBe("Bia está fora do ar agora.");
    expect(en.room.handOver.title("screen")).toBe("Your screen is already on air");
    expect(en.room.handOver.title("webcam")).toBe("Your webcam is already on air");
    expect(pt.room.handOver.title("screen")).toBe("Sua tela já está no ar");
    expect(pt.room.handOver.title("webcam")).toBe("Sua webcam já está no ar");
    expect(en.room.shareButtons.startingScreen).toBe("Tuning your screen in");
    expect(pt.room.shareButtons.startingWebcam).toBe("Sintonizando sua webcam");
  });

  it("keeps everything it does not reword, names included, as each language has it", () => {
    for (const locale of LOCALES) {
      const p4 = catalogFor(locale, { persona4: true });
      const base = catalogs[locale];
      expect(p4.common.close).toBe(base.common.close);
      expect(p4.rooms.noOneHere).toBe(base.rooms.noOneHere);
      expect(p4.room.bar.notHere).toBe(base.room.bar.notHere);
      expect(p4.room.stage.empty.notWatching).toBe(base.room.stage.empty.notWatching);
      expect(p4.room.ownShare.stop).toBe(base.room.ownShare.stop);
      expect(p4.room.watchToggle({ name: "Movie Night's Bia", kind: "screen", own: false, watched: true, reconnecting: false })).toBe(
        base.room.watchToggle({ name: "Movie Night's Bia", kind: "screen", own: false, watched: true, reconnecting: false }),
      );
      expect(textOf(p4.words.watchersLine(["Bia", "Caio"]))).toBe(textOf(base.words.watchersLine(["Bia", "Caio"])));
    }
    expect(textOf(catalogFor("pt-BR", { persona4: true }).words.watchersLine(["Bia", "Caio"]))).toBe("Bia e Caio assistindo");
  });

  it("is the baseline catalog itself outside Persona 4", () => {
    for (const locale of LOCALES) {
      expect(catalogFor(locale, { persona4: false })).toBe(catalogs[locale]);
    }
    expect(catalogFor("en", { persona4: false }).rooms.title).toBe("Rooms");
    expect(catalogFor("en", { persona4: false }).room.bar.here).toBe("Here");
    expect(catalogFor("pt-BR", { persona4: false }).room.stage.empty.noOneSharing).toBe("Ninguém está compartilhando ainda.");
    expect(catalogFor("pt-BR", { persona4: false }).rooms.sharesLive(3)).toBe("3 compartilhamentos ao vivo");
  });

  it("has no exclamation marks", () => {
    const collectStrings = (value: unknown): string[] => {
      if (typeof value === "string") return [value];
      if (value && typeof value === "object") return Object.values(value).flatMap(collectStrings);
      return [];
    };
    for (const locale of LOCALES) {
      for (const text of collectStrings(catalogFor(locale, { persona4: true }))) {
        expect(text, `${locale}: ${text}`).not.toContain("!");
      }
    }
  });
});
