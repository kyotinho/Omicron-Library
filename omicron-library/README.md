# Omicron Library

App de estudo que junta as lições do QuantFrame, as 56 aulas do Quantopian, os cursos de Python do QuantEcon e 53 recursos estudáveis (ferramentas, datasets, papers e cursos gratuitos). O app abre numa landing page; dentro dele, a tela **Hoje** mostra a próxima lição da trilha do seu perfil, as revisões do dia e o progresso. Há ainda a trilha em etapas, a área Explorar (áreas, capítulos e biblioteca), revisões espaçadas, busca, anotações e uma página de ecossistema para contas e pastas. Versão 1.4.0.

É um site estático: HTML, CSS e JavaScript puros, sem etapa de build. Os dados ficam em `data/` e o progresso fica no `localStorage` do navegador.

## Rodar localmente

Os dados são carregados com `fetch`, então abrir o `index.html` direto do disco não funciona. Sirva a pasta com qualquer servidor local:

```bash
npx serve .          # ou
python3 -m http.server 8000
```

Depois abra http://localhost:3000 (com o serve) ou http://localhost:8000 (com o Python).

## Deploy na Vercel

**Opção 1: pelo GitHub (recomendada, faz deploy a cada push)**

1. Crie um repositório e envie esta pasta (`git init`, `git add .`, `git commit -m "Omicron Library"`, `git push`).
2. Na Vercel, clique em *Add New → Project* e importe o repositório.
3. Em *Framework Preset*, escolha **Other**. Deixe *Build Command* vazio e use a raiz como *Output Directory*.
4. Clique em *Deploy*.

**Opção 2: pela linha de comando**

```bash
npm i -g vercel
vercel          # primeiro deploy, de prévia
vercel --prod   # produção
```

O `vercel.json` define o cache dos dados e dos arquivos estáticos e impede o cache do service worker.

## Estrutura

```
index.html              casca do app (menu lateral e busca)
assets/app.js           toda a lógica: dados, estado, rotas e páginas (landing em #/, app em #/hoje)
assets/style.css        estilos, com tema claro e escuro
sw.js                   service worker (funciona offline depois da primeira visita)
data/catalog.json       áreas, capítulos, lições, perfis, roteiros, adições e biblioteca
data/qf_<código>.json   notas completas de cada capítulo do QuantFrame (carregadas sob demanda)
data/quantopian.json    notas das 56 aulas do Quantopian
data/quantecon.json     375 aulas do QuantEcon: 198 resumidas e 177 só listadas
data/recursos.json      53 recursos: 15 ferramentas, 15 datasets, 12 papers e 11 cursos
```

## Rotas

`#/` landing · `#/hoje` · `#/trilha` (e `#/trilha/carreira`) · `#/perfil` · `#/explorar` · `#/area/<id>[/qp|qe|rc]` · `#/area/rec[/dataset|paper|course]` · `#/ch/<código>` · `#/item/<id>` · `#/revisoes` · `#/progresso` · `#/ecossistema` · `#/ajustes` · `#/biblioteca` · `#/novidades` · `#/adicoes`

## Onde fica o progresso

Tudo fica no `localStorage`, na chave `qs:v1`: status de cada aula e recurso, tópicos marcados como entendidos, anotações, agenda de revisões, checklist dos roteiros, avaliação das adições e o ecossistema (contas sem senha, pastas e links de livros). Use **Ajustes → Exportar backup** para ter uma cópia e **Importar backup** para levar o progresso para outro navegador.

## Próximos passos possíveis

- Sincronização entre aparelhos com login (Supabase ou Firebase), no lugar do `localStorage` — a página Ecossistema já tem o modelo de dados.
- Flashcards gerados a partir das perguntas de entrevista e dos exercícios.
- Metas semanais e lembretes.
- Inclusão das adições aprovadas como aulas novas.
- Edição das notas pelo próprio app.
