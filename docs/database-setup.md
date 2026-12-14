# Banco de dados Neon + deploy Vercel — tutorial completo

Este guia leva o projeto do VS Code até a produção, com os dados
sincronizados em tempo real entre telas, abas e dispositivos.

**O que você vai precisar:** VS Code, Node 20+, Git, conta no GitHub,
conta na Vercel e a string de conexão do Neon (já disponível no `.env`).

---

## 1. Abrir o projeto no VS Code

```bash
git clone https://github.com/AgroSphereOS/ItsAgroService.git
cd ItsAgroService
code .
```

No terminal integrado do VS Code (`Ctrl + \``), instale as dependências:

```bash
npm install
```

## 2. Configurar o ambiente local

Copie o modelo e preencha com a sua conexão do Neon:

```bash
cp .env.example .env
```

Edite o `.env` e confirme estas linhas:

```bash
DATABASE_URL=postgresql://USUARIO:SENHA@ep-SEU-PROJETO-pooler.REGIAO.aws.neon.tech/neondb?sslmode=require&channel_binding=require
VITE_SYNC_ENABLED=true
VITE_SYNC_INTERVAL_MS=5000
```

> Nunca versione o `.env`. Ele já está no `.gitignore`. A `DATABASE_URL`
> é usada **somente pelo servidor** (pasta `/api`). Nada com dados
> sensíveis recebe prefixo `VITE_`, então a senha nunca vai para o navegador.

## 3. Criar as tabelas no Neon

```bash
node db/migrate.mjs
```

Saída esperada:

```text
Conectando ao Neon...
  OK: CREATE TABLE IF NOT EXISTS records
Tabelas no banco: records
Banco pronto.
```

### 3.1 Importar os dados

Os cadastros e os painéis (mapa de ordens, produção, desempenho) não ficam
mais no código do site: moram no banco e cada perfil recebe só o que pode
ver. Para carregar os dados iniciais de `db/dados/semente.json`:

```bash
npm run db:importar
```

- Pode rodar de novo sem medo: cadastros que já existem no banco não são
  sobrescritos.
- Para atualizar só os painéis depois de editar o JSON:
  `npm run db:importar -- --so-painel`.
- Depois crie o primeiro acesso: `npm run db:gerente -- seu@email.com "Seu Nome"`.

## 4. Rodar localmente

Apenas o site (a sincronização fica em modo local, sem `/api`):

```bash
npm run dev
```

Site + API com banco de verdade (recomendado para testar a nuvem):

```bash
npx vercel login
npx vercel link
npx vercel dev
```

Abra o endereço mostrado (geralmente `http://localhost:3000`) e confira o
selo **Nuvem** ao lado de “Dados atualizados” no Financeiro: ele indica que
a sincronização com o Neon está ativa.

Verificação rápida da API:

```bash
curl http://localhost:3000/api/health
```

Resposta esperada: `{"ok":true,...}`.

## 5. Subir o código para o GitHub

```bash
git add -A
git status            # confira que .env NÃO aparece na lista
git commit -m "Prepara banco Neon, sincronizacao em tempo real e deploy Vercel"
git branch -M main
git remote add origin https://github.com/AgroSphereOS/ItsAgroService.git
git push -u origin main
```

> Se o remoto já existir, use apenas `git push`.

## 6. Publicar na Vercel com o nome itsagroservice.vercel.app

1. Acesse [vercel.com](https://vercel.com) → **Add New… → Project**.
2. Em **Import Git Repository**, escolha `AgroSphereOS/ItsAgroService` → **Import**.
3. Em **Project Name**, digite exatamente `itsagroservice`.
   O endereço final será `https://itsagroservice.vercel.app`.
4. Em **Environment Variables**, adicione (marque Production, Preview e
   Development):
   - `DATABASE_URL` = sua string do Neon (a mesma do `.env`)
   - `VITE_SYNC_ENABLED` = `true` (opcional; o padrão já é `true`)
5. Clique em **Deploy** e aguarde o build (`npm run build` → pasta `dist`).
6. Abra `https://itsagroservice.vercel.app` e teste:
   - crie um registro em uma aba e recarregue outra: o dado aparece;
   - acesse `https://itsagroservice.vercel.app/api/health`: deve retornar ok.

Novos `git push` na branch `main` geram deploy automático.

## 7. Como funciona a sincronização

- A cada 5 segundos (configurável), o app baixa o que mudou no Neon e
  envia o que mudou no navegador.
- Conflitos usam **last-write-wins por entidade**: o carimbo mais novo vence.
- Exclusões usam **concorrência otimista**: se outra origem alterou a
  entidade no meio do caminho, nada é apagado e o cliente baixa primeiro.
- Sem API acessível, o app opera 100% local, sem erros — é o que acontece
  no `vite preview` e nos testes automatizados.
- 20 entidades sincronizadas: usuários, clientes, colaboradores, cargos,
  fornecedores, bancos, ativos, contas, cartões, rubricas, metas,
  produtores, transportadoras, tags, sementes, serviços, auditorias,
  locais de serviço e trilha de atividades.

## Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| Selo “Nuvem” não aparece | API fora do ar ou `DATABASE_URL` ausente | Confira `/api/health` e a variável na Vercel |
| `db_unreachable` no health | String de conexão errada ou IP restrito | Teste `node db/migrate.mjs` localmente |
| Deploy falha no build | Dependência nova não salva | Rode `npm install` local e commite o `package-lock.json` |
| `.env` foi parar no Git | `git add -A` antes do `.gitignore` | Remova com `git rm --cached .env` e troque a senha no Neon |
| Rotas retornam 404 na Vercel | Reescrita ausente | O `vercel.json` já inclui o fallback para `index.html` |
