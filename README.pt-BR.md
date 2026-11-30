# YouTube Download

[English](README.md) · [Русский](README.ru.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Polski](README.pl.md) · **Português (Brasil)** · [Türkçe](README.tr.md) · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

Um userscript que adiciona ao YouTube um botão de download bem integrado.
Um só menu salva o quadro atual, a miniatura, o vídeo (até 720p) ou a faixa de
áudio — em vídeos normais, transmissões ao vivo e Shorts.

- **Quadro atual** — exatamente o quadro pausado, salvo como PNG ou JPEG, com um
  botão **Copiar para a área de transferência** de um clique ao lado.
- **Miniatura** — a maior variante conhecida pela resposta do player, com os
  tamanhos usuais do `i.ytimg.com` como alternativa e o mesmo botão **Copiar para
  a área de transferência** de um clique do quadro.
- **Vídeo** — streams progressivos (geralmente 360p) são salvos diretamente;
  quando a qualidade desejada só existe como faixas DASH separadas, o script
  baixa vídeo e áudio e os une em um MP4 no navegador. Se o vídeo oferece vários
  idiomas de áudio, qualquer um desses caminhos pergunta antes qual faixa salvar.
- **Somente áudio** — a faixa de áudio como M4A, ou WebM quando o YouTube só
  entrega o áudio em WebM, perguntando o idioma quando há vários.
- **Configurações** — idioma da interface (automático mais 10 idiomas), formato
  do quadro, restaurar e **Copiar registros** para diagnóstico.
- Temas claro e escuro no estilo do YouTube, animações de abertura e fechamento,
  navegação por teclado, downloads canceláveis e códigos de erro legíveis.

Tudo roda localmente no navegador: sem servidores, sem análises e sem envio de
dados para lugar nenhum, exceto as requisições ao YouTube e ao `googlevideo.com`
de que o próprio download precisa.

> **Status:** `1.8.1`, a primeira linha de versões públicas. O player de desktop
> é suportado; mais melhorias estão planejadas. Os `@updateURL` / `@downloadURL`
> do script apontam para `main`, então a URL de instalação direta abaixo sempre
> leva à compilação mais recente.

## Capturas de tela

O userscript real em uma página do YouTube ao vivo.

