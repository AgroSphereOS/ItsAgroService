# IT'S AgroService — powered by AgroSphere'OS

Sistema de gestão de inspeções e operações agroindustriais desenvolvido
pela **AgroSphere'OS** sob medida para a **IT'S AgroService**.

White-label: a marca do cliente aparece em primeiro plano (sidebar, hero,
título e favicon); a desenvolvedora assina rodapés, dialogs "sobre" e a
Command Palette — "powered by AgroSphere'OS".

Construído do zero com React, TypeScript, Vite, Tailwind CSS v4, Lucide React
e Framer Motion. Nenhum código ou dado do sistema anterior foi importado.

## Organizacao v0.5

Uma funcao, um destino. Os menus paralelos Ecossistema, Cadastros e
Administracao foram substituidos por seis areas de trabalho:

| Area | Conteudo |
| --- | --- |
| Gestao | Painel, indicadores e metas |
| Operacoes | Embarques, documentos, malha, locais e catalogos de inspecao |
| Financeiro | Resumo, contas, cartoes, categorias, caixa, fornecedores e bancos |
| Pessoas e parceiros | Colaboradores, cargos, desempenho, clientes, produtores e transportadoras |
| Patrimonio | Categorias de equipamentos, marcas e tags de pedagio |
| Relatorios | Consultas e exportacao CSV de todas as areas |

Configuracoes concentra preferencias, usuarios, historico de atividades e
biblioteca de interface. O sino abre a central de notificacoes. A busca
`Ctrl/Cmd + K` reconhece nomes antigos e mostra o caminho completo de cada
funcao. O Inicio apresenta as seis areas e os acessos recentes.

37 telas registradas, menu contextual, breadcrumbs e seletor mobile.
Links antigos, inclusive `?aba=`, redirecionam para o destino equivalente.
O mapa completo e as decisoes estao em `docs/navigation-map.md`.

Os formularios, tabelas, filtros, indicadores, exportacoes, modais, temas e
componentes existentes foram mantidos. Os cadastros locais acompanham a
navegacao entre paginas. Nenhuma chave de dados existente foi removida.

### Mapa de embarques

O mapa usa a divisao politica oficial do IBGE, com os 27 contornos estaduais,
siglas posicionadas no polo de inacessibilidade de cada estado e cores por
regiao. Os dados ficam em `src/data/mapa-ufs.ts` e sao gerados por
`scripts/gerar-mapa-ufs.mjs`:

```
node scripts/gerar-mapa-ufs.mjs
```

Clicar em um estado filtra as ordens de servico; a legenda de regioes faz o
mesmo para Norte, Nordeste, Centro-Oeste, Sudeste e Sul. O desenho e em SVG
puro, sem tiles externos, o que mantem o mapa estavel e leve.

Os dados incluem exemplos e referencias dos prints; o mapa e os indicadores
ainda nao sao em tempo real.

## Login e perfis de acesso

Cada pessoa entra com e-mail e senha, e o perfil decide menus, telas, edicao
e quais dados o servidor entrega:

| Perfil | Acesso |
| --- | --- |
| Gerencia | Tudo, inclusive financeiro, equipe, metas e usuarios |
| Funcionario | Rotina operacional: embarques, locais, catalogos, produtores e transportadoras |
| Cliente | So as ordens de servico e o relatorio da propria empresa, e o catalogo de servicos |

As regras ficam em `src/config/access.ts`, usado pelo site e pela API.
Matriz completa, seguranca e passo a passo: `docs/acessos.md`.

```
node db/migrate.mjs
node db/criar-gerente.mjs seu@email.com "Seu Nome"
```

## Arquitetura

`src/App.tsx` e o ponto de composicao dos providers e das rotas.

