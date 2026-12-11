# Mapa de Navegacao

Principio: uma funcao, um destino. A sidebar, os titulos, os breadcrumbs,
o seletor mobile, o guia e a busca usam `src/config/navigation.ts`.
Os grupos anteriores Ecossistema, Cadastros & Operacao e Administracao
deixam de ser entradas paralelas.

## Areas de Trabalho

| Area | Funcoes | Caminho |
| --- | --- | --- |
| Gestao | Painel de gestao (Cockpit), indicadores, metas | `/gestao` |
| Operacoes | Embarques, fluxo documental, malha, locais e catalogos de inspecao | `/operacoes` |
| Financeiro | Resumo, contas, cartoes, categorias de despesa, caixa, fornecedores e bancos | `/financeiro` |
| Pessoas e parceiros | Colaboradores, cargos, desempenho, clientes, produtores e transportadoras | `/pessoas` |
| Patrimonio | Categorias de equipamentos, marcas e tags de pedagio | `/patrimonio` |
| Relatorios | Catalogo unico de consultas e exportacao CSV | `/relatorios` |

Configuracoes fica separada do trabalho diario, com aparencia, workspace,
preferencias de notificacao, usuarios do sistema, historico de atividades
e biblioteca de interface. A central de notificacoes continua no sino.

## Decisoes

- **Financeiro Base** e **Tesouraria** passam a ser funcoes da mesma area Financeiro.
- **Instituicoes bancarias** e o catalogo de bancos/codigos; **Contas bancarias**
  sao as contas da empresa e seus saldos. Os cadastros continuam distintos.
- A antiga tela **Contas a Pagar** cadastra rubricas, nao pagamentos. O novo
  nome e **Categorias de despesa**, sem adicionar um modulo de lancamentos.
- **Metas** ficam em Gestao, com os indicadores de planejamento.
- **Desempenho da equipe** fica junto de Colaboradores e Cargos.
- **Fluxo documental** apresenta os indicadores antes chamados Gestao/Integra.
- **Regras documentais** configura arquivos e pendencias do antigo Modulo Integra.
- **Resultados de auditoria** sao parametros da inspecao, em Operacoes.
- **Historico de atividades** e a trilha local do sistema, em Configuracoes.
- Os niveis de clientes continuam filtros da mesma tela, nao novos modulos.
- Relatorios sao consultas aos mesmos dados, nao outra tela de manutencao.

## Compatibilidade

`src/config/legacy-routes.ts` resolve os links antigos e suas abas. As chaves
de armazenamento existentes foram mantidas. Parametros adicionais e fragmentos
de URL sao preservados; a aba antiga e consumida para selecionar a nova rota.
O redirecionamento usa `replace` para nao aprisionar o botao Voltar.

| Link anterior | Destino |
| --- | --- |
| `/administracao` | `/financeiro/contas-bancarias` |
| `/administracao?aba=cartoes` | `/financeiro/cartoes` |
| `/administracao?aba=contas-a-pagar` | `/financeiro/categorias-despesa` |
| `/administracao?aba=metas` | `/gestao/metas` |
| `/administracao?aba=historico` | `/configuracoes/historico` |
| `/cadastros/financeiro?aba=bancos` | `/financeiro/bancos` |
| `/cadastros/financeiro?aba=fornecedores` | `/financeiro/fornecedores` |
| `/cadastros/financeiro?aba=caixa` | `/financeiro/caixa-operacional` |
| `/gestao?aba=dashboards` | `/gestao/indicadores` |
| `/gestao?aba=desempenho` | `/pessoas/desempenho` |
| `/gestao?aba=mapa` | `/operacoes` |
| `/gestao?aba=integra` | `/operacoes/documentos` |
| `/operacao` | `/operacoes/estrutura` |
| `/operacao?aba=integra` | `/operacoes/regras-documentais` |
| `/operacao?aba=produtores` | `/pessoas/produtores` |
| `/operacao?aba=transportadoras` | `/pessoas/transportadoras` |
| `/operacao?aba=tags` | `/patrimonio/tags` |
| `/cadastros/usuarios` | `/configuracoes/usuarios` |
| `/cadastros/clientes` | `/pessoas/clientes` |
| `/cadastros/equipe` | `/pessoas` |
| `/cadastros/equipe?aba=cargos` | `/pessoas/cargos` |
| `/cadastros/ativos` | `/patrimonio` |
| `/preferencias` | `/configuracoes` |
| `/componentes` | `/configuracoes/componentes` |

O hub historico `/catalogos` tambem possui redirecionamentos para Produtos,
Servicos, Sementes, Resultados de auditoria e Tags. O guia interativo em
`/ajuda` permite pesquisar pelo nome anterior e abrir o destino correto.

## Preservacao e Limites

Os componentes existentes foram reutilizados. Formularios, tabelas, filtros,
graficos, widgets, exportacoes, modais, preferencias e estados continuam
disponiveis. Bancos, fornecedores, clientes, usuarios, cargos, colaboradores,
categorias de ativos e marcas agora preservam os cadastros locais ao navegar
entre as paginas. Os datasets previamente persistidos nao foram reiniciados.

Continua sendo uma previa local. Nao foram adicionados backend, autenticacao,
integracoes ou novos dados empresariais. Indicadores existentes incluem exemplos
e referencias visuais; nao sao monitoramento em tempo real. O historico local
nao equivale a uma trilha de auditoria segura de producao.

## Expansao

Adicione um `ScreenId`, registre a pagina em uma unica area de
`src/config/navigation.ts` e seu componente em `src/config/screens.tsx`.
O tipo `Record<ScreenId, ReactNode>` exige uma tela para cada identificador.
Nao crie uma segunda pagina para a mesma funcao: use um link contextual.