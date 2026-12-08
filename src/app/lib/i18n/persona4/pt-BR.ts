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
    // Every other line the room shows about a share says it the same way, so no view mixes
    // "transmitir" with "compartilhar". Accessible names keep the catalog's (Bible §8).
    ownShare: {
      handedOver: "Agora transmitindo pelo seu outro dispositivo.",
      failed: (kind) => `Sua transmissão de ${kind === "screen" ? "tela" : "webcam"} não começou. Tente de novo.`,
      noteUpload: (quality) =>
        `Seu upload está lento demais para 1080p, então esta transmissão está em ${quality === "720p30" ? "720p a 30 fps" : "720p"}.`,
      noteVideoOnly: "Só vídeo. Ninguém ouve esta transmissão.",
    },
    screenNotice: {
      firefox:
        "No Firefox, a transmissão de tela envia só vídeo e pode ficar menos fluida. Um navegador Chromium, como o Chrome, envia o som também.",
    },
    handOver: {
      title: (kind) => (kind === "screen" ? "Sua tela já está no ar" : "Sua webcam já está no ar"),
      body: "Já está no ar em outra aba ou dispositivo. Parar lá e transmitir por aqui?",
      action: "Transmitir por aqui",
    },
    stage: {
      empty: {
        budgetUsedUpOwner: "Ninguém consegue assistir até o mês virar ou você aumentar o orçamento. As transmissões continuam no ar.",
        budgetUsedUpMember: "Ninguém consegue assistir até o mês virar ou o dono aumentar o orçamento. As transmissões continuam no ar.",
        followingIdle: (name) => `${name} está fora do ar agora.`,
        followingHint: "O que essa pessoa transmitir aparece aqui.",
        onlyYouSharing: "Só você está transmitindo.",
        noOneSharing: "Sem sinal ainda.",
        pickShareHint: "Escolha uma transmissão para assistir, ou assista a tudo.",
        startSharingHint: "Transmita sua tela ou webcam, e quem estiver aqui pode assistir.",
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
