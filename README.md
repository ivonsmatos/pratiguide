# Pratiguide

Portal multilíngue com Payload 3 e Next.js, preparado para Lightsail/Ubuntu de 1 GB via Docker Compose.

## Padrão escolhido

Foi adotado **AWS Lightsail Ubuntu de 1 GB** porque o Payload precisa de um processo Node persistente e o LibreTranslate precisa de um contêiner próprio. Vercel e Cloudflare Pages não atendem essa topologia sem separar banco e tradução em serviços adicionais.

O servidor usa:

- Next.js + Payload 3 no contêiner `app`;
- PostgreSQL 16;
- LibreTranslate com português, inglês e espanhol;
- Caddy para HTTPS automático;
- volumes persistentes para banco, tradução e mídia;
- 2 GB de swap para acomodar os picos em uma instância de 1 GB.

## Requisitos locais

- Node.js 22;
- Docker com Compose;
- domínio com os registros DNS apontando para o IP público;
- portas 22, 80 e 443 liberadas.

## Desenvolvimento

1. Copie `.env.example` para `.env` e use URLs locais.
2. Instale as dependências: `npm install`.
3. Execute `docker compose up db -d`.
4. Defina `DATABASE_URI=postgresql://pratiguide:...@localhost:5432/pratiguide`.
5. Execute `npm run dev`.
6. Acesse `http://localhost:3000/admin`.

## Deploy no Lightsail/Ubuntu

1. Instale Docker Engine e o plugin Compose.
2. Clone o projeto em `/opt/pratiguide`.
3. Crie o `.env` a partir de `.env.example`.
4. Gere segredos aleatórios e substitua `change-me` e `PAYLOAD_SECRET`.
5. Defina `SITE_DOMAIN=pratiguide.com` e confirme que DNS A/AAAA aponta ao servidor.
6. Configure swap: `sudo sh scripts/lightsail-swap.sh`.
7. Suba a stack: `docker compose up -d --build`.
8. Verifique: `curl -fsS https://pratiguide.com/api/health`.
9. Crie o primeiro administrador em `https://pratiguide.com/admin`.

Para atualizações:

```sh
git pull
docker compose up -d --build
docker compose exec -T app node node_modules/payload/dist/bin/index.js migrate
```

O schema inicial está versionado em `migrations/` e é aplicado automaticamente pelo
Payload durante o boot de produção. Alterações futuras devem passar por
`npm run migrate:create`; o schema push permanece desativado em produção.

## Tradução

Publicar um artigo em PT enfileira um job para EN e ES. `TRANSLATION_AUTO_PUBLISH=true` publica as traduções assim que o LibreTranslate devolve um resultado completo. Código, URLs e termos protegidos não são traduzidos. Uma falha mantém o idioma fora do sitemap e registra `error` no status de tradução.

## Backup e restauração

Execute `sh scripts/backup.sh` diariamente por cron. Guarde os arquivos de `backups/` também fora do servidor.

Restauração:

```sh
sh scripts/restore.sh backups/pratiguide-AAAA.dump backups/media-AAAA.tar.gz
```

Teste a restauração antes do lançamento.

## Limitações da instância de 1 GB

Os limites de memória evitam que um serviço capture toda a máquina, mas a tradução de modelos tem picos. O swap é obrigatório. Para publicar longos lotes de artigos, uma instância de 2 GB é recomendada. O PostgreSQL, mídia e senhas permanecem nos volumes Docker; não apague esses volumes durante atualizações.
