// Persona 4's Brazilian Portuguese copy: the same broadcast voice as the English, laid
// over the pt-BR catalog while that appearance is on (Design Bible §8). "Transmitir" and
// "no ar" stand in for "compartilhar" and "ao vivo"; everything else is the catalog's own.

import type { Rewording } from "../reword.ts";
import type { Messages } from "../types.ts";

export const persona4PtBR: Rewording<Messages> = {
  rooms: {
    title: "Canais",
    none: "Nenhum canal ainda",
    sharesLive: (count) => `${count} ${count === 1 ? "transmissão" : "transmissões"} no ar`,
  },
  room: {
    bar: {
      here: "Equipe",
    },
    shareButtons: {
      shareScreen: "Transmitir tela",
      shareWebcam: "Transmitir webcam",
      starting: "Sintonizando…",
      screenLive: "Tela no ar",
      webcamLive: "Webcam no ar",
      startingScreen: "Sintonizando sua tela",
      startingWebcam: "Sintonizando sua webcam",
    },
    handOver: {
      title: (kind) => (kind === "screen" ? "Sua tela já está no ar" : "Sua webcam já está no ar"),
    },
    stage: {
      empty: {
        followingIdle: (name) => `${name} está fora do ar agora.`,
        noOneSharing: "Sem sinal ainda.",
        everythingCount: (count) => `${count} ${count === 1 ? "transmissão" : "transmissões"}`,
      },
    },
  },
  // The band says what the section is (`help`), so the sheet's lead says what to do there.
  owner: {
    sections: {
      people: {
        description: "Escolha alguém para mudar suas salas, ver seus dispositivos, deixar voltar ou remover.",
      },
    },
  },
};
