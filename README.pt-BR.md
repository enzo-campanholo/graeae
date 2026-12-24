<a href="https://0rwx.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NamtaoProductions/0rwx.com/108078203f642cdfc03fdfdc98a0cdc1561e8fa3/static/AI-X-dark.svg">
    <img align="right" src="https://raw.githubusercontent.com/NamtaoProductions/0rwx.com/108078203f642cdfc03fdfdc98a0cdc1561e8fa3/static/AI-X-light.svg" width="40" height="40" alt="AI:X (Execute)">
  </picture>
</a>
<img src="assets/icon.svg" width="64" height="64" alt="">

# graeae

[English](README.md)

Um aplicativo web privado e auto-hospedado para um grupo pequeno de amigos compartilhar telas e webcams junto com o Discord.

Criei o graeae para contornar o bloqueio de compartilhamento de tela do Discord no Brasil. Mesmo que o recurso volte exigindo verificação de conta, o graeae permite que amigos compartilhem telas e webcams sem enviar documentos nem fazer reconhecimento facial.

O graeae foi feito para ser usado ao lado do Discord, não para substituí-lo. A voz e o texto continuam no Discord; o graeae nunca usa o microfone. Ele é software livre sob a [licença 0BSD](LICENSE), fácil de hospedar na sua própria conta da Cloudflare e compartilha telas com qualidade maior que a do Discord.

![Uma sala do graeae com duas telas compartilhadas e uma webcam no palco, e a lista de membros na barra à esquerda](assets/screenshots/room-pt-BR.png)

![Uma tela compartilhada em foco enquanto os outros compartilhamentos assistidos ficam em uma faixa abaixo](assets/screenshots/room-focus-pt-BR.png)

## O que o graeae faz

- **Qualidade maior que a do Discord.** Telas vão em 1080p60 com codificação H.264 por hardware em até 12 Mbps, com o som da aba ou do aplicativo compartilhado. Webcams vão em 720p30.
- **Assista a vários compartilhamentos ao mesmo tempo.** Vários amigos podem compartilhar tela e webcam juntos. Cada membro escolhe o que assistir, ajusta o volume de cada tela em separado ou foca um compartilhamento enquanto os outros ficam em uma faixa abaixo.
- **Sem conta, sem login e sem instalar nada.** Os amigos abrem um link de convite de uso único no navegador e ficam reconhecidos como um dispositivo por 400 dias a partir da última visita. Prévias de links em chats não consomem o convite.
- **Salas permanentes.** As salas ficam sempre abertas, com endereços fixos, e continuam funcionando mesmo quando o dono não está lá.
- **Privado e auto-hospedado.** Uma pessoa, o **dono**, faz o deploy de uma **instância** na própria conta da Cloudflare em cerca de meia hora, com cinco segredos e sem nenhum servidor para manter. Todo compartilhamento passa pelo servidor de mídia da Cloudflare nessa conta. Quem não foi convidado vê apenas "Nada por aqui" em qualquer endereço.
- **Custo esperado: US$ 0.** Roda no plano gratuito do Cloudflare Workers e inclui 1.000 GB por mês de tráfego de mídia. O graeae conta o que os membros assistem. Quando o orçamento de uso do mês acaba, ninguém consegue mais assistir.
- **Português do Brasil e inglês**, com tema escuro e claro.

---

