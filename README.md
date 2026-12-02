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

> O banco e os arquivos de teste ficam **fora do projeto**, na pasta vizinha `../vemdestories-dados-locais`, que imita a Cloudflare. Se ficassem dentro do projeto, o Next recarregaria a página sem parar. Na primeira vez que você rodar `npm run dev`, os dados antigos de `.wrangler/` são movidos para lá sozinhos. Para zerar tudo, apague essa pasta e rode `npm run setup` de novo.

## Galerias de exemplo (só no computador)

| Evento | Link | Código |
|---|---|---|
| Ana & Pedro | `/g/ana-e-pedro` | `ANAPEDRO` |
| Lara 15 anos | `/g/lara-15-anos` | `LARA15` |

## Como a storymaker usa o painel

1. Entra em `/painel` com a senha
2. **Novo evento**: preenche o nome, o tipo e a data. O link e o código são sugeridos automaticamente.
3. **Adicionar fotos e vídeos**: escolhe vários de uma vez, do celular ou do computador. Fotos em JPG, PNG ou WebP; no iPhone, a foto já é convertida para JPG sozinha. As miniaturas são criadas automaticamente.
4. Renomeia, reordena ou exclui os itens e escolhe a foto de capa
5. **Usar como capa**: escolhe um vídeo para rodar ao fundo da capa da galeria (sem som, em loop, escurecido)
6. **Enviar para o cliente**: copia a mensagem pronta ou envia direto pelo WhatsApp

### O que o cliente vê

- Capa com o vídeo escolhido rodando ao fundo (ou a foto de capa)
- **Mosaico** com fotos e vídeos, cada um no seu formato, na ordem do evento: 2 colunas no celular, até 5 no computador
- Filtro **Tudo · Vídeos · Fotos** (quando há os dois)
- Modo stories para vídeos e fotos (cada foto fica 5 s na tela), com botão de baixar em cada item e "Baixar todos"

### Testar no celular (mesma rede Wi-Fi)

1. Ligue com `npm run dev:celular` (no lugar de `npm run dev`)
2. Descubra o IP do computador com `ipconfig`, na linha "Endereço IPv4" do Wi-Fi
3. No celular, conectado ao mesmo Wi-Fi, abra `http://SEU-IP:3000`

Se não abrir, a rede pode bloquear conexões entre aparelhos (comum em redes de empresa). Nesse caso, ligue o roteador do celular e conecte o computador nele.

## Validade das galerias e espaço

- Cada evento tem **"Galeria disponível até"**. O padrão é 30 dias depois do evento (mude em `config/site.ts`, `galleryDays`). Também dá para marcar **"Sem validade"**.
- Na última semana, o cliente vê um aviso para baixar os vídeos. Depois do prazo, a galeria mostra **"Esta galeria expirou"**, com botão para o WhatsApp.
- Depois do prazo, os **vídeos e miniaturas são apagados automaticamente** para liberar espaço. O evento, a capa e os dados continuam no painel. Para reativar, estenda a validade e suba os vídeos de novo.
- A limpeza roda **todo dia às 3h** (Cron Trigger da Cloudflare, em `custom-worker.ts`) e também sempre que o painel é aberto.
- O topo do painel mostra o **espaço usado** em relação aos 10 GB gratuitos e avisa a partir de 80%.
- Com a validade de 30 dias e ~8 eventos por mês, o site guarda só cerca de 1 mês de eventos (~8 GB), **dentro do gratuito**.

### Lembrete e backup

- **Expiram nos próximos 7 dias**: no início do painel, a lista das galerias perto do fim. Cada uma tem:
  - **Lembrar cliente**: abre o WhatsApp com a mensagem pronta (prazo + link); é só escolher o contato;
  - aviso **"sem backup"** e atalho para fazer o backup.
- **Backup** (na página do evento): salva todos os arquivos originais, com nomes organizados.
  - No **Chrome ou Edge do computador**: escolha uma pasta (de preferência a do Google Drive no computador) e os arquivos são gravados direto nela.
  - Em outros navegadores: baixa em .zip, por partes.
  - Ao terminar, o painel registra "Último backup: data e hora".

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
| Galeria do cliente | `app/g/[slug]/page.tsx`, `components/Gallery.tsx`, `components/MediaMosaic.tsx`, `components/StoryViewer.tsx`, `components/CoverVideo.tsx` |
| Painel | `app/painel/`, `components/painel/` |
| Banco de dados (consultas) | `lib/db.ts` e `migrations/` |
| Validade padrão, aviso final, limite grátis | `config/site.ts` |
| Limpeza das galerias vencidas | `lib/retention.ts`, `app/api/cron/limpeza/route.ts`, `custom-worker.ts` |
| Links assinados e entrega de arquivos | `lib/media.ts`, `app/m/[...key]/route.ts` |
| Envio de vídeos (em pedaços de 10 MB) | `app/api/painel/videos/route.ts`, `components/painel/VideoUploader.tsx` |

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Liga o site no computador |
| `npm run dev:celular` | Liga o site acessível pelo celular na mesma rede Wi-Fi |
| `npm run db:migrate` | Atualiza a estrutura do banco local (depois de baixar uma versão nova) |
| `npm run setup` | Cria o banco local e carrega os exemplos |
| `npm run preview` | Testa a versão final no simulador da Cloudflare (porta 8787) |
| `npm run deploy` | Publica na Cloudflare (veja **PUBLICAR.md**) |

## Publicar na internet

Siga o passo a passo em **[PUBLICAR.md](PUBLICAR.md)**.
