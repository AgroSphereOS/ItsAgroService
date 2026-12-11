# Login e perfis de acesso

Cada pessoa entra com o próprio e-mail e senha. O perfil decide o que aparece
no menu, quais telas abrem, o que pode ser alterado e quais dados o servidor
entrega. As regras padrão ficam em `src/config/access.ts`, usado pelo site e
pela API. A Gerência pode mudar o que Funcionário e Cliente acessam pela
própria tela, sem mexer no código (veja "Permissões editáveis").

## Os três perfis

| Perfil | Para quem | Resumo |
| --- | --- | --- |
| **Gerência** | Diretoria, coordenação administrativa | Tudo: gestão, financeiro, equipe, cadastros, relatórios, usuários e histórico. É o único perfil que cria logins. |
| **Funcionário** | Classificadores, supervisores, atendentes | Rotina operacional. Não vê financeiro sensível, metas, desempenho nem dados pessoais de colegas. |
| **Cliente** | Pessoas das empresas atendidas (BRF, INPASA…) | Só as ordens de serviço da própria empresa, o catálogo de serviços e o relatório de embarques dela. |

### Gerência

Acesso e edição em todas as 37 telas. Exclusivo da gerência:

- Gestão: Painel de gestão, Indicadores (faturamento) e Metas.
- Financeiro: Resumo, Contas bancárias (saldos), Cartões, Categorias de despesa, Fornecedores e Bancos.
- Pessoas: Colaboradores (CPF, contrato), Cargos e Desempenho da equipe.
- Operações: Regras documentais (configuração do fluxo).
- Patrimônio: Categorias e marcas.
- Configurações: Workspace, Usuários e acessos, Histórico de atividades e Biblioteca de interface.
- Relatórios: todos os 15.

### Funcionário

| Área | Tela | Acesso |
| --- | --- | --- |
| Operações | Mapa de embarques, Fluxo documental | consulta |
| Operações | Coordenações e supervisões | consulta |
| Operações | Locais de serviço | **edita** |
| Operações | Produtos, Serviços técnicos, Sementes, Resultados de auditoria | consulta |
| Financeiro | Caixa operacional (tetos de despesa em campo) | consulta |
| Pessoas | Clientes | consulta |
| Pessoas | Produtores, Transportadoras | **edita** |
| Patrimônio | Tags de pedágio | consulta |
| Relatórios | Locais de embarque, Locais de serviço, Tags de pedágio | consulta e exporta |
| Configurações | Aparência, Preferências de notificação | pessoal |

O funcionário edita o que ele mesmo encontra em campo (fazendas, armazéns,
produtores e transportadoras). O que é regra da empresa (catálogos, estrutura
e clientes) ele consulta.

### Cliente

