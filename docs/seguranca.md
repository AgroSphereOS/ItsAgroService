# Revisão de segurança — v1.1.0 (14/12/2026)

Escopo: código do site (`src/`), API (`api/`), scripts de banco (`db/`),
configuração do Vercel, dependências e histórico git deste pacote.

## Resumo

| Área | Resultado |
|---|---|
| Chaves e senhas no código | Nenhuma encontrada |
| Chaves e senhas no histórico git | Nenhuma encontrada; o `.env` nunca foi versionado |
| Banco exposto no navegador | Não. A `DATABASE_URL` só existe na API e não aparece no build |
| Dados de clientes no JavaScript do site | Não. Vêm do banco, recortados por perfil |
| Dependências (`npm audit`) | 0 vulnerabilidades (antes eram 4, sendo 3 altas) |
| Testes da API | 73 passando |
| Testes do site | 99 passando |

## Corrigido nesta versão

| # | Gravidade | Problema | Correção |
|---|---|---|---|
| 1 | Alta | `react-router` 7.18.4 tinha poluição de protótipo e negação de serviço | Atualizado para 7.18.7 |
| 2 | Alta (só em dev no Windows) | `vite`/`esbuild` permitiam ler arquivos da máquina pelo servidor de desenvolvimento | `vite` 7.3.8, `esbuild` 0.28.2 |
| 3 | Média | Sem cabeçalhos de segurança: o site podia ser embutido em iframe (clickjacking) e não tinha CSP | `vercel.json` com CSP, HSTS, `X-Frame-Options`, `nosniff`, Referrer e Permissions Policy |
| 4 | Média | `/api/sync` aceitava data de alteração no futuro: um registro "do ano 2999" vencia toda edição seguinte e travava exclusões | A data é limitada ao relógio do servidor |
| 5 | Média | O limite de tentativas de login lia `x-forwarded-for`, que dá para forjar | Usa `x-real-ip`, preenchido pelo Vercel |
| 6 | Média | Build de produção com todo o JS embutido no HTML impedia uma CSP que bloqueie script injetado | Arquivos separados em produção; arquivo único só no preview |
| 7 | Baixa | Sem limite de tamanho por registro no sync | Limite de 64 KB por registro |
| 8 | Baixa | Cookie malformado derrubava a requisição com erro 500 | O cookie é ignorado |
| 9 | Baixa | O rewrite do Vercel podia capturar `/api/*` | Rewrite exclui `/api/` |
| 10 | Baixa | Endereço real do banco Neon (host e usuário) na documentação | Trocado por placeholder |
| 11 | Baixa | O modo demo (sem senha) podia ir para produção por engano | O build falha se `VITE_AUTH_MODE=demo` estiver no deploy de produção |

## O que já estava correto

- Senhas com scrypt e sal aleatório. A comparação usa tempo constante.
- Login com resposta idêntica para e-mail inexistente e senha errada, além do bloqueio após 5 falhas.
- Sessão em cookie HttpOnly, SameSite=Lax e Secure. O banco guarda só o hash do token.
- Toda consulta SQL usa parâmetros (sem concatenação), então não há injeção de SQL.
- As permissões são checadas no servidor em toda requisição, e não só na tela.
- A exportação CSV neutraliza fórmulas (`=`, `+`, `@`).
- Não há `dangerouslySetInnerHTML`, `eval` nem `innerHTML` no código.

## v1.1.0: dados fora do código

Antes, os cadastros (clientes com CNPJ, e-mail e telefone) e os painéis (ordens
de serviço de todos os clientes, produção, desempenho, nomes de colaboradores)
estavam escritos no JavaScript do site. Qualquer pessoa, mesmo sem login,
conseguia baixá-los, e um cliente conseguia ver as ordens dos outros.

Agora:

- **Banco.** Os dados moram no Neon: os cadastros na tabela `records`, os
  painéis em `app_dados`. A importação é feita por `npm run db:importar`.
- **`/api/dados`.** A rota exige login e recorta os dados no servidor:
  - um conjunto só é entregue a quem pode abrir a tela que o usa;
  - o Cliente recebe só as ordens da própria empresa;
  - um conjunto novo, sem regra definida, nunca é entregue.
- **Build de produção.** Não contém nenhum dado nem os usuários de
  demonstração. Isso foi conferido texto a texto contra o arquivo de dados.
- **Modo demo.** O arquivo de dados só entra no build quando
  `VITE_AUTH_MODE=demo`, e esse build é bloqueado no deploy de produção.
- **Testes.** Os testes da API cobrem o recorte por perfil. Também houve um
  teste de ponta a ponta: um cliente BRF navegou no build de produção e
  nenhuma resposta trouxe nome de outro cliente.

**Atenção:** `db/dados/semente.json` contém os dados reais. Ele não vai para o
site, mas está no repositório. Mantenha o repositório do GitHub **privado**.

## Recomendações para o deploy

1. No Vercel, deixar `DATABASE_URL` apenas em *Environment Variables* e nunca
   criar `VITE_AUTH_MODE` no ambiente de produção.
2. Se o repositório no GitHub já foi público em algum momento com um `.env`,
   trocar a senha do banco no painel do Neon.
3. Rodar `npm run check` antes de cada deploy (tipos, auditoria e build).
