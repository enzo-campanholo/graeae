# Instalar o graeae

[English](INSTALL.md)

Como fazer o deploy do seu próprio graeae, atualizar e cuidar dele. O que o graeae faz, quanto custa e onde funciona está no [README](README.pt-BR.md).

- [Pelo navegador](#pelo-navegador)
- [Pela linha de comando](#pela-linha-de-comando)
- [Opcional: domínio próprio](#opcional-domínio-próprio)
- [Atualizar](#atualizar)
- [Cuidar de uma instância](#cuidar-de-uma-instância)

De uma conta nova da Cloudflare até uma instância funcionando leva cerca de meia hora. Tudo o que você escolhe depois (salas, convites, orçamento de uso e dia da virada) fica no próprio aplicativo. A única configuração são cinco segredos.

Há dois jeitos, e os dois criam a mesma instância: [pelo navegador](#pelo-navegador), sem instalar nada, ou [pela linha de comando](#pela-linha-de-comando).

## Pelo navegador

Você precisa de:

- uma conta da Cloudflare com cartão cadastrado;
- uma conta gratuita no [GitHub](https://github.com/signup). (A Cloudflare também aceita uma conta do GitLab, mas o graeae não foi testado com uma.) A Cloudflare cria nela um repositório pequeno, com o script que faz o deploy do graeae e nenhum dos seus segredos;
- um gerenciador de senhas, ou outro lugar seguro para um segredo longo.

### 1. Pegar os valores de mídia

Crie uma conta em [dash.cloudflare.com](https://dash.cloudflare.com) se ainda não tiver uma. Deixe à mão os quatro valores que você copiar aqui, para o próximo passo.

1. **Cadastre um cartão e ative o Realtime.** Abra **Realtime** no painel. A Cloudflare pede um cartão antes de liberar o Realtime.
2. **Crie um aplicativo de servidor de mídia.** Vá em [**Realtime › Serverless SFU**](https://dash.cloudflare.com/?to=/:account/realtime/sfu) e crie um aplicativo. Copie o **App ID** e o **App Secret**.
3. **Crie uma chave do retransmissor.** Vá em [**Realtime › TURN**](https://dash.cloudflare.com/?to=/:account/realtime/turn) e crie uma chave TURN. Copie o **Turn Token ID** e o **API Token**.

Copie o App Secret e o API Token antes de sair das páginas deles: talvez não apareçam de novo.

### 2. Clicar no botão

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/main/deploy)

1. Entre na Cloudflare. Se ela pedir, conecte sua conta do GitHub e instale o aplicativo dela lá: ele precisa de acesso ao repositório que cria, para fazer o build a partir dele. O graeae foi testado com o aplicativo em **All repositories**, que dá a ele acesso a todos os seus repositórios; **Only select repositories** não foi testado. **Se depois disso aparecer uma lista chamada "Select a repository", não escolha nada: volte aqui e clique no botão de novo.**
2. O formulário (em inglês) tem o título **Set up your application**. Em **Project name**, digite um nome para a instância, com letras minúsculas e números. Ele dá nome ao Worker e ao repositório e faz parte do endereço da instância: `https://<nome>.<seu subdomínio>.workers.dev`.
3. Preencha os cinco segredos e deixe o resto do formulário como está. Cada campo diz de onde vem o valor. Para o `SETUP_SECRET`, crie um segredo de **64 letras e números, sem símbolos**, e **guarde no seu gerenciador de senhas**: ele é o jeito de voltar a entrar se você perder todos os dispositivos. Se o seu gerenciador não cria senhas tão longas, use o [gerador gratuito do Bitwarden](https://bitwarden.com/pt-br/password-generator/): escolha 64 caracteres, deixe desmarcada a opção de símbolos (`!@#$%^&*`) e clique em **Copiar senha**. O formulário aceita um segredo mais curto, mas depois o graeae não deixa configurar a instância se ele tiver menos de 32 caracteres.
4. Clique em **Deploy** e espere o build terminar, em cerca de um minuto e meio. Ele busca a versão mais recente do graeae e faz o deploy dela.

**Se a página do Worker disser "Hello World"**, ou o repositório novo tiver só dois arquivos, a Cloudflare não copiou tudo, e ela não avisa. Em uma semana de repositórios públicos, cerca de 6% terminaram assim. Exclua o Worker e o repositório e clique no botão de novo.

**Se falhar por causa de um token do GitHub expirado**, o que pode acontecer quando a Cloudflare já estava conectada ao seu GitHub, abra [seus aplicativos instalados no GitHub](https://github.com/settings/installations), desinstale o aplicativo da Cloudflare e clique no botão de novo, instalando o aplicativo quando ela pedir. Se outros projetos seus fazem build na Cloudflare a partir do GitHub, confira depois se continuam funcionando: desinstalar o aplicativo pode desconectá-los.

Se um build falhar, as últimas linhas do log dizem qual passo falhou. Para tentar de novo, inicie outro como em [Atualizar](#atualizar): a Cloudflare não deixa repetir o primeiro de todos. Um aviso no log sobre "Missing required secrets" é inofensivo.

### 3. Configurar

Abra o endereço da instância, que está na página do Worker, e **confira esse endereço antes de passar para alguém**. Ele é `https://<nome>.<seu subdomínio>.workers.dev`, e todo mundo que você convidar vai ver. Se o subdomínio mostrar algo que você prefere não divulgar, como o seu nome, troque agora: no painel da Cloudflare, abra [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages) e clique em **Change** ao lado de **Your subdomain**. Isso muda o endereço de todos os Workers da sua conta. Faça a troca antes de convidar alguém: o navegador é reconhecido por endereço, então, se você trocar depois, ninguém mais será reconhecido, nem você.

A página pede o segredo de configuração e o seu nome de exibição. Cole o segredo, digite o nome que todo mundo vai ver nas suas salas e clique em **Configurar**. Se você deixar o nome vazio, ele fica "Owner"; dá para mudar depois na página Você. Esse navegador vira o primeiro dispositivo do dono, a primeira sala é criada e você entra direto nela. Faça isso logo: até lá, quem achar o endereço vê que há uma instância do graeae esperando para ser configurada, mas não entra sem o segredo.

Se a Cloudflare recusar um valor de mídia, ou se faltar algum, a página mostra qual é e onde corrigir. Um aplicativo de servidor de mídia recém-criado pode levar um minuto para funcionar: espere e clique em **Verificar de novo**.

### 4. Definir o dia da virada

Abra o ícone de engrenagem na barra da sala e vá em **Uso**. Defina o **Dia da virada** para o dia em que começa o período de cobrança da sua conta da Cloudflare (no painel, **Manage Account › Billing › Billable Usage** mostra o período atual). Assim, o orçamento de uso acompanha o mesmo mês da fatura. Aumente o orçamento de uso aqui também se quiser pagar por mais de 1.000 GB.

### 5. Convidar pessoas

Primeiro, mude o nome da sala: enquanto você não mudar, seus amigos vão entrar em uma sala chamada "First room". Na página do dono, em **Salas**, escolha essa sala e clique no lápis (**Renomear**).

Depois, em **Convites**: digite o nome de exibição, marque as salas e clique em **Criar e copiar link**. Envie o link para a pessoa, no Discord por exemplo. O convite funciona uma vez e vale por 7 dias. Ele só é gasto quando a pessoa clica no botão da página, então a prévia de links de um aplicativo de chat não consome o convite.

### 6. Ficar sabendo de novas versões

O graeae não se atualiza sozinho nem avisa quando sai uma versão nova. O GitHub pode avisar. Entre na sua conta do GitHub, abra a [página do graeae](https://github.com/enzo-campanholo/graeae), clique em **Watch**, no canto superior direito, escolha **Custom** e marque **Releases**. Para receber os avisos por e-mail, confira se o e-mail está ativado nas suas [configurações de notificação do GitHub](https://github.com/settings/notifications).

## Pela linha de comando

Você precisa de [Node.js](https://nodejs.org) 24, [pnpm](https://pnpm.io) 12 (`corepack enable pnpm` ativa o pnpm a partir do Node.js), [git](https://git-scm.com) e uma conta da Cloudflare com cartão cadastrado.

### 1. No painel da Cloudflare

[Pegue os valores de mídia](#1-pegar-os-valores-de-mídia), como pelo navegador, e guarde para o arquivo de segredos.

### 2. Clonar e instalar

Use a versão mais recente, que é a tag mais nova. A entrada dela no [CHANGELOG.md](CHANGELOG.md) informa se há algum passo manual.

```sh
git clone https://github.com/enzo-campanholo/graeae.git
cd graeae
git checkout "$(git describe --tags --abbrev=0 origin/HEAD)"
pnpm install --frozen-lockfile
```

### 3. Preencher o arquivo de segredos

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

### 4. Fazer o deploy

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

A instância grava logs para depuração no Workers Logs da sua conta da Cloudflare, que os guarda por até 7 dias. Esses logs registram o que cada página e a instância fizeram, com os nomes de exibição dos membros, mas nunca um segredo, um endereço IP ou qualquer conteúdo compartilhado.

### 5. Configurar a instância

Abra o endereço que o deploy mostrou e [configure a instância](#3-configurar). Você também pode colar o segredo no endereço, como `https://graeae.<seu subdomínio>.workers.dev/setup#<seu segredo de configuração>`: a parte depois de `#` nunca é enviada pelo navegador em um endereço. Por esse caminho, a página não pede o seu nome de exibição: você fica como "Owner" até mudar o nome na página Você.

Se a página mostrar um segredo que falta ou que foi recusado, altere no painel, ou coloque em um novo `.secrets` e faça o deploy de novo: [Trocar um segredo](#trocar-um-segredo) tem os passos dos dois jeitos.

Depois, [defina o dia da virada](#4-definir-o-dia-da-virada), [convide pessoas](#5-convidar-pessoas) e [peça ao GitHub para avisar das novas versões](#6-ficar-sabendo-de-novas-versões).

## Opcional: domínio próprio

O graeae funciona no endereço `workers.dev`; você não precisa de um domínio. Para adicionar um domínio próprio, ele precisa estar na Cloudflare. No painel, vá em **Workers & Pages**, escolha o seu Worker, depois **Settings › Domains & Routes › Add › Custom Domain**, digite o endereço (domínio ou subdomínio) e clique em **Add Custom Domain**. A Cloudflare cria o registro DNS automaticamente. Não coloque esse endereço em `wrangler.jsonc`: a configuração do repositório não define rotas para evitar editar um arquivo rastreado pelo git. Os deploys seguintes mantêm o domínio configurado.

O endereço `workers.dev` continua funcionando em paralelo. O navegador é reconhecido por endereço, então um dispositivo reconhecido em um endereço não é reconhecido no outro. Configure o domínio próprio antes de convidar alguém. Se já houver pessoas na instância, abra o endereço de configuração no novo domínio, acesse a página do dono por lá, vá em **Pessoas**, escolha cada membro, clique em **Deixar entrar de novo** e envie o novo link.

## Atualizar

Nada se atualiza sozinho. Para ficar sabendo de uma versão nova, [peça ao GitHub para avisar](#6-ficar-sabendo-de-novas-versões): na página do graeae, **Watch › Custom › Releases**.

A versão que a sua instância está rodando aparece no fim do menu da página do dono. Clique nela para ver todas as versões, com a mais nova primeiro. Se não aparecer nenhuma, a sua é a v0.1.3 ou uma anterior.

Antes de atualizar, leia a entrada da versão no [CHANGELOG.md](CHANGELOG.md): quando uma atualização exige algum passo manual, isso aparece lá. Membros, salas e segredos são mantidos dos dois jeitos.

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

Se você perder todos os dispositivos ou algum for roubado, abra `/setup#<seu segredo de configuração>` no endereço da instância, em qualquer navegador. (Depois que há um dono, só `/setup` mostra "Nada por aqui".) Esse navegador vira um dispositivo do dono e todos os outros dispositivos do dono são esquecidos, então quem pegou o aparelho deixa de ser o dono. Se um dispositivo foi roubado, olhe em seguida **Convites** e **Pessoas** na página do dono: quem estava com ele pode ter criado um convite para si, e esse convite continua valendo. Cancele ou remova o que você não reconhecer. Os dispositivos dos outros membros não são afetados.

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

- **`SETUP_SECRET`**: crie um novo como o [formulário do botão](#2-clicar-no-botão) pede (64 letras e números, sem símbolos) ou com o comando do [passo 3](#3-preencher-o-arquivo-de-segredos). O antigo para de funcionar quando o novo chega à instância. Os dispositivos do dono continuam reconhecidos.
- **`SFU_APP_ID` e `SFU_APP_SECRET`**: crie um novo aplicativo de servidor de mídia em **Realtime › Serverless SFU**, faça o deploy dos dois valores juntos, confira se funcionam, como explicado abaixo, e depois exclua o aplicativo antigo. Faça isso quando ninguém estiver com uma sala aberta: tudo o que estiver sendo compartilhado e assistido no aplicativo antigo termina quando ele é excluído.
- **`TURN_KEY_ID` e `TURN_KEY_TOKEN`**: crie uma nova chave TURN em **Realtime › TURN**, faça o deploy dos dois valores juntos e confira se funcionam, como explicado abaixo. Exclua a chave antiga no dia seguinte. As abas abertas recebem uma credencial da nova chave na próxima renovação, em até 11 horas, ou antes se reconectarem. Até lá, excluir a chave antiga pode derrubar quem estiver usando o retransmissor.

**Depois, confira se o novo valor funciona.** Ele pode levar até 5 minutos para chegar a uma instância com alguma sala aberta, então espere esse tempo antes de testar.

- **O segredo de configuração:** abra `/setup#<o novo segredo>` no endereço da instância. Se você entrar, ele funciona. Se aparecer "Nada por aqui", o valor que está no Worker é outro ou tem menos de 32 caracteres: troque de novo.
- **Os outros quatro:** abra uma sala, ou recarregue a página se ela já estiver aberta, e clique em **Compartilhar webcam**. Se a sua webcam ficar ao vivo, os quatro funcionam. Se a página disser que o compartilhamento não começou, abra `/setup#<seu segredo de configuração>`: ela mostra quais valores a Cloudflare recusa.

Abrir `/setup#…` também faz a instância esquecer os seus outros dispositivos. Para trazer um de volta, use **Adicionar dispositivo** na página Você.

### Parada de emergência para abuso do retransmissor

O graeae não consegue ver o tráfego do retransmissor, e o navegador de um membro removido pode manter uma credencial do retransmissor por até 12 horas. Se os números do retransmissor no painel subirem sem ninguém assistindo, troque a chave do retransmissor: crie uma nova, faça o deploy como em [Trocar um segredo](#trocar-um-segredo) e exclua a antiga na hora, sem esperar o dia seguinte. A Cloudflare passa a recusar as credenciais emitidas pela chave antiga, mas [não imediatamente](https://developers.cloudflare.com/realtime/turn/generate-credentials/): os retransmissores ainda podem aceitar uma delas até verificarem se a chave existe. De qualquer forma, cada credencial expira 12 horas depois de ser emitida.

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
