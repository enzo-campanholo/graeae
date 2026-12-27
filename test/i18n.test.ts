import { describe, expect, it } from "vitest";
import { catalogs } from "../src/app/lib/i18n/catalogs.ts";
import { isLanguageChoice, isLocale, LOCALES, resolveLocale } from "../src/app/lib/i18n/locale.ts";
import { fill } from "../src/app/lib/i18n/parts.ts";

describe("locale resolution", () => {
  it("picks Brazilian Portuguese for Portuguese tags", () => {
    expect(resolveLocale(["pt-BR"])).toBe("pt-BR");
    expect(resolveLocale(["pt-br"])).toBe("pt-BR");
    expect(resolveLocale(["pt_BR"])).toBe("pt-BR");
    expect(resolveLocale(["pt"])).toBe("pt-BR");
    expect(resolveLocale(["pt-PT"])).toBe("pt-BR");
  });

  it("picks the first supported language in preference order", () => {
    expect(resolveLocale(["en-US", "pt-BR"])).toBe("en");
    expect(resolveLocale(["pt-BR", "en-US"])).toBe("pt-BR");
    expect(resolveLocale(["fr-FR", "pt-BR", "en-US"])).toBe("pt-BR");
    expect(resolveLocale(["es-ES", "en-GB"])).toBe("en");
  });

  it("falls back to English when nothing matches or the list is empty", () => {
    expect(resolveLocale([])).toBe("en");
    expect(resolveLocale([undefined, null, "", "  "])).toBe("en");
    expect(resolveLocale(["ja-JP", "de-DE"])).toBe("en");
  });

  it("validates stored locale and choice values", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("pt-BR")).toBe(true);
    expect(isLocale("system")).toBe(false);
    expect(isLocale("fr")).toBe(false);

    expect(isLanguageChoice("system")).toBe(true);
    expect(isLanguageChoice("en")).toBe(true);
    expect(isLanguageChoice("pt-BR")).toBe(true);
    expect(isLanguageChoice("pt")).toBe(false);
  });
});