- [Custo](#custo)
- [Limites](#limites)
- [Plataformas](#plataformas)
- [Fazer o deploy](#fazer-o-deploy)
- [Atualizar](#atualizar)
- [Licença (sem suporte)](#licença-sem-suporte)
- [Trabalhar no graeae](#trabalhar-no-graeae)

## Custo

- **Custo esperado: US$ 0.** A instância roda no plano gratuito do Cloudflare Workers. O servidor de mídia e o retransmissor da Cloudflare incluem 1.000 GB por mês.
- **A Cloudflare exige um cartão cadastrado** antes de ativar o Realtime, o produto que reúne o servidor de mídia e o retransmissor.
- **O servidor de mídia e o retransmissor dividem os 1.000 GB.** Acima desse limite, a Cloudflare cobra US$ 0,05 por GB automaticamente no cartão. Só conta o que sai da Cloudflare; o que os membros enviam para lá é grátis.
- **O orçamento de uso começa em 1.000 GB**, o mesmo volume incluído pela Cloudflare. O dono ajusta esse valor na página do dono, em **Uso**, com o custo em dólares mostrado ao lado. Quando o uso chega ao limite, ninguém consegue mais assistir até o mês virar ou você aumentar o orçamento. Os compartilhamentos continuam ao vivo. Cada navegador informa o que recebeu uma vez por minuto, então a contagem, os avisos e a interrupção podem atrasar até um minuto.
- **O orçamento de uso limita o que os membros assistem, não a fatura inteira.** O tráfego do retransmissor que o graeae não vê, como um dispositivo removido usando uma credencial que ainda não expirou, não entra na conta. **Crie um alerta de orçamento na Cloudflare.** No painel, vá em **Manage Account › Billing › Billable Usage** e clique em **Create budget alert**. Ele envia um e-mail uma vez por período de cobrança quando o gasto por uso da conta passa do valor definido. Ele não interrompe nada.
- **A contagem do graeae fica um pouco acima da contagem da Cloudflare.** O graeae soma os bytes que cada navegador informa ter recebido. Em uma sessão real de 2 GB, o total dos navegadores ficou 7,9% acima do número da Cloudflare, porque os navegadores contam os cabeçalhos dos pacotes e a Cloudflare não. O que é assistido pelo retransmissor é contado em dobro. A Cloudflare diz que cobra mídia retransmitida uma só vez, então essa conta fica bem acima da fatura. Porém, em uma sessão pelo retransmissor, o servidor de mídia da Cloudflare enviou mais dados do que o navegador recebeu, e a fatura da Cloudflare junta o servidor de mídia e o retransmissor em um único valor. Sem saber qual dos dois é cobrado, a contagem em dobro continua: ela erra para cima, o que é mais seguro para um orçamento.

Na estimativa usada no projeto do graeae, 30 horas por mês com uma tela e uma webcam ao vivo, cada uma assistida por três pessoas, consomem cerca de 550 GB. Uma noite intensa com quatro telas e quatro webcams, cada uma assistida por três pessoas, usa cerca de 73 GB por hora.

## Limites

- Feito para um grupo de cerca de 4 a 6 pessoas, com no máximo 8 membros presentes em uma sala ao mesmo tempo. Não há limite para a quantidade de salas nem para as listas de acesso.
- A meta é ter quatro telas ao vivo ao mesmo tempo em 1080p60, mas a carga no computador de quem assiste ao decodificar três ou quatro compartilhamentos de jogos ainda não foi medida.
- Conte com pelo menos 20 Mbps de upload para compartilhar uma tela em 1080p60. O navegador se adapta a uma conexão mais fraca; o graeae não reduz o compartilhamento para 720p nem avisa sobre upload baixo.
- Conte com cerca de 15 Mbps de download para cada tela em 1080p60 que você assistir. Em uma conexão mais lenta, a imagem trava em vez de perder qualidade.
- A janela compartilhada de um jogo envia apenas o áudio desse jogo, mesmo com o launcher aberto ao lado. Isso foi testado uma vez, com um jogo e um launcher no Chrome no Windows.
- A codificação por hardware em 1080p60 foi comprovada apenas em duas placas de vídeo NVIDIA recentes. O impacto do compartilhamento sobre o desempenho de um jogo não foi medido em máquinas mais fracas.
- **Ressalva dos 144 Hz:** no Windows, quem compartilha com um monitor em 144 Hz captura a 48 fps em vez de 60, até sair a correção do Chrome. O graeae percebe e avisa quem está compartilhando. Mudar o monitor para 120 Hz dá 60 fps.
- Nos dados móveis, uma tela compartilhada em 1080p60 pode gastar cerca de 5,4 GB por hora, tanto para quem envia quanto para quem assiste (12 Mbps).
- Não há chat de voz ou texto, nem gravação.
- Não há exportação nem backup dos dados de uma instância.
- A instância roda no plano gratuito da Cloudflare como um único Durable Object. Uma noite movimentada usa uma pequena parte das cotas diárias (cerca de 11% das linhas gravadas com dez abas abertas por oito horas). Uma segunda instância na mesma conta divide essas cotas.

## Plataformas

São três níveis. **Suportado**: as metas são mantidas, e qualquer falha é um bug. **Limitado**: funciona, com limitações conhecidas que não são bugs. **Melhor esforço**: nunca bloqueado, nunca testado no aparelho ou navegador de verdade e sem promessa de correção.

| Plataforma | Nível | Assistir | Compartilhar |
|---|---|---|---|
| Windows 11, versão estável atual do Chrome, Helium ou Brave | Suportado | Tudo, com áudio da tela | Tela em 1080p60, webcam em 720p30 e áudio da tela |
| Windows 11, versão estável atual do Firefox | Limitado | Tudo, com áudio da tela | Webcam. A tela vai só com vídeo, sem promessa de qualidade; enviar tela pelo Firefox no Windows não foi verificado |
| Windows 11, versão estável atual do Zen | Limitado | Tudo, com áudio da tela | Webcam. O compartilhamento de tela é só vídeo e pode ficar sem imagem; use um navegador Chromium para compartilhar a tela |
| Linux, versão estável atual do Chromium | Limitado | Tudo, com áudio da tela | Uma aba com o áudio dela; uma janela ou tela inteira só com vídeo; uma webcam. Sem promessa de qualidade |
| Celulares | Melhor esforço | O que o navegador conseguir | A webcam. A tela, só onde o navegador consegue capturá-la |
| Todo o resto | Melhor esforço, não testado | O que o navegador conseguir | O que o navegador conseguir |

"Todo o resto" não foi testado: macOS em qualquer navegador, Vivaldi, Edge, Opera e outros navegadores Chromium, Firefox e Zen fora do Windows, Windows 10 e tablets. A sala tem um layout para celulares, testado apenas em um navegador de computador que imita um. O graeae nunca verifica o sistema operacional e nunca bloqueia um navegador. A ressalva dos 144 Hz em [Limites](#limites) também vale para o nível Suportado.

## Fazer o deploy

De uma conta nova da Cloudflare até uma instância funcionando leva cerca de meia hora, tudo pelo navegador. Você precisa de uma conta da Cloudflare com cartão cadastrado, uma conta gratuita no [GitHub](https://github.com/signup) e um gerenciador de senhas.

**É a sua primeira vez? Siga o [guia completo](INSTALL.pt-BR.md).** Ele explica cada passo e o que fazer quando algum falha. Em resumo:

1. No painel da Cloudflare, ative o **Realtime**. Crie um [aplicativo de servidor de mídia](https://dash.cloudflare.com/?to=/:account/realtime/sfu) e uma [chave TURN](https://dash.cloudflare.com/?to=/:account/realtime/turn) e copie os dois valores que cada um mostra.
2. Clique no botão abaixo. Preencha o formulário com esses quatro valores e um segredo de configuração: 64 letras e números, guardados no seu gerenciador de senhas. Se ele não cria senhas tão longas, o [gerador gratuito do Bitwarden](https://bitwarden.com/pt-br/password-generator/) cria. O graeae recusa um segredo com menos de 32 caracteres.
3. Quando o build terminar, abra o endereço da instância, cole o segredo de configuração e digite o nome que seus amigos vão ver.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/main/deploy)

Também dá para fazer o deploy [pela linha de comando](INSTALL.pt-BR.md#pela-linha-de-comando).

## Atualizar

Nada se atualiza sozinho. O guia tem os passos para:

- [ficar sabendo de novas versões](INSTALL.pt-BR.md#6-ficar-sabendo-de-novas-versões)
- [atualizar para uma nova versão](INSTALL.pt-BR.md#atualizar)
- [voltar a entrar como dono](INSTALL.pt-BR.md#voltar-a-entrar-como-dono)
- [trocar um segredo](INSTALL.pt-BR.md#trocar-um-segredo)
- [excluir uma instância](INSTALL.pt-BR.md#excluir-uma-instância)

## Licença (sem suporte)

O graeae é distribuído sob a [licença 0BSD](LICENSE): você pode fazer o que quiser com ele. Ele vem **sem garantia** de nenhum tipo e **sem promessa de suporte**. Issues e pull requests ficam abertos, mas podem não ter resposta. Você opera a sua instância e responde pela fatura dela por conta própria.

Uma parte não é do graeae: o jogo do dinossauro no palco vazio é do Chromium, Copyright The Chromium Authors, sob a [licença BSD de 3 cláusulas](src/app/lib/dino/chromium/LICENSE.txt) que está na pasta dele. Mantenha esse aviso se redistribuir o graeae.

As mudanças de cada versão ficam no [CHANGELOG.md](CHANGELOG.md).

## Trabalhar no graeae

As notas de desenvolvimento para contribuidores estão em [CLAUDE.md](CLAUDE.md), os termos usados no código em [GLOSSARY.md](GLOSSARY.md) e as decisões do projeto em [docs/adr](docs/adr). Em resumo:

- `pnpm dev:fake-media` roda o aplicativo inteiro localmente com mídia simulada, usando os cinco segredos em um arquivo `.dev.vars` ignorado pelo git (serve qualquer valor, desde que o segredo de configuração tenha pelo menos 32 caracteres). `pnpm dev` roda no servidor de mídia real, então compartilhar precisa de segredos reais nesse arquivo.
- `pnpm test` gera um build de teste e executa todos os testes com mídia simulada; nenhum teste automatizado se comunica com a Cloudflare. `pnpm typecheck` e `pnpm lint` verificam o resto.
