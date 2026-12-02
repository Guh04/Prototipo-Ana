# Como publicar o VemdeStories na Cloudflare

Passo a passo para colocar o site no ar, no plano gratuito. Rode os comandos num terminal aberto na pasta `vemdestories`.

## 1. Criar a conta (uma vez)

1. Crie uma conta grátis em <https://dash.cloudflare.com/sign-up>
2. No painel da Cloudflare, abra **R2 Object Storage** e ative o serviço. A Cloudflare pede um cartão para ativar o R2, mas os primeiros 10 GB por mês são grátis.

## 2. Conectar o computador à conta

```bash
npx wrangler login
```

O navegador abre pedindo autorização. Clique em **Allow**.

## 3. Criar o banco de dados e o armazenamento

```bash
npx wrangler d1 create vemdestories
npx wrangler r2 bucket create vemdestories-midia
```

O primeiro comando mostra um `database_id` (algo como `a1b2c3d4-...`). Copie esse valor para o arquivo `wrangler.jsonc`, no lugar de `00000000-0000-0000-0000-000000000000`.

Depois, crie as tabelas no banco da nuvem:

```bash
npm run db:migrate:remote
```

## 4. Guardar a senha e a chave secreta

Gere uma chave aleatória:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Grave os dois segredos na Cloudflare. Cada comando pede o valor: cole e aperte Enter.

```bash
npx wrangler secret put SESSION_SECRET
npx wrangler secret put ADMIN_PASSWORD
```

Use uma senha **forte e diferente** da senha local para o `ADMIN_PASSWORD`.

## 5. Publicar

```bash
npm run deploy
```

No fim, aparece o endereço do site, algo como `https://vemdestories.SEU-USUARIO.workers.dev`.

- Painel: `https://.../painel`
- O site publicado começa **vazio**. Os eventos de exemplo só existem no computador. Crie os eventos reais pelo painel. Para mostrar galerias de exemplo na página inicial, marque a opção "galeria de exemplo" no evento.

Para publicar alterações depois, basta rodar `npm run deploy` de novo. Se a versão nova trouxer arquivos novos na pasta `migrations/`, rode antes `npm run db:migrate:remote`.

A tarefa diária de limpeza (galerias vencidas) é ativada sozinha pelo deploy. Para conferir, abra **Workers & Pages → vemdestories → Settings → Triggers**: deve aparecer `0 6 * * *`.

## 6. Domínio próprio (opcional)

1. Compre o domínio (ex.: `vemdestories.com.br`) no <https://registro.br>, por cerca de R$ 40/ano
2. Na Cloudflare, clique em **Add a domain**, digite o domínio e escolha o plano **Free**
3. A Cloudflare mostra 2 endereços de "nameservers". No registro.br, abra o domínio, vá em **DNS → Alterar servidores DNS** e cole esses 2 endereços. A troca pode levar algumas horas.
4. Na Cloudflare, abra **Workers & Pages → vemdestories → Settings → Domains & Routes → Add → Custom domain** e digite o domínio

## Limites do plano gratuito (para ficar de olho)

| Item | Limite grátis | Na prática |
|---|---|---|
| Acessos ao site | 100 mil requisições por dia | Uma galeria com 50 vídeos gera cerca de 100 a 200 requisições por visita. Dá para centenas de clientes por dia. |
| Armazenamento R2 | 10 GB por mês | Cerca de 10 eventos com 50 vídeos. Acima disso, ~US$ 0,015 por GB. |
| Download dos vídeos | Grátis e ilimitado no R2 | Não tem custo por cliente baixar |
| Tamanho do site | 3 MB | O site tem ~1,3 MB |
| Limpeza diária automática | 5 tarefas agendadas grátis | O site usa 1: todo dia às 3h, apaga os vídeos das galerias vencidas |
| Processamento por acesso | 10 ms de CPU | É o ponto mais apertado. Se aparecer o **erro 1102**, ative o plano Workers Paid (US$ 5/mês) em **Workers & Pages → Plans**. Não precisa mudar nada no código. |

## Se algo der errado

- **Erro 1102 ou "Worker exceeded resource limits"**: ative o plano pago de US$ 5/mês (veja acima)
- **"Sessão expirada" ao subir vídeo**: entre de novo no painel
- **Ver os erros do site ao vivo**: rode `npx wrangler tail` e acesse o site em outra janela