describe("message catalogs", () => {
  const en = catalogs.en;
  const pt = catalogs["pt-BR"];
  const textOf = (parts: readonly { text: string; strong: boolean }[]) => parts.map((p) => p.text).join("");
  const strongOf = (parts: readonly { text: string; strong: boolean }[]) =>
    parts.filter((p) => p.strong).map((p) => p.text);

  it("formats watchersLine in English and Brazilian Portuguese", () => {

    expect(textOf(en.words.watchersLine([]))).toBe("No one watching");
    expect(textOf(en.words.watchersLine(["Bia"]))).toBe("Bia watching");
    expect(textOf(en.words.watchersLine(["Bia", "Caio"]))).toBe("Bia and Caio watching");
    expect(textOf(en.words.watchersLine(["Bia", "Caio", "Duda"]))).toBe("Bia, Caio and Duda watching");
    expect(textOf(en.words.watchersLine(["Bia", "Caio", "Duda", "Edu"]))).toBe("Bia, Caio and 2\u00A0others watching");

    expect(textOf(pt.words.watchersLine([]))).toBe("Ninguém assistindo");
    expect(textOf(pt.words.watchersLine(["Bia"]))).toBe("Bia assistindo");
    expect(textOf(pt.words.watchersLine(["Bia", "Caio"]))).toBe("Bia e Caio assistindo");
    expect(textOf(pt.words.watchersLine(["Bia", "Caio", "Duda"]))).toBe("Bia, Caio e Duda assistindo");
    expect(textOf(pt.words.watchersLine(["Bia", "Caio", "Duda", "Edu"]))).toBe("Bia, Caio e mais\u00A02 assistindo");
    expect(pt.words.watchersLine(["Bia", "Caio"]).filter((p) => p.strong).map((p) => p.text)).toEqual(["Bia", "Caio"]);
  });

  it("says the end of a run of the dino game in English and Brazilian Portuguese", () => {
    const [english, portuguese] = [en.room.stage.dino.over, pt.room.stage.dino.over];
    expect(english(3187, true, { score: 3187, place: 3, of: 8 })).toBe("Game over. 3187\u00A0points, your new best in this room. Your place on the leaderboard: 3 of 8.");
    expect(english(1, false, { score: 512, place: 8, of: 8 })).toBe("Game over. 1\u00A0point. Your best in this room is 512. Your place on the leaderboard: 8 of 8.");
    expect(english(300, true, null)).toBe("Game over. 300\u00A0points, your new best in this room.");
    expect(english(0, false, null)).toBe("Game over. 0\u00A0points, not a new best in this room.");

    expect(portuguese(3187, true, { score: 3187, place: 3, of: 8 })).toBe("Fim de jogo. 3187\u00A0pontos, seu novo recorde nesta sala. Você está em 3º lugar de 8.");
    expect(portuguese(1, false, { score: 512, place: 8, of: 8 })).toBe("Fim de jogo. 1\u00A0ponto. Seu recorde nesta sala é 512. Você está em 8º lugar de 8.");
    expect(portuguese(300, true, null)).toBe("Fim de jogo. 300\u00A0pontos, seu novo recorde nesta sala.");
    expect(portuguese(250, false, null)).toBe("Fim de jogo. 250\u00A0pontos, sem novo recorde nesta sala.");
  });

  it("formats relative times and device labels per locale", () => {
    const now = Date.UTC(2026, 11, 2, 12, 0, 0);
    const min = 60_000;
    const hour = 60 * min;
    const day = 24 * hour;

    expect(en.words.timeLeft(now + 7 * day, now)).toBe("in 7\u00A0days");
    expect(en.words.timeRemaining(now + 10 * min, now)).toBe("10\u00A0minutes left");
    expect(en.words.timeRemaining(now + 30_000, now)).toBe("a minute left");
    expect(en.words.timeAgo(now - 5_000, now)).toBe("just now");
    expect(en.words.timeAgo(now - min, now)).toBe("a minute ago");
    expect(en.words.timeAgo(now - 3 * hour, now)).toBe("3\u00A0hours ago");
    expect(en.words.timeAgo(now - 21 * day, now)).toBe("3\u00A0weeks ago");
    expect(en.words.timeAgo(now - 90 * day, now)).toBe("3\u00A0months ago");

    expect(pt.words.timeLeft(now + 7 * day, now)).toBe("em 7\u00A0dias");
    expect(pt.words.timeLeft(now + 30_000, now)).toBe("em um minuto");
    expect(pt.words.timeRemaining(now + 10 * min, now)).toBe("10\u00A0minutos restantes");
    expect(pt.words.timeRemaining(now + 30_000, now)).toBe("1\u00A0minuto restante");
    expect(pt.words.timeAgo(now - 5_000, now)).toBe("agora mesmo");
    expect(pt.words.timeAgo(now - min, now)).toBe("há um minuto");
    expect(pt.words.timeAgo(now - 3 * hour, now)).toBe("há 3\u00A0horas");
    expect(pt.words.timeAgo(now - 21 * day, now)).toBe("há 3\u00A0semanas");
    expect(pt.words.timeAgo(now - 90 * day, now)).toBe("há 3\u00A0meses");

    expect(en.words.deviceLabel("Chrome", "Windows")).toBe("Chrome on Windows");
    expect(en.words.deviceLabel("Unknown", "Linux")).toBe("A browser on Linux");
    expect(en.words.deviceLabel("", "Unknown")).toBe("A browser");

    expect(pt.words.deviceLabel("Chrome", "Windows")).toBe("Chrome no Windows");
    expect(pt.words.deviceLabel("Unknown", "Linux")).toBe("Um navegador no Linux");
    expect(pt.words.deviceLabel("", "Unknown")).toBe("Um navegador");
  });

  it("formats gigabytes, whole numbers, lists, USD amounts, and UTC days per locale", () => {
    const dec15 = Date.UTC(2026, 11, 15, 0, 0, 0);

    expect(en.words.gigabytes(1000)).toBe("1,000\u00A0GB");
    expect(en.words.gigabytes(0.4)).toBe("0.4\u00A0GB");
    expect(en.words.wholeNumber(1000)).toBe("1,000");
    expect(textOf(en.words.andList([]))).toBe("");
    expect(textOf(en.words.andList(["Den"]))).toBe("Den");
    expect(strongOf(en.words.andList(["Den"]))).toEqual(["Den"]);
    expect(textOf(en.words.andList(["Den", "Late"]))).toBe("Den and Late");
    expect(strongOf(en.words.andList(["Den", "Late"]))).toEqual(["Den", "Late"]);
    expect(textOf(en.words.andList(["A", "B", "C"]))).toBe("A, B and C");
    expect(strongOf(en.words.andList(["A", "B", "C"]))).toEqual(["A", "B", "C"]);
    expect(en.words.dollars(50)).toBe("$50.00");
    expect(en.words.day(dec15)).toBe("15 December");

    expect(pt.words.gigabytes(1000)).toBe("1.000\u00A0GB");
    expect(pt.words.gigabytes(0.4)).toBe("0,4\u00A0GB");
    expect(pt.words.wholeNumber(1000)).toBe("1.000");
    expect(textOf(pt.words.andList([]))).toBe("");
    expect(textOf(pt.words.andList(["Sala 1"]))).toBe("Sala 1");
    expect(strongOf(pt.words.andList(["Sala 1"]))).toEqual(["Sala 1"]);
    expect(textOf(pt.words.andList(["Sala 1", "Sala 2"]))).toBe("Sala 1 e Sala 2");
    expect(strongOf(pt.words.andList(["Sala 1", "Sala 2"]))).toEqual(["Sala 1", "Sala 2"]);
    expect(textOf(pt.words.andList(["A", "B", "C"]))).toBe("A, B e C");
    expect(strongOf(pt.words.andList(["A", "B", "C"]))).toEqual(["A", "B", "C"]);
    expect(pt.words.dollars(50)).toMatch(/^US\$\s?50,00$/);
    expect(pt.words.day(dec15)).toBe("15 de dezembro");
    expect(pt.words.day(Date.UTC(2027, 0, 1))).toBe("1º de janeiro");
    expect(pt.words.day(Date.UTC(2027, 0, 11))).toBe("11 de janeiro");
    expect(pt.room.stage.empty.budgetUsedUpMember(pt.words.day(Date.UTC(2027, 0, 1)))).toMatch(/^Dá para assistir de novo em 1º de janeiro, /);
  });

  it("builds whole sentences around their values, set apart, per locale", () => {
    const six = ["Bia", "Caio", "Duda", "Edu", "Fê", "Gil"];
    const seven = [...six, "Hana"];
    expect(textOf(en.words.namesLine(["Bia"]))).toBe("Bia");
    expect(strongOf(en.words.namesLine(["Bia"]))).toEqual(["Bia"]);
    expect(textOf(en.words.namesLine(six))).toBe("Bia, Caio, Duda, Edu, Fê and Gil");
    expect(strongOf(en.words.namesLine(six))).toEqual(six);
    expect(textOf(en.words.namesLine(seven))).toBe("Bia, Caio, Duda, Edu, Fê and 2\u00A0others");
    expect(strongOf(en.words.namesLine(seven))).toEqual(six.slice(0, 5));
    expect(textOf(pt.words.namesLine(six))).toBe("Bia, Caio, Duda, Edu, Fê e Gil");
    expect(textOf(pt.words.namesLine(seven))).toBe("Bia, Caio, Duda, Edu, Fê e mais\u00A02");
    expect(strongOf(pt.words.namesLine(seven))).toEqual(six.slice(0, 5));

    const stays = en.owner.rooms.addressStays("graeae.example/r/den");
    expect(textOf(stays)).toBe("The address stays graeae.example/r/den");
    expect(strongOf(stays)).toEqual(["graeae.example/r/den"]);
    const staysPt = pt.owner.rooms.addressStays("graeae.example/r/den");
    expect(textOf(staysPt)).toBe("O endereço continua graeae.example/r/den");
    expect(strongOf(staysPt)).toEqual(["graeae.example/r/den"]);

    expect(strongOf(en.setup.secretUnusable("SETUP_SECRET", ".secrets"))).toEqual(["SETUP_SECRET", ".secrets"]);
    expect(textOf(en.setup.secretUnusable("SETUP_SECRET", ".secrets"))).toContain("this instance’s SETUP_SECRET is missing or shorter than 32\u00A0characters.");
    expect(strongOf(pt.setup.secretUnusable("SETUP_SECRET", ".secrets"))).toEqual(["SETUP_SECRET", ".secrets"]);
    expect(textOf(pt.setup.secretUnusable("SETUP_SECRET", ".secrets"))).toContain("o SETUP_SECRET desta instância está faltando ou tem menos de 32\u00A0caracteres.");
    // The word on the dashboard's own button, which no language translates.
    for (const { setup } of [en, pt]) {
      expect(textOf(setup.secretUnusable("SETUP_SECRET", ".secrets"))).toMatch(/\bRotate\b/);
      expect(textOf(setup.whereToFix(".secrets"))).toMatch(/\bRotate\b/);
    }
    expect(strongOf(en.setup.whereToFix(".secrets"))).toEqual([".secrets"]);
    expect(textOf(en.setup.whereToFix(".secrets"))).toContain("put them in .secrets and deploy again instead.");
    expect(strongOf(pt.setup.whereToFix(".secrets"))).toEqual([".secrets"]);
    expect(textOf(pt.setup.whereToFix(".secrets"))).toContain("colocar os segredos no .secrets e fazer o deploy de novo.");
    expect([en.setup.unset(1), en.setup.unset(2)]).toEqual(["This secret isn’t set.", "These secrets aren’t set."]);
    expect([pt.setup.unset(1), pt.setup.unset(2)]).toEqual(["Este segredo não foi definido.", "Estes segredos não foram definidos."]);
    expect(textOf(fill("Leave {toString} alone, fill {file}.", { file: ".secrets" }))).toBe("Leave {toString} alone, fill .secrets.");

    const adds = en.owner.usage.raise.adds("$50.00");
    expect(textOf(adds)).toBe("This can add up to $50.00 a month to your Cloudflare bill.");
    expect(strongOf(adds)).toEqual(["$50.00"]);
    expect(textOf(en.owner.usage.raise.addsZero("$0.00", "1,000"))).toBe(
      "This adds $0.00 to your Cloudflare bill. It stays within the 1,000\u00A0GB Cloudflare includes each month.",
    );
    expect(textOf(pt.owner.usage.raise.adds("US$ 50,00"))).toBe("Isso pode somar até US$ 50,00 por mês à sua fatura da Cloudflare.");

    expect(textOf(en.removal.action("Jo"))).toBe("Remove Jo");
    expect(strongOf(en.removal.action("Jo"))).toEqual(["Jo"]);
    expect(textOf(pt.removal.action("Jo"))).toBe("Remover Jo");
    expect(strongOf(pt.removal.action("Jo"))).toEqual(["Jo"]);

    expect(textOf(en.invite.joinAs("Jo"))).toBe("Join as Jo");
    expect(strongOf(en.invite.joinAs("Jo"))).toEqual(["Jo"]);
    expect(textOf(pt.invite.joinAs("Jo"))).toBe("Entrar como Jo");
    expect(strongOf(pt.invite.joinAs("Jo"))).toEqual(["Jo"]);

    expect(textOf(en.room.stage.empty.followingIdle("Bia"))).toBe("Bia isn’t sharing anything now.");
    expect(strongOf(en.room.stage.empty.followingIdle("Bia"))).toEqual(["Bia"]);
    expect(textOf(pt.room.stage.empty.followingIdle("Bia"))).toBe("Bia não está compartilhando nada agora.");
    expect(strongOf(pt.room.stage.empty.followingIdle("Bia"))).toEqual(["Bia"]);

    expect(textOf(en.owner.invites.copiedStatus("Jo", "in 7\u00A0days"))).toBe(
      "Jo’s link is on your clipboard. Send it to them. It works once and expires in 7\u00A0days.",
    );
    expect(strongOf(en.owner.invites.copiedStatus("Jo", "in 7\u00A0days"))).toEqual(["Jo"]);
    expect(textOf(pt.owner.invites.readyStatus("Jo", "em 7\u00A0dias"))).toBe(
      "O link de Jo está pronto. Copie e envie para essa pessoa. Ele funciona uma vez e expira em 7\u00A0dias.",
    );
    expect(strongOf(pt.owner.invites.readyStatus("Jo", "em 7\u00A0dias"))).toEqual(["Jo"]);

    const presentEn = en.owner.people.presentIn(en.words.andList(["Den", "Late"]));
    expect(textOf(presentEn)).toBe("Present in Den and Late");
    expect(strongOf(presentEn)).toEqual(["Den", "Late"]);
    const presentPt = pt.owner.people.presentIn(pt.words.andList(["Sala 1", "Sala 2"]));
    expect(textOf(presentPt)).toBe("Presente em Sala 1 e Sala 2");
    expect(strongOf(presentPt)).toEqual(["Sala 1", "Sala 2"]);

    const inRoomsEn = en.removal.inRoomsNow("Bia", en.words.andList(["Den", "Late"]));
    expect(textOf(inRoomsEn)).toBe(
      "Bia is in Den and Late now. Within about 2\u00A0seconds, every page of theirs will say “Nothing here”.",
    );
    expect(strongOf(inRoomsEn)).toEqual(["Bia", "Den", "Late"]);
    const fromRoomPt = pt.removal.fromRoomTitle("Bia", "Sala 1");
    expect(textOf(fromRoomPt)).toBe("Remover Bia de Sala 1?");
    expect(strongOf(fromRoomPt)).toEqual(["Bia", "Sala 1"]);
  });

  it("formats removal share summaries with grammatical agreement", () => {
    expect(textOf(en.removal.sharingEnds([{ roomName: "Den", kinds: ["screen"] }], true))).toBe(
      "Their screen share there ends for everyone watching.",
    );
    expect(textOf(en.removal.sharingEnds([{ roomName: "Den", kinds: ["screen", "webcam"] }], true))).toBe(
      "Their screen and webcam shares there end for everyone watching.",
    );
    const enMulti = en.removal.sharingEnds(
      [
        { roomName: "Den", kinds: ["screen"] },
        { roomName: "Late", kinds: ["webcam"] },
      ],
      false,
    );
    expect(textOf(enMulti)).toBe("Their screen share in Den and webcam share in Late end for everyone watching.");
    expect(strongOf(enMulti)).toEqual(["Den", "Late"]);

    expect(textOf(pt.removal.sharingEnds([{ roomName: "Sala 1", kinds: ["screen"] }], true))).toBe(
      "O compartilhamento de tela lá será encerrado para quem estiver assistindo.",
    );
    expect(textOf(pt.removal.sharingEnds([{ roomName: "Sala 1", kinds: ["screen", "webcam"] }], true))).toBe(
      "Os compartilhamentos de tela e webcam lá serão encerrados para quem estiver assistindo.",
    );
    const ptMulti = pt.removal.sharingEnds(
      [
        { roomName: "Sala 1", kinds: ["screen"] },
        { roomName: "Sala 2", kinds: ["webcam"] },
      ],
      false,
    );
    expect(textOf(ptMulti)).toBe(
      "O compartilhamento de tela em Sala 1 e o compartilhamento de webcam em Sala 2 serão encerrados para quem estiver assistindo.",
    );
    expect(strongOf(ptMulti)).toEqual(["Sala 1", "Sala 2"]);
  });

  it("formats watch toggle labels across own/other and screen/webcam", () => {
    expect(textOf(en.room.watchToggle({ name: "Bia", kind: "screen", own: false, watched: false, reconnecting: false }))).toBe("Watch Bia’s screen");
    expect(textOf(en.room.watchToggle({ name: "Bia", kind: "webcam", own: true, watched: true, reconnecting: true }))).toBe("Stop watching your webcam, reconnecting");

    expect(textOf(pt.room.watchToggle({ name: "Bia", kind: "screen", own: false, watched: false, reconnecting: false }))).toBe("Assistir à tela de Bia");
    expect(textOf(pt.room.watchToggle({ name: "Bia", kind: "webcam", own: true, watched: true, reconnecting: true }))).toBe("Parar de assistir à sua webcam, reconectando");

    // The name is set apart, so a tooltip can isolate it; the button is named by the joined text.
    expect(
      strongOf(en.room.watchToggle({ name: "Bia", kind: "screen", own: false, watched: false, reconnecting: false })),
    ).toEqual(["Bia"]);
    expect(strongOf(pt.room.stage.audio.mute("Bia", "screen"))).toEqual(["Bia"]);
    expect(textOf(pt.room.stage.audio.mute("Bia", "screen"))).toBe("Silenciar a tela de Bia");
    // The empty stage's choices: the words the row shows, in its order, after "Watch".
    expect(en.room.stage.empty.watchShareLabel("Bia", "screen")).toBe("Watch Bia, screen");
    expect(pt.room.stage.empty.watchShareLabel("Bia", "screen")).toBe("Assistir: Bia, tela");
  });

  it("keeps static strings free of exclamation marks across every locale", () => {
    const collectStrings = (value: unknown): string[] => {
      if (typeof value === "string") return [value];
      if (value && typeof value === "object") return Object.values(value).flatMap(collectStrings);
      return [];
    };

    for (const locale of LOCALES) {
      const strings = collectStrings(catalogs[locale]);
      expect(strings.length).toBeGreaterThan(50);
      for (const text of strings) {
        expect(text, `${locale}: ${text}`).not.toContain("!");
      }
    }
  });
});