| Diretorio | Responsabilidade |
| --- | --- |
| `src/components/ui` | Componentes reutilizaveis e acessiveis |
| `src/components/layout` | Shell, sidebar e header |
| `src/components/platform` | Comandos, notificacoes e apresentacao |
| `src/config/navigation.ts` | Fonte unica de areas, paginas, nomes e caminhos |
| `src/config/screens.tsx` | Registro tipado dos componentes de cada pagina |
| `src/config/legacy-routes.ts` | Redirecionamentos e guia de realocacao |
| `src/hooks` | Persistencia local validada |
| `src/providers` | Tema, workspace, notificacoes e toasts |
| `src/pages` | Paginas da fundacao |
| `src/types` | Contratos tipados da plataforma |
| `src/index.css` | Tokens, estilos e breakpoints |
| `src/styles/navigation.css` | Nova estrutura visual e menus contextuais |
| `tests/navigation.spec.ts` | Testes de rotas, dados, teclado e responsividade |

## Expansao

Novas paginas sao registradas em `src/config/navigation.ts` e seus componentes
em `src/config/screens.tsx`. `src/App.tsx` monta as rotas a partir do registro.
Sidebar, breadcrumbs, titulos e busca compartilham os mesmos metadados.

Todos os ajustes sao armazenados em `localStorage`, usando chaves com
prefixo `agrosphere.`. Valores persistidos sao validados antes do uso.
A notificacao de boas-vindas descreve a fundacao real; novas notificacoes
de demonstracao sao criadas somente por uma acao explicita na biblioteca.

## Desenvolvimento

`npm install` instala as dependencias. `npm run dev` inicia o Vite.
`npm run build` gera a aplicacao e `npm run preview` permite sua visualizacao.
Um servidor de producao deve redirecionar rotas da SPA para `index.html`.

A fonte web e fornecida pelo Google Fonts. A imagem de campo e um asset
local em `public/images/agrosphere-fields.jpg`.

### Exportacao em PDF

Os 15 relatorios podem ser exportados em PDF, gerado nativamente pelo sistema
(sem bibliotecas externas) em `src/utils/pdf-report.ts`. O documento e um
PDF 1.4 real, nao uma captura de tela:

- Papel A4 em **retrato (595 x 842 pt) ou paisagem (842 x 595 pt)**, escolhido na
  pre-visualizacao e aplicado na hora; texto selecionavel e pesquisavel.
- Margens simetricas de 40 pt: data, usuario e numeracao sao alinhados a direita
  dentro da area util, sem texto cortado na borda da folha.
- Cabecalho institucional, rodape com numeracao e linha de total geral
  calculada sobre as colunas numericas.
- Quebra de pagina controlada: o cabecalho da tabela e repetido em cada folha
  e nenhuma pagina sai vazia ou com espaco ocioso.
- Largura das colunas calculada pelo conteudo: colunas curtas permanecem
  inteiras e apenas a coluna textual mais larga e truncada com reticencias.
- Metadados de titulo e autor preenchidos para arquivamento.

A geracao ocorre no navegador e o arquivo e baixado como
`<relatorio>_<data>.pdf`. Cada exportacao em PDF e registrada no historico
de atividades.

## Verificacao

- `npx tsc --noEmit -p tsconfig.json`: verificacao de tipos.
- `npm run build`: build de producao.
- `npx playwright install --with-deps chromium`: preparar o navegador de testes.
- `npx playwright test`: testes de navegacao e regressao em Chromium.

Os testes cobrem todas as 37 telas, links antigos, breadcrumbs, busca por
nomes anteriores, uso por teclado, exportacao CSV, persistencia ao navegar,
temas e telas com viewport mobile. Evidencias locais ficam em `.artifacts/`.
## Banco de dados (Neon) + tempo real + deploy (Vercel)

O app sincroniza 20 entidades com o Postgres do Neon via `/api/sync`,
com resolução de conflitos (last-write-wins) e exclusões com concorrência
otimista. Sem API acessível, opera 100% local. Tutorial completo de ponta
a ponta (VS Code → Neon → GitHub → Vercel em `itsagroservice.vercel.app`):
`docs/database-setup.md`.

## Versões e segurança

- Versão atual: veja `package.json`. O histórico de mudanças fica no `CHANGELOG.md`.
- Revisão de segurança da versão atual: `docs/seguranca.md`.
- Antes de cada deploy: `npm run check` (tipos, `npm audit` e build).
- Para lançar uma versão nova: atualize o `CHANGELOG.md`, rode `npm version patch|minor|major`
  e depois `git push --follow-tags`.
