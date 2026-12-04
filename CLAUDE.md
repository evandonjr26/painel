# Painel do Evando — guia para o Claude

Site pessoal em **evandojunior.com.br** (GitHub Pages, branch `main`, raiz; arquivo `CNAME`).
O dono não programa: explique em português simples, breve e didático. Faça tudo por ele e só peça algo se for indispensável.
Não mexa no repositório `erhub`.

## Arquivos
- `index.html` — o painel inteiro (HTML/CSS/JS num arquivo só).
- `linkaula/` — LinkAula: computador exibe um PDF (`?exibir`), celular controla (`?controle`). Usa `pdf.min.mjs` local.
- `transfere/` — Transfere Fácil: envia arquivos/textos com código de 6 dígitos; somem em 1 hora.
- `servidor/` — cópia do código dos dois Cloudflare Workers (a versão publicada fica na Cloudflare):
  - `painel-api.js` → worker `painel-api` (https://painel-api.evandojunior.workers.dev/data). Guarda os dados do painel no KV, chave `state`. Protegido por senha (o hash fica no secret `PASS_HASH`; a senha não fica no código).
  - `ferramentas-api.js` → worker `ferramentas-api` (Durable Object `Room` para o LinkAula + KV `FILES` para o Transfere).
- Publicar worker: API da Cloudflare (api.cloudflare.com), PUT multipart em `/accounts/{conta}/workers/scripts/{nome}`. Mantenha os bindings que já existem; consulte-os antes em `.../workers/scripts/{nome}/settings`.

## Regras do painel (importantes)
- O dono tem TOC: **nada de sequência/streak, "fez ou não", punição, emojis em chips**. Progresso só cresce (a cidade).
- Água: meta diária de 3 L (`water.days`). Treino: 2 por semana, mostrado como 2 bolinhas (`train.days`, semana de segunda a domingo).
- Anotações opcionais em `notes.water` / `notes.train`.
- Cidade: 48 construções, plano de 1 ano começando em 2026-10-26, marco de 1 ano.
- Nada de botões perigosos: apagar dia pede dois toques. Não recriar "Apagar exemplos", "Casa", "Novo hábito", cargas/exercícios.
- **Hábitos novos** só quando o dono pedir: adicionar em `habits` (`{id, n, c, days}`) no KV ou no código.
- Ao trocar o `index.html`, mantenha a tela de senha e a sincronização (`save/push/pull/sync`, `mig`).
- Dados reais ficam no KV, não no repositório. Para corrigir histórico, edite o KV `state` pela API da Cloudflare (leia, altere, grave) e peça ao dono para recarregar o site.
- Datas: o dono está em Brasília (America/Sao_Paulo); use esse fuso para "hoje".

## Revisão semanal
Tarefa agendada toda segunda às 6h (Brasília): lê água/treino do site e a página do Notion Pessoal > MEV > Histórico pessoal, e sugere se é hora de um hábito novo (sem pressa, qualidade primeiro).