![Menu de download aberto em um vídeo](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**Menu de download** — um único menu salva o quadro pausado, a miniatura, o vídeo em cada qualidade que o YouTube oferece ou a faixa de áudio.

| | |
|---|---|
| ![Lista de formatos com qualidades e uma linha só de áudio](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formatos e áudio** — a lista mostra as qualidades que o YouTube realmente entrega, com contêiner e tamanho, além de uma linha só de áudio | ![Configurações com idioma e formato do quadro](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Configurações** — idioma da interface, formato do quadro, redefinir e copiar registros |

![Menu de download na barra de ações do Shorts](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — o mesmo menu abre à esquerda a partir da barra de ações, com as faixas de áudio dubladas indicadas.

## Instalação rápida

1. Instale um gerenciador de userscripts — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) ou
   [ScriptCat](https://scriptcat.org/).
2. Abra a URL de instalação abaixo; o gerenciador oferece a instalação.

**URL de instalação (GitHub — a mais recente):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Instalar a partir de URL (painel)

| Gerenciador | Caminho |
|---------|------|
| Tampermonkey | Painel → **Utilitários** → **Instalar a partir de URL** |
| Violentmonkey | Painel → **+** → **Instalar a partir de URL** |
| ScriptCat | Instale a [extensão](https://scriptcat.org/) e use **Instalar a partir de URL** com a URL direta |

### Instalação manual

1. Abra o [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) compilado (ou execute `npm run build` após clonar).
2. Copie o arquivo inteiro.
3. No gerenciador, crie um novo script, cole o código e salve.

## Atualizações

O cabeçalho contém `@updateURL` e `@downloadURL` apontando para os arquivos
diretos em `main`, então gerenciadores compatíveis atualizam o script
automaticamente. Passos de lançamento para mantenedores:
[docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## Como usar

- **Vídeo normal e transmissão ao vivo.** O botão redondo de download aparece
  duas vezes: na barra de ações abaixo do vídeo — ao lado de **Compartilhar**,
  **Salvar** e do próprio botão de download do YouTube, no mesmo estilo tonal —
  e na barra de controles direita do player, à esquerda da engrenagem. Os dois
  abrem o mesmo menu (abaixo e acima do botão, respectivamente). Se a barra de
  ações faltar, o botão do player continua; se as duas faltarem, o botão flutua
  no canto superior direito do player.
- **Shorts.** O botão aparece na barra de ações à direita; se a marcação mudar,
  ele recorre a um botão flutuante ao lado do player. O menu abre à esquerda.
- **Quadro.** Pause o vídeo, abra o menu e escolha **Salvar quadro**. O botão de
  copiar ao lado coloca um PNG na área de transferência.
- **Qualidade.** A lista mostra os formatos realmente disponíveis: resolução,
  contêiner e tamanho. Uma linha de arquivo único baixa diretamente; quando uma
  altura só existe como faixas DASH separadas, uma linha de união as junta em um
  MP4 no navegador e só é oferecida quando essa altura não tem uma versão de
  arquivo único reproduzível. Se o vídeo tiver vários idiomas de áudio, a dica da
  linha progressiva os lista e o clique pergunta qual salvar; o arquivo
  progressivo é então remuxado com a faixa escolhida.
- **Cancelar.** Durante um download, a linha mostra o progresso e um botão de
  cancelar. Fechar o menu não interrompe o download.

- Todos os textos da interface e os rótulos do botão seguem o idioma escolhido,
  inclusive após mudar uma configuração — sem recarregar. O menu é uma caixa de
  diálogo comum: `Tab` e as setas movem, `Enter` executa um item, `Esc` fecha e
  devolve o foco ao botão que o abriu.

## Recursos

### Um menu, quatro coisas para salvar

O menu é agrupado pelo que dá para salvar, e um grupo só aparece quando tem algo
a oferecer:

- **Quadro atual** — desenhado do elemento `<video>` em um canvas na resolução de
  reprodução e salvo com o horário do quadro no nome do arquivo (por exemplo
  `Título [quadro 01-02-03].png`), para que vários quadros de um mesmo vídeo
  nunca se sobrescrevam. PNG é sem perdas; JPEG é menor e usa a qualidade das
  configurações. O botão **Copiar** ao lado coloca um PNG na área de transferência
  (a área de transferência assíncrona aceita PNG de forma confiável), com uma
  alternativa HTML para gerenciadores antigos.
- **Miniatura** — a maior miniatura listada na resposta do player; quando a
  resposta não está disponível, o script tenta os nomes usuais `maxresdefault`,
  `sddefault`, `hqdefault`, `mqdefault` e `default` nessa ordem e fica com a
  primeira que carregar. O botão **Copiar** ao lado coloca a imagem na área de
  transferência como PNG, convertendo o JPEG servido pelo YouTube.
- **Vídeo** — todos os formatos progressivos até 720p, uma linha por qualidade e
  contêiner, mais opções de união para alturas que existem apenas como faixas
  DASH. Cada linha informa sua própria resolução, contêiner e tamanho. Se o vídeo
  tiver vários idiomas de áudio, a dica da linha os lista e o clique os mostra
  antes do download: primeiro o idioma da interface, depois a faixa padrão —
  tanto no par unido quanto no arquivo progressivo.
- **Áudio** — a melhor faixa `audio/mp4` (AAC) como M4A, com a mesma escolha de
  idioma quando o vídeo tem vários.

Opções que não podem funcionar continuam visíveis, desativadas, com um motivo de
uma linha — nunca escondidas em silêncio.

### União no navegador

O YouTube só entrega 720p como faixas separadas de vídeo H.264 e áudio AAC.
Quando uma linha de união é escolhida, o script:

1. baixa as duas faixas com requisições de intervalo, em blocos de 2 MB por
   quatro conexões, informando o progresso combinado;
2. remultiplexa tudo em um único MP4 com
   [`mp4box.js`](https://github.com/gpac/mp4box.js) — sem `ffmpeg.wasm` e sem
   servidor; as entradas `avcC` e `esds` são copiadas das faixas de origem, então
   a saída toca nativamente em navegadores e players;
3. verifica se o resultado tem uma caixa `moov` e uma `mdat` e pelo menos 1 KB
   antes de entregá-lo ao navegador, para que um arquivo truncado seja um erro, e
   não um download.

### Downloads que sobrevivem à política de links do YouTube

O `googlevideo.com` responde a um GET simples com `403`, entrega só alguns
megabytes por URL assinada e cada vez mais exige um token PO ou serve apenas
stubs SABR. O script resolve isso como o player:

- toda requisição de mídia é uma requisição `Range` explícita; uma sondagem
  `bytes=0-1` descobre o tamanho exato e se os intervalos são respeitados;
- a URL assinada exata usada pelo próprio player é reaproveitada — seu parâmetro
  `n` já está resolvido e seu token PO já está anexado;
- quando uma URL assinada para de funcionar no meio do download, o mesmo bloco
  continua do mesmo deslocamento em uma URL nova obtida do player, então nada é
  descartado e o progresso nunca volta;
- quando a página só oferece stubs SABR, o player é consultado por clientes
  alternativos verificados (TVHTML5, Android VR, visionOS, iOS Producer,
  Android) e a primeira resposta com URLs diretas é usada;
- um stream progressivo recusado recorre ao par adaptativo da mesma altura e o
  une, preservando qualidade e áudio.

### Uma interface com aparência nativa

- O menu é renderizado em um shadow root, então os estilos do YouTube não entram
  e os nossos não saem.
- As cores seguem os temas claro e escuro do YouTube, com superfícies de 12 px,
  destaques de linha de 8 px, ícones de 24 px e os acentos `#065fd4` / `#3ea6ff`.
- A abertura e o fechamento são animados a partir do botão (para cima, para baixo
  ou para a esquerda); as seções sobem em sequência; `prefers-reduced-motion`
  desativa tudo.
- Os toasts são snackbars no estilo do YouTube com o código de erro em sua
  própria etiqueta.
- Anéis de foco, estado `aria-*` no botão e uma armadilha de foco tornam o menu
  utilizável pelo teclado.

## Limitações

- **720p é o teto.** Um limite deliberado da primeira linha de versões;
  resoluções maiores dependem de VP9/AV1 e do throttling por `n`, que exigem
  outro pipeline.
- Apenas o player de desktop de `www.youtube.com` é suportado. A web móvel
  (`m.youtube.com`) usa outra barra de controles e não é suportada.
- Streams protegidos por `signatureCipher` não são suportados: essas linhas
  aparecem, mas ficam desativadas com uma explicação. O contorno de assinatura
  não é implementado.
- A união suporta apenas H.264 (AVC) + AAC em MP4. Se o YouTube não oferecer esse
  par, resta um stream progressivo ou o download somente de áudio.
- Se o player não oferecer nem URLs novas nem um cliente alternativo com links
  diretos, o download termina com `YD-3004` em vez de um arquivo quebrado.
- Vídeos com DRM, pagos e privados, além dos restritos por idade, não estão
  disponíveis.
- Em uma transmissão ao vivo em andamento dá para salvar o quadro e a miniatura;
  o arquivo de vídeo completo só existe depois que a transmissão termina.
- Um arquivo unido é um MP4 normal com faixas corretas, mas sem os metadados
  próprios do YouTube (capítulos, legendas e assim por diante).
- A união acontece na thread principal, então montar um arquivo de várias
  centenas de megabytes pode congelar a aba por um instante.

## Configurações

Abra o menu e escolha **Configurações** no rodapé.

| Configuração | Valores | Padrão |
| --- | --- | --- |
| Idioma | Automático / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Automático (idioma do navegador) |
| Formato do quadro | PNG / JPEG | PNG |

- **Automático** segue os idiomas preferidos do navegador e usa o primeiro com
  dicionário (`de-AT` → alemão, `pt-BR` → português, `es-419` → espanhol); um
  idioma não suportado recorre ao inglês. O seletor de idioma é uma lista
  suspensa que mostra cada idioma com seu próprio nome.
- Mudar uma configuração aplica na hora e é salvo em `localStorage` sob
  `yd_settings_v1`; não há nada a confirmar.
- **Restaurar padrões** não pergunta nada e restaura as duas configurações.
- **Copiar registros** copia um relatório de diagnóstico higienizado (veja
  abaixo). Parâmetros assinados de URL nunca aparecem nele.

Configurações futuras seguem a mesma regra: chaves desconhecidas são descartadas
ao carregar, salvar e restaurar, e valores inválidos são substituídos pelos
padrões, então uma entrada antiga ou editada à mão nunca pode quebrar o menu.

## Códigos de erro

Cada mensagem aparece como um toast junto com seu código, para que um relatório
possa nomear a falha exata.

| Código | Significado |
| --- | --- |
| `YD-1001` | Falha no barramento de eventos interno |
| `YD-1002` / `YD-1003` | Armazenamento ou configurações indisponíveis |
| `YD-1101` | Falha no rastreamento de navegação |
| `YD-2001` / `YD-2002` | Não foi possível ler os dados do player |
| `YD-2101` / `YD-2102` | Sem formatos / stream protegido por assinatura |
| `YD-3001` / `YD-3002` | Erro de HTTP ou de rede |
| `YD-3003` | O navegador não conseguiu salvar o arquivo |
| `YD-3004` | O YouTube recusou a requisição de mídia (403) |
| `YD-4101` | O navegador bloqueou o acesso ao quadro do vídeo |
| `YD-4102` | Não foi possível copiar a imagem para a área de transferência |
| `YD-5101` / `YD-5102` | Erro de união / codecs não suportados |

## Diagnóstico

**Configurações → Copiar registros** coloca na área de transferência um relatório
com a versão, a hora, a página (apenas `v=<id>`), o user agent, o gerenciador de
userscripts, as configurações e as últimas 400 entradas do registro: origem da
resposta do player, cada requisição a um cliente alternativo, a sondagem de
intervalos, cada bloco, renovações de URL, uniões, salvamentos e erros com seus
códigos.

O relatório pode ser encaminhado com segurança: de uma URL de mídia só ficam o
host, o `itag` e o `mime`, então `pot`, `expire` e `n` nunca saem do navegador.

Para mais detalhes no console, execute `localStorage.setItem('yd_debug', '1')` e
recarregue; as linhas `debug`/`info` também passam a ser impressas no console.
`warn`/`error` são impressas sempre. Remova a chave com
`localStorage.removeItem('yd_debug')`.

## Desenvolvimento

```bash
npm install
npm run dev            # Vite + recarregamento a quente do userscript
npm run lint           # verificações estáticas (ESLint)
npm test               # testes unitários e de integração (node:test)
npm run check:i18n     # todos os dicionários batem com as chaves em inglês
npm run check:version  # versão em constants/package.json/package-lock
npm run check:licenses # THIRD_PARTY_LICENSES bate com os pacotes instalados
npm run build          # lint + dist/ + uma cópia na raiz do repositório
npm run verify:artifacts
npm run ci             # tudo acima, em ordem
```

A versão precisa ser elevada em quatro lugares ao mesmo tempo a cada mudança
visível — `src/core/constants.js`, `package.json`, `package-lock.json` e
`CHANGELOG.md` — senão o `npm run ci` falha em `check:version`.

Stack: Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
módulos ES e [`mp4box.js`](https://github.com/gpac/mp4box.js). Os testes usam o
`node:test` embutido; o teste de integração da união precisa de `ffmpeg`/`ffprobe`
no `PATH` e é ignorado sem eles.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — mapa dos módulos e fluxo de
  dados.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — build, testes locais, depuração,
  lista manual e lançamento.
- [CONTRIBUTING.md](CONTRIBUTING.md) — regras e processo de pull request.
- [AGENTS.md](AGENTS.md) — instruções para agentes de IA que trabalham no
  repositório.

## Licença

[MIT](LICENSE) © 2026 NemoKing1210. As dependências incluídas estão listadas com
seus avisos em [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

Este projeto não é afiliado ao YouTube ou ao Google. Baixe apenas conteúdo sobre
o qual você tem direitos.
