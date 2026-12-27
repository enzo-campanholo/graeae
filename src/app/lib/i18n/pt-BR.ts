// Brazilian Portuguese catalog for graeae.
// Follows the app's voice (plain, warm, literal, no exclamation marks) and GLOSSARY.md
// domain vocabulary (instância, dono, membro, dispositivo, convite, sala, acesso,
// presente, compartilhamento, ao vivo, assistir, palco, uso, orçamento de uso, ranking).

import { fill, plain } from "./parts.ts";
import type { Messages, Part } from "./types.ts";

function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} e ${words.at(-1)}`;
}

function andList(names: readonly string[]): Part[] {
  const parts: Part[] = [];
  names.forEach((name, i) => {
    if (i > 0) parts.push({ text: i === names.length - 1 ? " e " : ", ", strong: false });
    parts.push({ text: name, strong: true });
  });
  return parts;
}

function joinParts(items: readonly (readonly Part[])[]): Part[] {
  const parts: Part[] = [];
  items.forEach((item, i) => {
    if (i > 0) parts.push({ text: i === items.length - 1 ? " e " : ", ", strong: false });
    parts.push(...item);
  });
  return parts;
}

function span(left: number): { text: string; plural: boolean } {
  const days = Math.round(left / 86_400_000);
  if (days >= 2) return { text: `${days}\u00A0dias`, plural: true };
  const hours = Math.round(left / 3_600_000);
  if (hours >= 2) return { text: `${hours}\u00A0horas`, plural: true };
  const minutes = Math.round(left / 60_000);
  return minutes >= 2 ? { text: `${minutes}\u00A0minutos`, plural: true } : { text: "um minuto", plural: false };
}

function shareWord(kind: "screen" | "webcam"): string {
  return kind === "screen" ? "tela" : "webcam";
}

// Given the slot "{name}" in place of a name, these make a sentence for `fill()`, which
// sets the name apart (a button names it in full; its tooltip isolates it in `<bdi>`).
function shareDefinite(name: string, kind: "screen" | "webcam"): string {
  return `a ${shareWord(kind)} de ${name}`;
}

function shareOf(name: string, kind: "screen" | "webcam"): string {
  return `da ${shareWord(kind)} de ${name}`;
}

function shareTo(name: string, kind: "screen" | "webcam"): string {
  return `à ${shareWord(kind)} de ${name}`;
}

export const ptBR: Messages = {
  common: {
    close: "Fechar",
    cancel: "Cancelar",
    save: "Salvar",
    saved: "Salvo",
    copy: "Copiar",
    copied: "Copiado",
    linkCopied: "Link copiado",
    copyAgain: "Copiar de novo",
    copyLink: "Copiar link",
    forget: "Esquecer",
    keep: "Manter",
    dismiss: "Dispensar",
    loading: "Carregando",
    owner: "Dono",
    member: "Membro",
    you: "Você",
    ownerPage: "Página do dono",
    rooms: "Salas",
    pageTitle: (page) => `${page} · graeae`,
    ownerSectionTitle: (section) => `${section} · Dono · graeae`,
  },
  nothingHere: {
    title: "Nada por aqui",
    body: "Se alguém te mandou um link, peça um novo.",
    before: "Já esteve aqui antes?",
    goToGraeae: "Ir para o graeae",
  },
  invite: {
    title: "Convite",
    heading: "Seu convite para o graeae",
    joinAs: (name) => fill("Entrar como {name}", { name }),
    remember: "O graeae vai reconhecer você neste navegador.",
    unreached: "Não foi possível falar com o graeae. Confira sua conexão e tente de novo.",
    tryAgain: "Tentar de novo",
  },
  setup: {
    title: "Configuração",
    heading: "Configurar o graeae",
    body: "Cole o segredo de configuração que você usou no deploy do graeae, e este navegador passa a ser o do dono.",
    secret: "Segredo de configuração",
    nameHint: "O nome que todo mundo vê nas suas salas. Se ficar vazio, vai ser “Owner”.",
    submit: "Configurar",
    secretEmpty: "Cole o segredo de configuração.",
    secretWrong: "Esse não é o segredo de configuração. Copie de novo de onde você guardou.",
    secretUnusable: (secret, file) =>
      fill(
        "Nenhum segredo funciona ainda: o {secret} desta instância está faltando ou tem menos de 32\u00A0caracteres. No painel da Cloudflare, abra Settings › Variables and Secrets deste Worker, clique em Rotate (ou adicione o segredo), cole um mais longo e clique em Deploy. Ou coloque no {file} e faça o deploy de novo. Depois, tente de novo.",
        { secret, file },
      ),
    mediaTitle: "Segredos para corrigir",
    mediaHeading: "Este navegador é seu, mas ainda não dá para compartilhar",
    parts: { "media server": "Servidor de mídia", relay: "Retransmissor" },
    secretsLabel: "Segredos",
    unset: (count) => (count === 1 ? "Este segredo não foi definido." : "Estes segredos não foram definidos."),
    refused: {
      "media server": "A Cloudflare recusa estes segredos. Confira se os dois são do mesmo aplicativo.",
      relay: "A Cloudflare recusa estes segredos. Confira se os dois são da mesma chave.",
    },
    takesAMinute: "Se você acabou de criar o aplicativo, a Cloudflare pode levar um minuto para reconhecê-lo: espere e verifique de novo.",
    openPage: (page) => `Abrir ${page} no painel`,
    whereToFix: (file) =>
      fill(
        "Corrija no painel da Cloudflare: abra Settings › Variables and Secrets deste Worker, clique em Rotate em cada um (ou adicione), cole o valor certo e clique em Deploy. Se você faz o deploy pela linha de comando, também pode colocar os segredos no {file} e fazer o deploy de novo.",
        { file },
      ),
    checkAgain: "Verificar de novo",
    stillWrong: "Verificado de novo. Ainda não dá para compartilhar.",
    goToRooms: "Ir para as salas",
    goToRoom: "Ir para a sala",
  },
  rooms: {
    title: "Salas",
    noOneHere: "Ninguém aqui",
    sharesLive: (count) => `${count} ${count === 1 ? "compartilhamento" : "compartilhamentos"} ao vivo`,
    emptyTitle: "Nenhuma sala ainda",
    emptyBody: "Peça ao dono acesso a uma sala. Assim que você tiver, ela abre aqui.",
  },
  you: {
    title: "Você",
    displayName: {
      title: "Nome de exibição",
      description: "O nome que todo mundo vê nas suas salas.",
      failed: "Não foi possível salvar seu nome. Tente de novo.",
    },
    devices: {
      title: "Dispositivos",
      description: "Navegadores em que o graeae reconhece você.",
      listLabel: "Seus dispositivos",
      thisDevice: "Este dispositivo",
      lastUsed: (ago) => `Último uso ${ago}`,
      confirmThis: "Voltar neste navegador exige um novo convite.",
      confirmOther: "Usá-lo de novo exige um novo convite.",
      forgetThis: "Esquecer este dispositivo",
      forgetLabel: (device) => `Esquecer ${device}`,
      add: "Adicionar dispositivo",
      addFailed: "Não foi possível criar o link. Tente de novo.",
      forgetFailed: "Não foi possível esquecer o dispositivo. Tente de novo.",
      linkRegionLabel: "Link para outro navegador",
      expiredHeading: "Esse link expirou",
      expiredBody: "Clique em Adicionar dispositivo para gerar um novo.",
      copiedHeading: "O link está na sua área de transferência",
      readyHeading: "Seu link está pronto",
      copiedBody: (expires) => `Abra no seu outro navegador. Ele funciona uma vez e expira ${expires}.`,
      readyBody: (expires) => `Copie e abra no seu outro navegador. Ele funciona uma vez e expira ${expires}.`,
    },
    appearance: {
      title: "Aparência",
      options: {
        dark: "Escuro",
        light: "Claro",
        system: "Seguir sistema",
      },
    },
    language: {
      title: "Idioma",
      matchBrowser: "Seguir navegador",
    },
    shortcuts: {
      title: "Atalhos de teclado",
      description: "Em uma sala, teclas únicas ocultam ou mostram a barra, compartilham sua tela e abrem uma surpresa.",
      descriptionNoScreen: "Em uma sala, teclas únicas ocultam ou mostram a barra e abrem uma surpresa.",
      options: { on: "Ativados", off: "Desativados" },
    },
  },
  room: {
    news: {
      here: (name) => `${name} chegou`,
      left: (name) => `${name} saiu`,
      live: (name, kind) => `A ${shareWord(kind)} de ${name} está ao vivo`,
      watching: (name, kind) => `${name} está assistindo à sua ${shareWord(kind)}`,
    },
    bar: {
      peopleLabel: "Pessoas",
      hide: "Ocultar a barra",
      show: "Mostrar a barra",
      here: "Aqui",
      notHere: "Ausentes",
      youTag: "você",
      reconnectingTag: "reconectando",
      sharingTag: "compartilhando",
      follow: (name, { sharing, reconnecting }) =>
        fill(["Acompanhar {name}", sharing && "compartilhando", reconnecting && "reconectando"].filter(Boolean).join(", "), { name }),
    },
    shortcuts: {
      groupLabel: "Assistir",
      webcams: "Assistir a todas as webcams",
      everything: "Assistir a tudo",
      nothing: "Não assistir a nada",
    },
    shareKind: shareWord,
    shareButtons: {
      shareScreen: "Compartilhar tela",
      shareWebcam: "Compartilhar webcam",
      starting: "Iniciando…",
      screenLive: "Tela ao vivo",
      webcamLive: "Webcam ao vivo",
      startingScreen: "Iniciando compartilhamento de tela…",
      startingWebcam: "Iniciando compartilhamento de webcam…",
    },
    watchToggle: ({ name, kind, own, watched, reconnecting }) => {
      const target = own ? `à sua ${shareWord(kind)}` : shareTo("{name}", kind);
      return fill(`${watched ? "Parar de assistir" : "Assistir"} ${target}${reconnecting ? ", reconectando" : ""}`, { name });
    },
    ownShare: {
      stop: "Parar",
      stopLabel: (kind) => `Parar de compartilhar sua ${shareWord(kind)}`,
      audioToggle: (kind, on) =>
        on ? `Desativar o áudio da sua ${shareWord(kind)}` : `Ativar o áudio da sua ${shareWord(kind)}`,
      previewLabel: (kind, hasPicture) => {
        const what = `Sua ${shareWord(kind)}`;
        return hasPicture ? what : `${what}, sem imagem`;
      },
      handedOver: "Agora você está compartilhando pelo seu outro dispositivo.",
      failed: (kind, why) => {
        if (why === "refused") return "O graeae não tem permissão para usar sua câmera. Libere na barra de endereço e compartilhe de novo.";
        if (why === "missing") return "Nenhuma câmera encontrada. Conecte uma e compartilhe de novo.";
        if (why === "held") return "Outro programa pode estar usando sua câmera. Feche-o e compartilhe de novo.";
        if (why === "system")
          return kind === "screen"
            ? "Seu sistema não deixa este navegador capturar a tela. Libere nas configurações do sistema e compartilhe de novo."
            : "Seu sistema não deixa este navegador usar a câmera. Libere nas configurações do sistema e compartilhe de novo.";
        return `Seu compartilhamento de ${shareWord(kind)} não começou. Tente de novo.`;
      },
      camera: {
        turn: (to) => (to === "front" ? "Trocar para a câmera frontal" : "Trocar para a câmera traseira"),
        switchTo: (name) => `Trocar para ${name}`,
        switch: "Trocar de câmera",
        title: "Câmera",
        numbered: (number) => `Câmera ${number}`,
        failed: (why) => {
          if (why === "refused") return "O graeae não tem permissão para usar essa câmera. Libere na barra de endereço e troque de novo.";
          if (why === "missing") return "Essa câmera não está mais conectada. Conecte-a e troque de novo.";
          if (why === "held") return "Outro programa pode estar usando essa câmera. Feche-o e troque de novo.";
          if (why === "system") return "Seu sistema não deixa este navegador usar essa câmera. Libere nas configurações do sistema e troque de novo.";
          return "Essa câmera não ligou. Tente de novo.";
        },
        another: "A câmera que você escolheu não está conectada, então esta é outra.",
      },
      change: "Trocar o que você compartilha",
      changeFailed: (why) =>
        why === "system"
          ? "Seu sistema não deixa este navegador capturar a tela. Libere nas configurações do sistema e troque de novo."
          : "Não começou, então você continua compartilhando a mesma coisa. Tente de novo.",
      note48Dismiss: "Dispensar o aviso sobre 48\u00A0fps",
      note48:
        "Capturando a 48\u00A0fps. O Windows limita a captura em monitores de 144\u00A0Hz. Mude para 120\u00A0Hz para ter 60\u00A0fps.",
      noteUploadDismiss: "Dispensar o aviso sobre seu upload",
      noteUpload: (quality) =>
        `Seu upload está lento demais para 1080p, então este compartilhamento está em ${quality === "720p30" ? "720p a 30\u00A0fps" : "720p"}.`,
      noteVideoOnly: "Só vídeo. Ninguém ouve este compartilhamento.",
      noteUnsent: "Só vídeo, porque este compartilhamento começou sem som. Pare e compartilhe de novo para enviar o som.",
      noteSoftware: "Codificado por software, o que usa mais CPU e pode deixar seu jogo mais lento.",
    },
    screenNotice: {
      title: "Antes de escolher",
      action: "Escolher o que compartilhar",
      firefox:
        "No Firefox, o compartilhamento de tela envia só vídeo e pode ficar menos fluido. Um navegador Chromium, como o Chrome, envia o som também.",
      chromium: "Uma aba ou a janela de um jogo envia o próprio som. Uma tela inteira envia só vídeo.",
    },
    handOver: {
      title: (kind) => (kind === "screen" ? "Sua tela já está ao vivo" : "Sua webcam já está ao vivo"),
      body: "Já está ao vivo em outra aba ou dispositivo. Parar lá e compartilhar por aqui?",
      action: "Compartilhar por aqui",
    },
    stage: {
      label: "Palco",
      skipTo: "Pular para o palco",
      reconnecting: "Reconectando…",
      otherShares: "Outros compartilhamentos",
      empty: {
        budgetUsedUp: "O orçamento de uso deste mês acabou.",
        budgetUsedUpOwner: (day) =>
          `Dá para assistir de novo em ${day}, ou assim que você aumentar o orçamento. Os compartilhamentos continuam ao vivo.`,
        budgetUsedUpMember: (day) =>
          `Dá para assistir de novo em ${day}, ou assim que o dono aumentar o orçamento. Os compartilhamentos continuam ao vivo.`,
        raiseInUsage: "Aumentar em Uso",
        followingIdle: (name) => fill("{name} não está compartilhando nada agora.", { name }),
        followingHint: "O que essa pessoa compartilhar aparece aqui.",
        notWatching: "Você ainda não está assistindo a nada.",
        onlyYouSharing: "Só você está compartilhando.",
        noOneSharing: "Ninguém está compartilhando ainda.",
        shareEnded: (name, kind) =>
          name === null
            ? fill(`Seu compartilhamento de ${shareWord(kind)} terminou.`, {})
            : fill(`O compartilhamento de ${shareWord(kind)} de {name} terminou.`, { name }),
        didNotOpen: (name, kind) => (name === null ? fill(`Sua ${shareWord(kind)} não abriu.`, {}) : fill(`A ${shareWord(kind)} de {name} não abriu.`, { name })),
        pickAgainHint: "Escolha de novo para tentar outra vez.",
        whoeverCanWatch: "Quem estiver aqui pode assistir ao que você compartilha.",
        pickShareHint: "Escolha um compartilhamento para assistir ou assista a tudo.",
        startSharingHint: "Compartilhe sua tela ou webcam para quem estiver aqui assistir.",
        startSharingWebcamHint: "Compartilhe sua webcam para quem estiver aqui assistir.",
        watchShareLabel: (name, kind) => `Assistir: ${name}, ${shareWord(kind)}`,
        watchEverything: "Assistir a tudo",
      },
      dino: {
        open: "Me surpreenda",
        failed: "Não foi possível carregar. Recarregue a página para tentar de novo.",
        label: "Jogo do dinossauro",
        space: "Espaço",
        down: "Seta para baixo",
        jump: "Pular",
        duck: "Abaixar",
        leaderboard: "Ranking",
        place: (n) => `${n}º`,
        over: (score, newBest, yours) =>
          [
            `Fim de jogo. ${score}\u00A0${score === 1 ? "ponto" : "pontos"}${newBest ? ", seu novo recorde nesta sala" : yours ? "" : ", sem novo recorde nesta sala"}.`,
            ...(yours && !newBest ? [`Seu recorde nesta sala é ${yours.score}.`] : []),
            ...(yours ? [`Você está em ${yours.place}º lugar de ${yours.of}.`] : []),
          ].join(" "),
      },
      budgetStrip: {
        past: (level) => `O uso passou de ${level} do orçamento de uso deste mês.`,
        stopsWhenOut: "Quando acabar, ninguém consegue assistir.",
        usageLink: "Uso",
      },
      tile: {
        focus: (name, kind) => fill(`Focar ${shareDefinite("{name}", kind)}`, { name }),
        unfocus: "Mostrar o que você está assistindo",
        leaveFullscreen: "Sair da tela cheia",
        fullscreen: (name, kind) => fill(`Mostrar ${shareDefinite("{name}", kind)} em tela cheia`, { name }),
        stopWatching: (name, kind) => fill(`Parar de assistir ${shareTo("{name}", kind)}`, { name }),
        videoOnlyTag: "só vídeo",
        mutedTag: "sem som",
        receivedAtSr: "Recebendo em",
        pictureLabel: (name, kind, state) => {
          const base = `${kind === "screen" ? "Tela" : "Webcam"} de ${name}`;
          if (state === "connecting") return `${base}, conectando`;
          if (state === "noPicture") return `${base}, sem imagem`;
          return base;
        },
        clickForSound: "Clique para ativar o som",
        clickForSoundLabel: (name, kind) => fill(`Clique para ouvir o som ${shareOf("{name}", kind)}`, { name }),
      },
      audio: {
        mute: (name, kind) => fill(`Silenciar ${shareDefinite("{name}", kind)}`, { name }),
        unmute: (name, kind) => fill(`Ativar o som ${shareOf("{name}", kind)}`, { name }),
        volumeOf: (name, kind) => `Volume ${shareOf(name, kind)}`,
        volumeValue: (volume, muted) => (muted ? `${volume}%, sem som` : `${volume}%`),
        hearEvery: "Ouvir todos os compartilhamentos de novo",
        hearOnly: (name, kind) => fill(`Ouvir só ${shareDefinite("{name}", kind)}`, { name }),
      },
      quality: {
        groupLabel: (name, kind) => `Qualidade ${shareOf(name, kind)}`,
        auto: "Auto",
      },
    },
  },
  owner: {
    navLabel: "Página do dono",
    releasesLabel: (release) => `${release}, versões do graeae no GitHub`,
    loadFailed: "Não foi possível carregar esta seção. Recarregue a página para tentar de novo.",
    sections: {
      people: {
        label: "Pessoas",
        description: "Todo mundo que você deixou entrar, com as salas, os dispositivos e a última visita de cada um.",
      },
      invites: {
        label: "Convites",
        description: "Convide alguém pelo nome e veja os convites que ninguém usou ainda.",
      },
      rooms: {
        label: "Salas",
        description: "Renomeie uma sala ou crie uma nova. O endereço de uma sala nunca muda.",
      },
      usage: {
        label: "Uso",
        description: "O que os membros assistiram neste mês, em relação ao seu orçamento de uso.",
      },
    },
    meter: {
      title: "Uso",
      ariaLabel: "Uso neste mês",
      of: (budget) => `de ${budget}`,
      valueText: (used, budget) => `${used} de ${budget}`,
    },
    people: {
      membersLabel: "Membros",
      hereNowCount: (count) => `${count} aqui agora`,
      hereNow: "Aqui agora",
      noDevice: "Sem dispositivo",
      ownerTag: "dono",
      stillStopping: (name) => fill("Ainda tentando encerrar o que {name} estava compartilhando e assistindo.", { name }),
      removedNote: (name) => fill("Você removeu {name} do graeae. Os dispositivos dessa pessoa foram esquecidos.", { name }),
      nobodyElse: "Ninguém mais ainda. Quem você convidar aparece aqui assim que clicar em Entrar.",
      onlyYouSoFar: "Só você por enquanto",
      summary: (total, hereNow) => `${total} membros, ${hereNow} aqui agora`,
      pickHint: "Escolha alguém para mudar as salas, ver os dispositivos, deixar entrar de novo ou remover.",
      ownerSubtitle: "O dono, com acesso a todas as salas",
      notInAnyRoom: "Não está em nenhuma sala agora",
      presentIn: (rooms) => fill("Presente em {rooms}", { rooms }),
      hereTag: "aqui",
      devicesHeading: "Dispositivos",
      noDeviceLeft: "Não sobrou nenhum dispositivo. “Deixar entrar de novo” cria um novo convite.",
      forgetOwnWarning: "Este navegador vai perder o acesso.",
      letBackIn: "Deixar entrar de novo",
      removeFromGraeae: "Remover do graeae",
      letBackInCopied: (name) => fill("O link de {name} está na sua área de transferência", { name }),
      letBackInReady: (name) => fill("O link de {name} está pronto", { name }),
      letBackInHint: (expires) =>
        `Ao usar o link, os outros dispositivos dessa pessoa são esquecidos, mas ela mantém o nome e o acesso às salas. Ele funciona uma vez e expira ${expires}.`,
      cancelInvite: "Cancelar convite",
      inviteFailed: "Não foi possível criar o convite. Tente de novo.",
    },
    invites: {
      pendingLabel: "Convites pendentes",
      notUsedYet: "Ainda não usados",
      newInvite: "Novo convite",
      empty: "Nenhum convite pendente. Quem você convidar aparece em Pessoas assim que clicar em Entrar.",
      namePlaceholder: "Ana",
      createAndCopy: "Criar e copiar link",
      createFailed: "Não foi possível criar o convite. Confira o nome e as salas e tente de novo.",
      nameMissing: "Digite o nome da pessoa.",
      roomsMissing: "Escolha pelo menos uma sala.",
      copiedStatus: (name, expires) =>
        fill("O link de {name} está na sua área de transferência. Envie para essa pessoa. Ele funciona uma vez e expira {expires}.", {
          name,
          expires: plain(expires),
        }),
      readyStatus: (name, expires) =>
        fill("O link de {name} está pronto. Copie e envie para essa pessoa. Ele funciona uma vez e expira {expires}.", {
          name,
          expires: plain(expires),
        }),
      unusedStatus: (expires) => `Ninguém usou este convite ainda. Ele funciona uma vez e expira ${expires}.`,
    },
    rooms: {
      everyRoom: "Todas as salas",
      newRoom: "Nova sala",
      countHere: (count) => `${count} aqui`,
      roomName: "Nome da sala",
      namePlaceholder: "Noite de filme",
      createRoom: "Criar sala",
      createFailed: "Não foi possível criar a sala. Confira o nome e tente de novo.",
      nameMissing: "Dê um nome à sala.",
      onlyYouAccess: "No começo, só você tem acesso a uma sala nova.",
      renameFormLabel: (name) => `Renomear ${name}`,
      renameFailed: "Não foi possível renomear a sala. Confira o nome e tente de novo.",
      addressStays: (address) => fill("O endereço continua {address}", { address }),
      rename: "Renomear",
      access: "Acesso",
    },
    usage: {
      loadFailed: "Não foi possível carregar o uso. Tentando de novo…",
      thisMonth: "Este mês",
      period: (since, until) => `${since} a ${until}`,
      progress: (pct, today, days) => `Os membros usaram ${pct}% do orçamento de uso até o dia ${today} de ${days}.`,
      usedSoFar: "Usado até agora",
      projected: "Projeção até o fim do mês",
      usageBudget: "Orçamento de uso",
      included: "Incluído pela Cloudflare",
      costSoFar: "Custo até agora",
      projectedCost: "Custo projetado",
      nextReset: "Próxima virada",
      resetAt: (day) => `${day}, meia-noite UTC`,
      runsOut: "Nesse ritmo, o orçamento de uso acaba antes do fim do mês.",
      footnote:
        "O orçamento de uso não limita a fatura da Cloudflare. O graeae conta em dobro no orçamento o que é assistido pelo retransmissor da Cloudflare.",
      settingsLabel: "Configurações de uso",
      gbPerMonth: "GB por mês",
      costPerMonth: (zero, formatted) => (zero ? `${formatted} por mês` : `Até ${formatted} por mês`),
      budgetInvalid: "Digite um número inteiro de GB, a partir de 1.",
      budgetFailed: "Não foi possível salvar o orçamento de uso. Tente de novo.",
      stopsWatching: "Os membros já usaram isso tudo. Salvar vai interromper quem está assistindo.",
      pricingNote: (includedGb, perGbCost) =>
        `A Cloudflare inclui ${includedGb}\u00A0GB por mês. O que passar disso custa ${perGbCost} por GB assistido. Quando o uso chega ao orçamento, ninguém consegue assistir, mas os compartilhamentos continuam ao vivo.`,
      resetDayHeading: "Dia da virada",
      dayOfMonth: "Dia do mês",
      resetDayInvalid: "Digite um dia de 1 a 31.",
      resetDayFailed: "Não foi possível salvar o dia da virada. Tente de novo.",
      nextResetSentence: (day) => `Próxima virada em ${day}, à meia-noite UTC.`,
      resetDayHint: "Use o mesmo dia da sua fatura da Cloudflare. Um mês sem esse dia vira no último dia.",
      raise: {
        title: (amount) => `Aumentar o orçamento de uso para ${amount}\u00A0GB?`,
        action: (amount) => `Aumentar para ${amount}\u00A0GB`,
        adds: (cost) => fill("Isso pode somar até {cost} por mês à sua fatura da Cloudflare.", { cost }),
        addsDetail: (includedGb, perGbCost, currentCostPositive, amount, maxCost) =>
          `O que passar de ${includedGb}\u00A0GB custa ${perGbCost} por GB assistido.${currentCostPositive ? ` Com ${amount}\u00A0GB, assistir pode custar até ${maxCost} por mês.` : ""}`,
        addsZero: (cost, includedGb) =>
          fill(`Isso soma {cost} à sua fatura da Cloudflare. Continua dentro dos ${includedGb}\u00A0GB que a Cloudflare inclui por mês.`, {
            cost,
          }),
      },
    },
  },
  words: {
    watchersLine: (names) => {
      if (names.length === 0) return [{ text: "Ninguém assistindo", strong: false }];
      const shown = names.length <= 3 ? names : names.slice(0, 2);
      const parts: Part[] = [];
      shown.forEach((name, i) => {
        if (i > 0) {
          const last = i === shown.length - 1 && names.length <= 3;
          parts.push({ text: last ? " e " : ", ", strong: false });
        }
        parts.push({ text: name, strong: true });
      });
      if (names.length > 3) parts.push({ text: ` e mais\u00A0${names.length - 2}`, strong: false });
      parts.push({ text: " assistindo", strong: false });
      return parts;
    },
    namesLine: (names) => {
      const shown = names.length <= 6 ? names : names.slice(0, 5);
      const parts: Part[] = [];
      shown.forEach((name, i) => {
        if (i > 0) {
          const last = i === shown.length - 1 && names.length <= 6;
          parts.push({ text: last ? " e " : ", ", strong: false });
        }
        parts.push({ text: name, strong: true });
      });
      if (names.length > 6) parts.push({ text: ` e mais\u00A0${names.length - 5}`, strong: false });
      return parts;
    },
    gigabytes: (value) => {
      const digits = value < 10 ? 1 : 0;
      return `${value.toLocaleString("pt-BR", { maximumFractionDigits: digits })}\u00A0GB`;
    },
    wholeNumber: (value) => value.toLocaleString("pt-BR"),
    andList,
    timeLeft: (until, now) => `em ${span(until - now).text}`,
    timeRemaining: (until, now) => {
      const { text, plural } = span(until - now);
      return plural ? `${text} restantes` : "1\u00A0minuto restante";
    },
    timeAgo: (at, now) => {
      const ago = Math.max(0, now - at);
      const days = Math.round(ago / 86_400_000);
      if (days >= 60) return `há ${Math.round(days / 30)}\u00A0meses`;
      if (days >= 14) return `há ${Math.round(days / 7)}\u00A0semanas`;
      if (days >= 2) return `há ${days}\u00A0dias`;
      const hours = Math.round(ago / 3_600_000);
      if (hours >= 2) return `há ${hours}\u00A0horas`;
      const minutes = Math.round(ago / 60_000);
      if (minutes >= 2) return `há ${minutes}\u00A0minutos`;
      return minutes === 1 ? "há um minuto" : "agora mesmo";
    },
    deviceLabel: (browser, os) => {
      const known = (value: string) => value !== "" && value !== "Unknown";
      if (known(browser) && known(os)) return `${browser} no ${os}`;
      if (known(browser)) return browser;
      if (known(os)) return `Um navegador no ${os}`;
      return "Um navegador";
    },
    dollars: (value) => value.toLocaleString("pt-BR", { style: "currency", currency: "USD" }),
    // The first of a month is "1º", which `Intl` leaves as "1".
    day: (ms) => new Date(ms).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" }).replace(/^1 /, "1º "),
  },
  removal: {
    fallbackRoom: "uma sala",
    action: (name) => fill("Remover {name}", { name }),
    fromRoomTitle: (name, room) => fill("Remover {name} de {room}?", { name, room }),
    inRoomNow: (name, room) =>
      fill("{name} está em {room} agora. Em cerca de 2\u00A0segundos, a página lá vai dizer “Nada por aqui”.", { name, room }),
    notInRoomNow: (name, room) => fill("{name} não está em {room} agora.", { name, room }),
    keepsRooms: (rooms) => fill("Continua com acesso a {rooms}.", { rooms }),
    onlyRoom: (room) => fill("{room} é a única sala dessa pessoa. Ela continua como membro sem nenhuma sala até você marcar uma.", { room }),
    fromInstanceTitle: (name) => fill("Remover {name} do graeae?", { name }),
    inRoomsNow: (name, rooms) =>
      fill("{name} está em {rooms} agora. Em cerca de 2\u00A0segundos, todas as páginas dessa pessoa vão dizer “Nada por aqui”.", { name, rooms }),
    notInAnyRoom: (name) => fill("{name} não está em nenhuma sala agora.", { name }),
    losesRooms: (rooms) => fill("Perde acesso a {rooms}.", { rooms }),
    noRoomToLose: "Não tem nenhuma sala para perder.",
    devicesForgotten: (count) => {
      const forgotten =
        count === 0
          ? "Não há nenhum dispositivo para esquecer."
          : count === 1
            ? "O dispositivo será esquecido."
            : `Os ${count} dispositivos serão esquecidos.`;
      return `${forgotten} Voltar exige um novo convite.`;
    },
    notSharing: (inOneRoom) => (inOneRoom ? "Não está compartilhando nada lá." : "Não está compartilhando nada."),
    sharingEnds: (groups, inOneRoom) => {
      const total = groups.reduce((count, group) => count + group.kinds.length, 0);
      const phraseWithArticle = (kinds: readonly ("screen" | "webcam")[]) =>
        kinds.length > 1
          ? `os compartilhamentos de ${joinWords(kinds.map(shareWord))}`
          : `o compartilhamento de ${shareWord(kinds[0]!)}`;
      const items = inOneRoom
        ? [plain(`${phraseWithArticle(groups[0]!.kinds)} lá`)]
        : groups.map((group) => fill(`${phraseWithArticle(group.kinds)} em {room}`, { room: group.roomName }));
      const joined = joinParts(items);
      const first = joined[0];
      if (first) joined[0] = { ...first, text: first.text.charAt(0).toUpperCase() + first.text.slice(1) };
      return fill(`{subject} ${total > 1 ? "serão encerrados" : "será encerrado"} para quem estiver assistindo.`, {
        subject: joined,
      });
    },
  },
};