| Área | Tela | Acesso |
| --- | --- | --- |
| Operações | Mapa de embarques, **só as O.S. da empresa dele** | consulta |
| Operações | Serviços técnicos (o que a IT'S oferece) | consulta |
| Relatórios | Locais de embarque, **só as linhas da empresa dele** | consulta e exporta |
| Configurações | Aparência, Preferências de notificação | pessoal |

O usuário cliente tem um campo **Empresa**. Ele vê as ordens de serviço cujo
nome do cliente contém essa palavra. "BRF" vê "BRF S.A.". "INPASA" vê todas as
unidades INPASA. Ao cadastrar, a tela mostra quantas O.S. o nome encontra.

## Permissões editáveis

Em **Configurações › Usuários e acessos › Permissões por perfil**, a Gerência
escolhe para Funcionário e para Cliente:

- **Telas:** sem acesso, consulta ou edita. Liberar uma tela já ajusta os
  cadastros que ela mostra.
- **Cadastros:** sem acesso, consulta ou edita (edita inclui criar, alterar e
  excluir). Vale em todos os lugares onde o cadastro aparece: listas, fichas,
  painéis, resumos e a sincronização com o banco.
- **Relatórios:** quais aparecem na central de relatórios.

A política fica no banco (tabela `app_access_policy`, migração `0003`). O
servidor recarrega a política a cada requisição autenticada, então a regra do
site e a da API são sempre a mesma. **Restaurar padrão** volta às regras do
código.

Fixos, fora da política: a Gerência sempre tem tudo; início, ajuda,
notificações e aparência ficam com todos; usuários, histórico e workspace (e o
cadastro de usuários) nunca são liberados a outros perfis, para ninguém
conseguir se dar mais acesso. O servidor descarta essas tentativas mesmo
vindas de uma requisição forjada.

## Ficha do registro e edição rápida

Clicar em um registro (cliente, colaborador, fornecedor, produtor, conta,
cartão etc.) abre a ficha no painel lateral, com o resumo e todos os campos.
Quem pode editar aquele cadastro vê um lápis em cada campo (edição rápida,
Enter salva, Esc cancela) e o botão **Editar ficha** para alterar tudo de uma
vez. Quem só consulta vê o aviso "Somente consulta". CNPJ, CPF, e-mail,
telefone, UF e números são validados, e documento repetido é recusado. Toda
alteração passa pela mesma trava de permissão, entra no histórico de
atividades e sincroniza com o banco.

## Como fica protegido

| Camada | O que faz |
| --- | --- |
| Senha | Hash scrypt com sal. A senha nunca é guardada nem aparece em log. |
| Sessão | Cookie `HttpOnly`, `Secure` e `SameSite=Lax`, válido por 12 horas. O banco guarda só o hash do token. |
| Força bruta | 5 erros por e-mail ou 30 por IP em 15 minutos bloqueiam novas tentativas. A mensagem de erro é a mesma para e-mail inexistente e senha errada. |
| CSRF | Toda requisição que altera dados precisa vir do próprio site (cabeçalho `Origin`). |
| `/api/sync` | Exige login. Só entrega e só grava as entidades permitidas ao perfil, e só apaga quando o perfil pode gravar e ver a entidade inteira. |
| Auditoria | O histórico de atividades só recebe linhas novas, nunca é alterado ou apagado pelo sync. O autor é carimbado pelo servidor com o usuário da sessão. |
| Navegador | Ao sair, ou quando outra pessoa entra, os dados de trabalho baixados são apagados do navegador. |
| Telas | Menu, busca, atalhos e seletor de páginas mostram só o que o perfil acessa. Um link direto para tela bloqueada mostra "Acesso restrito". Telas de consulta exibem "Somente leitura", sem botões de criar, editar ou excluir. |

Primeiro acesso: a gerência cria o usuário e recebe uma **senha provisória**,
que aparece uma única vez. No primeiro login, a pessoa é obrigada a criar a
própria senha, e o servidor recusa qualquer outra ação até isso acontecer.
Mudar perfil, empresa ou situação, ou gerar nova senha, encerra as sessões
abertas daquele usuário.

## Colocar no ar

1. Rode as migrações (cria as tabelas `app_users`, `app_sessions`,
   `app_login_attempts` e `app_access_policy`):

   ```
   node db/migrate.mjs
   ```

2. Crie o primeiro usuário de Gerência. A senha é pedida no terminal:

   ```
   node db/criar-gerente.mjs seu@email.com "Seu Nome"
   ```

3. Publique na Vercel normalmente. As funções novas (`/api/auth/*`, `/api/users` e
   `/api/access-policy`) acompanham o site.
4. Entre com o usuário criado e cadastre os demais em
   **Configurações › Usuários e acessos**.

Para rodar localmente com login de verdade, use `vercel dev`, que sobe o site e
a pasta `/api` juntos. O `npm run dev` sozinho não tem a API.

### Modo demonstração

`VITE_AUTH_MODE=demo` mostra três perfis de exemplo na tela de login (senha
`demo1234`) e não usa o banco. Serve para apresentar o sistema, **nunca para
produção**: qualquer pessoa entra com qualquer perfil. Os testes de interface
usam esse modo.

## Limites atuais

- **Os dados de exemplo vêm dentro do JavaScript do site.** As listas iniciais
  (contas, saldos, colaboradores…) usadas antes da primeira sincronização
  estão no código do site. Por isso, qualquer pessoa que abra o código consegue
  lê-las, mesmo sem acesso à tela. Antes de entrar dado real, troque essas
  listas por listas vazias. Os dados reais vêm do banco e passam pelo filtro do
  servidor.
- **Mapa de embarques e indicadores ainda são dados fixos de demonstração**
  (`src/data/gestao-data.ts`). O filtro do cliente acontece na tela. Quando as
  O.S. vierem do banco, o filtro por empresa precisa ser aplicado também no
  servidor, como já acontece com as outras entidades.
- **Recuperar senha por e-mail ainda não existe.** Por enquanto, a gerência
  gera uma senha provisória.
