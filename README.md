# VemdeStories: galerias de stories para eventos

Site para entregar os stories de cada evento numa galeria bonita e protegida por código, com um painel para a storymaker criar eventos e subir vídeos.

- **Site do cliente:** `/g/nome-do-evento`
- **Painel da storymaker:** `/painel`
- **Tecnologia:** Next.js + Tailwind, rodando na Cloudflare (Workers + banco D1 + armazenamento R2)

## Como rodar no computador

1. Abra um terminal nesta pasta (`vemdestories`)
2. Na primeira vez:
   - `npm install`: instala as dependências
   - copie `.dev.vars.example` para `.dev.vars` e preencha a senha e a chave (este passo já está feito neste computador)
   - `npm run setup`: cria o banco local e carrega os 2 eventos de exemplo
3. Ligue o site: `npm run dev`
4. Abra no navegador:
   - <http://localhost:3000>: site
   - <http://localhost:3000/painel>: painel (senha no arquivo `.dev.vars`)

Para desligar, aperte `Ctrl + C` no terminal.

> O banco e os vídeos locais ficam na pasta `.wrangler/`, que imita a Cloudflare. Apagar essa pasta zera tudo. Depois, rode `npm run setup` de novo.

## Galerias de exemplo (só no computador)

| Evento | Link | Código |
|---|---|---|
| Ana & Pedro | `/g/ana-e-pedro` | `ANAPEDRO` |
| Lara 15 anos | `/g/lara-15-anos` | `LARA15` |

## Como a storymaker usa o painel

1. Entra em `/painel` com a senha
2. **Novo evento**: preenche o nome, o tipo e a data. O link e o código são sugeridos automaticamente.
3. **Adicionar vídeos**: escolhe vários de uma vez (do celular ou do computador). A miniatura é criada sozinha.
4. Renomeia, reordena ou exclui os vídeos; escolhe a foto de capa
5. **Enviar para o cliente**: copia a mensagem pronta ou envia direto pelo WhatsApp

## Segurança

- Os vídeos ficam num armazenamento **privado**. O cliente só recebe links **assinados que expiram** em até 7 horas, e a galeria gera links novos a cada visita.
- O acesso do cliente e o login do painel usam **cookies assinados**, que não dá para falsificar.
- Trocar o código de um evento **desconecta** quem já tinha entrado.
- As galerias não aparecem no Google (`noindex`).

## Onde mexer

| Quero mudar… | Arquivo |
|---|---|
| Nome da marca, Instagram, WhatsApp | `config/site.ts` |
| Cores e fontes | `app/globals.css` (bloco `@theme`) |
| Página inicial | `app/page.tsx` |
| Galeria do cliente | `app/g/[slug]/page.tsx`, `components/Gallery.tsx`, `components/StoryViewer.tsx` |
| Painel | `app/painel/`, `components/painel/` |
| Banco de dados (consultas) | `lib/db.ts` e `migrations/` |
| Links assinados e entrega de arquivos | `lib/media.ts`, `app/m/[...key]/route.ts` |
| Envio de vídeos (em pedaços de 10 MB) | `app/api/painel/videos/route.ts`, `components/painel/VideoUploader.tsx` |

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Liga o site no computador |
| `npm run setup` | Cria o banco local e carrega os exemplos |
| `npm run preview` | Testa a versão final no simulador da Cloudflare (porta 8787) |
| `npm run deploy` | Publica na Cloudflare (veja **PUBLICAR.md**) |

## Publicar na internet

Siga o passo a passo em **[PUBLICAR.md](PUBLICAR.md)**.
