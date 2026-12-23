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
- [Cuidar de uma instância](#cuidar-de-uma-instância)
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
- A janela compartilhada de um jogo envia apenas o áudio desse jogo, mesmo com o launcher aberto ao lado. Isso foi testado uma vez, com um jogo e um launcher no Chrome no Windows.
- A codificação por hardware em 1080p60 foi comprovada apenas em duas placas de vídeo NVIDIA recentes. O impacto do compartilhamento sobre o desempenho de um jogo não foi medido em máquinas mais fracas.
- **Ressalva dos 144 Hz:** no Windows, quem compartilha com um monitor em 144 Hz captura a 48 fps em vez de 60, até sair a correção do Chrome. O graeae percebe e avisa quem está compartilhando. Mudar o monitor para 120 Hz dá 60 fps.
- Nos dados móveis, uma tela compartilhada em 1080p60 pode gastar cerca de 5,4 GB por hora, tanto para quem envia quanto para quem assiste (12 Mbps).
- Não há chat de voz ou texto, nem gravação.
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

De uma conta nova da Cloudflare até uma instância funcionando leva cerca de meia hora. Tudo o que você escolhe depois (salas, convites, orçamento de uso e dia da virada) fica no próprio aplicativo. A única configuração são cinco segredos.

Há dois jeitos, e os dois criam a mesma instância: [pelo navegador](#pelo-navegador), sem instalar nada, ou [pela linha de comando](#pela-linha-de-comando).

### Pelo navegador

Você precisa de:

- uma conta da Cloudflare com cartão cadastrado;
- uma conta gratuita no [GitHub](https://github.com/signup). (A Cloudflare também aceita uma conta do GitLab, mas o graeae não foi testado com uma.) A Cloudflare cria nela um repositório pequeno, com o script que faz o deploy do graeae e nenhum dos seus segredos;
- um gerenciador de senhas, ou outro lugar seguro para um segredo longo.

#### 1. Pegar os valores de mídia

Crie uma conta em [dash.cloudflare.com](https://dash.cloudflare.com) se ainda não tiver uma. Deixe à mão os quatro valores que você copiar aqui, para o próximo passo.

1. **Cadastre um cartão e ative o Realtime.** Abra **Realtime** no painel. A Cloudflare pede um cartão antes de liberar o Realtime.
2. **Crie um aplicativo de servidor de mídia.** Vá em [**Realtime › Serverless SFU**](https://dash.cloudflare.com/?to=/:account/realtime/sfu) e crie um aplicativo. Copie o **App ID** e o **App Secret**.
3. **Crie uma chave do retransmissor.** Vá em [**Realtime › TURN**](https://dash.cloudflare.com/?to=/:account/realtime/turn) e crie uma chave TURN. Copie o **Turn Token ID** e o **API Token**.

Copie o App Secret e o API Token antes de sair das páginas deles: talvez não apareçam de novo.

#### 2. Clicar no botão

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/main/deploy)

1. Entre na Cloudflare. Se ela pedir, conecte sua conta do GitHub e instale o aplicativo dela lá: ele precisa de acesso ao repositório que cria, para fazer o build a partir dele. O graeae foi testado com o aplicativo em **All repositories**, que dá a ele acesso a todos os seus repositórios; **Only select repositories** não foi testado. **Se depois disso aparecer uma lista chamada "Select a repository", não escolha nada: volte aqui e clique no botão de novo.**
2. O formulário (em inglês) tem o título **Set up your application**. Em **Project name**, digite um nome para a instância, com letras minúsculas e números. Ele dá nome ao Worker e ao repositório e faz parte do endereço da instância: `https://<nome>.<seu subdomínio>.workers.dev`.
3. Preencha os cinco segredos e deixe o resto do formulário como está. Cada campo diz de onde vem o valor. Para o `SETUP_SECRET`, peça ao seu gerenciador de senhas **64 letras e números, sem símbolos**, e **guarde o segredo lá**: ele é o jeito de voltar a entrar se você perder todos os dispositivos.
4. Clique em **Deploy** e espere o build terminar, em cerca de um minuto e meio. Ele busca a versão mais recente do graeae e faz o deploy dela.

**Se a página do Worker disser "Hello World"**, ou o repositório novo tiver só dois arquivos, a Cloudflare não copiou tudo, e ela não avisa. Em uma semana de repositórios públicos, cerca de 6% terminaram assim. Exclua o Worker e o repositório e clique no botão de novo.

**Se falhar por causa de um token do GitHub expirado**, o que pode acontecer quando a Cloudflare já estava conectada ao seu GitHub, abra [seus aplicativos instalados no GitHub](https://github.com/settings/installations), desinstale o aplicativo da Cloudflare e clique no botão de novo, instalando o aplicativo quando ela pedir. Se outros projetos seus fazem build na Cloudflare a partir do GitHub, confira depois se continuam funcionando: desinstalar o aplicativo pode desconectá-los.

Se um build falhar, as últimas linhas do log dizem qual passo falhou. Para tentar de novo, inicie outro como em [Atualizar](#atualizar): a Cloudflare não deixa repetir o primeiro de todos. Um aviso no log sobre "Missing required secrets" é inofensivo.

#### 3. Configurar

Abra o endereço da instância, que está na página do Worker. Ele pede o segredo de configuração: cole e clique em **Configurar**. Esse navegador vira o primeiro dispositivo do dono, a primeira sala é criada e você entra direto nela. Faça isso logo: até lá, quem achar o endereço vê que há uma instância do graeae esperando para ser configurada, mas não entra sem o segredo.

Se a Cloudflare recusar um valor de mídia, ou se faltar algum, a página mostra qual é e onde corrigir. Um aplicativo de servidor de mídia recém-criado pode levar um minuto para funcionar: espere e clique em **Verificar de novo**.

#### 4. Definir o dia da virada

Abra o ícone de engrenagem na barra da sala e vá em **Uso**. Defina o **Dia da virada** para o dia em que começa o período de cobrança da sua conta da Cloudflare (no painel, **Manage Account › Billing › Billable Usage** mostra o período atual). Assim, o orçamento de uso acompanha o mesmo mês da fatura. Aumente o orçamento de uso aqui também se quiser pagar por mais de 1.000 GB.

#### 5. Convidar pessoas

Na página do dono, em **Convites**: digite o nome de exibição, marque as salas e clique em **Criar e copiar link**. Envie o link para a pessoa, no Discord por exemplo. O convite funciona uma vez e vale por 7 dias. Ele só é gasto quando a pessoa clica no botão da página, então a prévia de links de um aplicativo de chat não consome o convite.

### Pela linha de comando

Você precisa de [Node.js](https://nodejs.org) 24, [pnpm](https://pnpm.io) 12 (`corepack enable pnpm` ativa o pnpm a partir do Node.js), [git](https://git-scm.com) e uma conta da Cloudflare com cartão cadastrado.

#### 1. No painel da Cloudflare

[Pegue os valores de mídia](#1-pegar-os-valores-de-mídia), como pelo navegador, e guarde para o arquivo de segredos.

#### 2. Clonar e instalar

Use a versão mais recente, que é a tag mais nova. A entrada dela no [CHANGELOG.md](CHANGELOG.md) informa se há algum passo manual.

```sh
git clone https://github.com/enzo-campanholo/graeae.git
cd graeae
git checkout "$(git describe --tags --abbrev=0 origin/HEAD)"
pnpm install --frozen-lockfile
```

#### 3. Preencher o arquivo de segredos

```sh
cp .secrets.example .secrets
```

O arquivo `.secrets` é ignorado pelo git. Preencha os cinco valores:

| Segredo | O que é |
|---|---|
| `SETUP_SECRET` | Torna um navegador o dispositivo do dono. Precisa ter pelo menos 32 caracteres; gere um com o comando abaixo. |
| `SFU_APP_ID` | O App ID do aplicativo de servidor de mídia |
| `SFU_APP_SECRET` | O App Secret do aplicativo de servidor de mídia |
| `TURN_KEY_ID` | O Turn Token ID da chave do retransmissor |
| `TURN_KEY_TOKEN` | O API Token da chave do retransmissor |

Gere o segredo de configuração com:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

**Guarde uma cópia do segredo de configuração no seu gerenciador de senhas.** Ele é o jeito de o dono voltar a entrar se perder todos os dispositivos, e você vai apagar esse arquivo logo depois do deploy.

#### 4. Fazer o deploy

```sh
pnpm exec wrangler login
pnpm run deploy
```

O `wrangler login` abre o navegador uma vez para entrar na Cloudflare. O `pnpm run deploy` gera o build do graeae, envia tudo com os cinco segredos e mostra o endereço da instância, `https://graeae.<seu subdomínio>.workers.dev`. Se faltar qualquer segredo, o deploy falha e mostra qual faltou. Se alguma linha de `.secrets` ficar em branco, o deploy é recusado antes de enviar qualquer coisa.

Durante o build, o deploy mostra um aviso dizendo que os cinco segredos estão faltando e devem ser colocados em `.dev.vars`. Ignore esse aviso: o build procura os segredos usados para rodar o graeae no seu computador, não os do Worker. Só um erro no envio, depois do build, indica que realmente falta um segredo.

Faça o deploy sempre com `pnpm run deploy`. Não rode `wrangler deploy` por conta própria: ele envia o que estiver em `dist/`, e depois dos testes essa pasta contém um build sem mídia real.

**Depois, apague o `.secrets`.** O Worker guarda os segredos, e deploys futuros sem esse arquivo mantêm tudo como está. Deixar o arquivo no disco é só mais um lugar de onde eles podem vazar.

```sh
rm .secrets
```

Para rodar uma segunda instância na mesma conta da Cloudflare, passe um nome próprio em todo deploy dela, incluindo atualizações e trocas de segredos: `pnpm run deploy --name <outro nome>`. O endereço fica `https://<outro nome>.<seu subdomínio>.workers.dev`. Um deploy sem `--name` vai para o Worker `graeae`.

A instância guarda 3 dias de logs (7 dias a partir de 1º de dezembro de 2026) no Workers Logs da sua conta da Cloudflare, para depuração. Esses logs registram o que cada página e a instância fizeram, com os nomes de exibição dos membros, mas nunca um segredo, um endereço IP ou qualquer conteúdo compartilhado.

#### 5. Configurar a instância

Abra o endereço que o deploy mostrou e [configure a instância](#3-configurar). Você também pode colar o segredo no endereço, como `https://graeae.<seu subdomínio>.workers.dev/setup#<seu segredo de configuração>`: a parte depois de `#` nunca é enviada pelo navegador em um endereço.

Se a página mostrar um segredo que falta ou que foi recusado, altere no painel, ou coloque em um novo `.secrets` e faça o deploy de novo: [Trocar um segredo](#trocar-um-segredo) tem os passos dos dois jeitos.

Depois, [defina o dia da virada](#4-definir-o-dia-da-virada) e [convide pessoas](#5-convidar-pessoas).

### Opcional: domínio próprio

O graeae funciona no endereço `workers.dev`; você não precisa de um domínio. Para adicionar um domínio próprio, ele precisa estar na Cloudflare. No painel, vá em **Workers & Pages**, escolha o seu Worker, depois **Settings › Domains & Routes › Add › Custom Domain**, digite o endereço (domínio ou subdomínio) e clique em **Add Custom Domain**. A Cloudflare cria o registro DNS automaticamente. Não coloque esse endereço em `wrangler.jsonc`: a configuração do repositório não define rotas para evitar editar um arquivo rastreado pelo git. Os deploys seguintes mantêm o domínio configurado.

O endereço `workers.dev` continua funcionando em paralelo. O navegador é reconhecido por endereço, então um dispositivo reconhecido em um endereço não é reconhecido no outro. Configure o domínio próprio antes de convidar alguém. Se já houver pessoas na instância, abra o endereço de configuração no novo domínio, acesse a página do dono por lá, vá em **Pessoas**, escolha cada membro, clique em **Deixar entrar de novo** e envie o novo link.

## Atualizar

Nada se atualiza sozinho. Leia primeiro a entrada da versão no [CHANGELOG.md](CHANGELOG.md): quando uma atualização exige algum passo manual, isso aparece lá. Membros, salas e segredos são mantidos dos dois jeitos.

**Pelo navegador**, se você fez o deploy com o botão:

1. No github.com, abra o repositório que o botão criou, depois o `README.md` dele, e clique no lápis (**Edit this file**).
2. Mude qualquer coisa, como a data em "Last updated by hand".
3. Clique em **Commit changes** e faça o commit na branch `main`.

Isso inicia um build, que busca a versão mais recente e faz o deploy dela, em cerca de um minuto e meio. Para acompanhar, abra [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages) no painel da Cloudflare, escolha o seu Worker, depois **Deployments** e **View build history**.

Depois que uma edição tiver iniciado um build, há um atalho para a próxima atualização: abra ali o build mais recente e clique em **Retry build**. A Cloudflare recusa isso no primeiro build de todos, o que o botão iniciou, e guarda os builds por 90 dias. Uma edição sempre funciona.

**Pela linha de comando:**

```sh
git fetch --tags
git checkout "$(git describe --tags --abbrev=0 origin/HEAD)"
pnpm install --frozen-lockfile
pnpm run deploy
```

Você não precisa de um arquivo `.secrets`; o Worker mantém os segredos salvos. Para uma segunda instância, adicione `--name <outro nome>` ao comando de deploy.

Você pode atualizar mesmo com pessoas assistindo. A Cloudflare adia a nova versão por até 5 minutos enquanto uma sala estiver em uso, então páginas já abertas podem continuar na versão antiga até lá. Quando a troca acontece, as páginas abertas reconectam em menos de um segundo, e tudo o que está sendo compartilhado e assistido continua.

As mudanças nos dados armazenados são aplicadas pela própria instância na primeira vez que ela inicia após o deploy. Membros, dispositivos, salas e configurações são mantidos. **Voltar para uma versão anterior não é suportado** depois que uma versão mais nova já rodou: as alterações nos dados só avançam, e uma versão antiga não foi feita para ler dados alterados por uma mais nova.

## Cuidar de uma instância

### Voltar a entrar como dono

Se você perder todos os dispositivos ou algum for roubado, abra `/setup#<seu segredo de configuração>` no endereço da instância, em qualquer navegador. (Depois que há um dono, só `/setup` mostra "Nada por aqui".) Esse navegador vira um dispositivo do dono e todos os outros dispositivos do dono são esquecidos, então quem pegou o aparelho também perde o acesso. Os dispositivos dos outros membros não são afetados.

Se você também perdeu o segredo de configuração, crie um novo (veja abaixo) e use esse.

### Trocar um segredo

**Pelo navegador:** no painel da Cloudflare, abra [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages), escolha o seu Worker e vá em **Settings › Variables and Secrets**. Em cada segredo que você vai trocar, clique em **Rotate** e cole o novo valor: a Cloudflare nunca mostra o antigo. Depois, clique em **Deploy**. Nunca escreva um segredo no repositório que o botão criou.

**Pela linha de comando**, crie um `.secrets` com apenas as linhas que você vai mudar, faça o deploy e apague o arquivo de novo:

```sh
cp .secrets.example .secrets   # depois apague todas as linhas que você não vai mudar
pnpm run deploy
rm .secrets
```

Os segredos que ficam de fora do arquivo mantêm os valores no Worker. Para uma segunda instância, adicione `--name <outro nome>` ao deploy.

- **`SETUP_SECRET`**: crie um novo no seu gerenciador de senhas (64 letras e números, sem símbolos) ou com o comando do [passo 3](#3-preencher-o-arquivo-de-segredos). O antigo para de funcionar na hora. Os dispositivos do dono continuam reconhecidos.
- **`SFU_APP_ID` e `SFU_APP_SECRET`**: crie um novo aplicativo de servidor de mídia em **Realtime › Serverless SFU**, faça o deploy dos dois valores juntos e depois exclua o aplicativo antigo. Faça isso quando ninguém estiver com uma sala aberta: tudo o que estiver sendo compartilhado e assistido no aplicativo antigo termina quando ele é excluído.
- **`TURN_KEY_ID` e `TURN_KEY_TOKEN`**: crie uma nova chave TURN em **Realtime › TURN**, faça o deploy dos dois valores juntos e depois exclua a chave antiga. As abas abertas recebem uma credencial da nova chave na próxima renovação, em até 11 horas, ou antes se reconectarem.

### Parada de emergência para abuso do retransmissor

O graeae não consegue ver o tráfego do retransmissor, e o navegador de um membro removido pode manter uma credencial do retransmissor por até 12 horas. Se os números do retransmissor no painel subirem sem ninguém assistindo, troque a chave do retransmissor: crie uma nova, faça o deploy como em [Trocar um segredo](#trocar-um-segredo) e exclua a antiga. **Não foi verificado se excluir a chave cancela na hora as credenciais já emitidas por ela.** De qualquer forma, cada credencial expira 12 horas depois de ser emitida.

### Excluir uma instância

**Pelo navegador:** no painel da Cloudflare, abra [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages), escolha o seu Worker, vá em **Settings** e exclua por lá. Depois, exclua o repositório que o botão criou.

**Pela linha de comando:**

```sh
pnpm exec wrangler delete
```

O comando exclui o Worker `graeae` (adicione `--name <outro nome>` para uma segunda instância). Segundo a Cloudflare, ele exclui o Worker e todos os recursos ligados a ele: o endereço da instância e o Durable Object que guarda os membros, dispositivos, salas e dados de uso. Também remove o domínio próprio, se você tiver adicionado um, junto com o registro DNS. O comando pode avisar que não conseguiu verificar aplicativos Container; o graeae não usa nenhum, então ignore o aviso.

Nos dois casos, exclua depois o aplicativo de servidor de mídia e a chave TURN no painel da Cloudflare.

### Sem backup

Não existe exportação nem backup. Se os dados da instância forem perdidos, abra o endereço da instância e configure de novo: isso cria um novo dono e uma nova primeira sala. Depois, recrie as outras salas e convide todo mundo de novo. Os endereços das salas mudam, então envie os novos links.

## Licença (sem suporte)

O graeae é distribuído sob a [licença 0BSD](LICENSE): você pode fazer o que quiser com ele. Ele vem **sem garantia** de nenhum tipo e **sem promessa de suporte**. Issues e pull requests ficam abertos, mas podem não ter resposta. Você opera a sua instância e responde pela fatura dela por conta própria.

Uma parte não é do graeae: o jogo do dinossauro no palco vazio é do Chromium, Copyright The Chromium Authors, sob a [licença BSD de 3 cláusulas](src/app/lib/dino/chromium/LICENSE.txt) que está na pasta dele. Mantenha esse aviso se redistribuir o graeae.

As mudanças de cada versão ficam no [CHANGELOG.md](CHANGELOG.md).

## Trabalhar no graeae

As notas de desenvolvimento para contribuidores estão em [CLAUDE.md](CLAUDE.md), os termos usados no código em [GLOSSARY.md](GLOSSARY.md) e as decisões do projeto em [docs/adr](docs/adr). Em resumo:

- `pnpm dev:fake-media` roda o aplicativo inteiro localmente com mídia simulada, usando os cinco segredos em um arquivo `.dev.vars` ignorado pelo git (serve qualquer valor, desde que o segredo de configuração tenha pelo menos 32 caracteres). `pnpm dev` roda no servidor de mídia real, então compartilhar precisa de segredos reais nesse arquivo.
- `pnpm test` gera um build de teste e executa todos os testes com mídia simulada; nenhum teste automatizado se comunica com a Cloudflare. `pnpm typecheck` e `pnpm lint` verificam o resto.
