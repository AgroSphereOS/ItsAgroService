# Changelog

Todas as mudanças relevantes do IT'S AgroService ficam registradas aqui.
O projeto segue [versionamento semântico](https://semver.org/lang/pt-BR/):
`MAIOR.MENOR.CORREÇÃO`.

- **MAIOR**: muda algo que quebra o uso atual (banco, login, API).
- **MENOR**: funcionalidade nova que não quebra nada.
- **CORREÇÃO**: conserto sem funcionalidade nova.

A versão vem do `package.json` e aparece no rodapé do sistema e na tela de login.

## [1.1.0] — 2026-12-14

### Segurança
- Os cadastros e os painéis saíram do código do site e passaram a morar no banco. Antes, qualquer
  pessoa conseguia baixar pelo navegador os clientes, as ordens de serviço e os nomes de
  colaboradores, mesmo sem login.
- Nova rota `/api/dados`, que entrega os painéis já recortados no servidor:
  - um conjunto só vai para quem pode abrir a tela que o usa;
  - o Cliente recebe só as ordens da própria empresa.
- Os usuários de demonstração e o arquivo de dados só entram no build com `VITE_AUTH_MODE=demo`.

### Adicionado
- Migração `0004_dados.sql`, com a tabela `app_dados`.
- `npm run db:importar`, que carrega `db/dados/semente.json` no banco. Pode ser repetido sem
  sobrescrever edições.
- A lista de postos de supervisão da tela de Equipe agora vem das supervisões cadastradas.

### Atualização (para quem já usa a 1.0.0)
1. `npm run db:migrate`
2. `npm run db:importar`
3. Fazer o deploy.

## [1.0.0] — 2026-12-14

Primeira versão pronta para produção.

### Adicionado
- Login com usuários no banco. Senhas usam scrypt, e a sessão fica num cookie HttpOnly de 12 h.
- Perfis Gerência, Funcionário e Cliente. O Cliente vê só as ordens da própria empresa.
- Gerência pode editar o que cada perfil acessa (telas, cadastros, relatórios).
- Gestão de usuários com senha provisória, reset e desativação.
- Ficha lateral com edição rápida e histórico de alterações por registro.
- Visões salvas nas tabelas, cabeçalho fixo e barra de status.
- Simulação do assistente de WhatsApp.
- Script `db:gerente` para criar o primeiro acesso de Gerência pelo terminal.

### Alterado
- Visual de sistema com fontes IBM Plex, layout compacto e cabeçalhos com linha de dados.
- O build de produção gera arquivos separados com cache, e as bibliotecas ficam em pacotes próprios.
  O arquivo único fica só para o preview (`SINGLEFILE=1`).

### Segurança
- Cabeçalhos de segurança no Vercel: CSP, HSTS, anti-iframe, nosniff, Referrer e Permissions Policy.
- O rewrite do Vercel não intercepta mais `/api/*`.
- `/api/sync`:
  - datas de alteração no futuro são limitadas ao relógio do servidor;
  - registros têm limite de 64 KB;
  - a contagem de exclusões passou a ser real.
- Requisições de outro site são recusadas também pelo cabeçalho `Sec-Fetch-Site`.
- O limite de tentativas de login usa o IP informado pela plataforma (`x-real-ip`), que o navegador não consegue forjar.
- Um cookie malformado não derruba mais a requisição.
- O build falha se `VITE_AUTH_MODE=demo` for parar no deploy de produção.
- Dependências atualizadas: `react-router` 7.18.7 e `vite` 7.3.8. O `npm audit` está zerado.
- O endereço real do banco Neon foi removido da documentação.

### Removido
- Componentes e funções sem uso (`LiveBadge`, `DetailDrawer`, utilitários órfãos).
- Lista antiga de usuários de exemplo com e-mails pessoais.
- Nomes fixos de autor na auditoria (agora vale o usuário logado).

## [0.5.0] — versão original

Base recebida: front-end em React + Vite com dados de exemplo no navegador,
sincronização com Neon e sem login.
