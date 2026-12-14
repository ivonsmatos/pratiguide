# Foto e vídeo da família no NAS: fluxo de backup automático do celular

**Resposta direta:** Montar um fluxo automático de backup de fotos e vídeos do celular direto para o NAS doméstico elimina mensalidades crescentes do Google Fotos e do iCloud e garante que cada memória da família fique salva em qualidade original assim que alguém chega em casa e conecta no Wi-Fi. A arquitetura mais madura e simples de manter hoje combina o Immich rodando em Docker no NAS (para upload automático em segundo plano no Android e iOS, linha do tempo rápida e busca inteligente local), pastas separadas por membro da família com Storage Template organizado por ano/mês, snapshots ZFS/Btrfs somente leitura contra exclusões acidentais e uma cópia externa criptografada fechando a regra 3-2-1.

## Pontos-chave

1. **O fluxo precisa ser 100% invisível para a família:** se alguém precisar plugar cabo USB ou lembrar de abrir um app todo domingo, o backup falha em duas semanas; configure upload automático em segundo plano só no Wi-Fi e de preferência carregando.
2. **Android e iOS se comportam de formas diferentes em segundo plano:** no Android, basta desativar a otimização de bateria para o app (Immich ou PhotoSync); no iPhone (iOS), o sistema pausa apps em segundo plano com mais rigor, por isso ativar "Atualização em 2º Plano" e abrir o app de vez em quando (ou usar atalho de automação ao conectar no carregador em casa) mantém tudo em dia.
3. **Nunca confunda "sincronização" com "backup":** se você apagar uma foto da galeria do celular, o backup unidirecional no NAS deve **manter** a cópia segura no servidor (e não apagar automaticamente do NAS!), permitindo inclusive liberar espaço no celular com tranquilidade.
4. **Organize fisicamente em pastas `Ano/Mês` legíveis fora do app:** ative o *Storage Template* no Immich (ou use PhotoSync/Syncthing direto em SMB) para que, mesmo se o software deixar de existir daqui a 15 anos, todas as fotos continuem legíveis em pastas comuns como `2026/2026-05/` no NAS!
5. **NAS sozinho não é backup completo:** RAID protege contra um HD queimado, não contra incêndio, furto ou curto-circuito; feche o ciclo enviando uma cópia criptografada para fora de casa ou para um HD externo guardado offline.

## Por que o celular da família sempre enche (e como o NAS resolve de vez)

Um único smartphone moderno gravando vídeos em 4K a 60 fps consome 350 MB a 500 MB por minuto. Em uma família com três ou quatro celulares, 200 GB do plano básico de nuvem lotam em menos de dois anos, forçando o salto para planos de 2 TB pagos todos os meses para o resto da vida.

Quando você centraliza as fotos da família no seu próprio NAS em casa:

* **Zero compressão destrutiva:** cada foto RAW, HEIC, JPEG e vídeo 4K sobe exatamente igual ao arquivo original da câmera.
* **Velocidade de rede local:** voltar de uma viagem com 40 GB de vídeos 4K e descarregar tudo no Wi-Fi 5/6 de casa leva minutos, em vez de dias travando o upload da banda larga.
* **Privacidade real:** fotos de crianças, documentos e momentos íntimos não ficam sendo escaneados em servidores de terceiros.
* **Contas separadas com álbuns compartilhados:** cada adulto da casa tem sua própria galeria privada no NAS, podendo compartilhar álbuns de viagens ou dos filhos com a família inteira em um clique.

## Comparativo dos 3 melhores fluxos automáticos do celular para o NAS

Escolha a ferramenta conforme o perfil técnico da sua casa e o tipo de acesso que você quer:

| Ferramenta | Experiência para a família | Melhor ponto forte | Melhor cenário |
| :--- | :--- | :--- | :--- |
| **Immich (Docker no NAS)** | Idêntica ao Google Fotos (linha do tempo, mapa, busca local, álbuns compartilhados) | App Android/iOS excelente, backup automático nativo, busca por rosto/objeto 100% local | **Escolha nº 1** para 90% das famílias com NAS ou mini PC (veja [Immich como alternativa ao Google Fotos](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca)) |
| **PhotoSync (iOS/Android -> SMB/SFTP)** | Simples, roda calado jogando direto em pastas comuns do NAS | Não precisa rodar banco de dados nem container extra no NAS; super confiável no iOS com gatilho de geofence/Wi-Fi | Quem quer **zero manutenção de containers** e apenas arquivos puros em pastas SMB |
| **Nextcloud + App móvel (Auto Upload)** | Boa para quem já usa Nextcloud para arquivos e documentos | Centraliza documentos, PDFs e fotos no mesmo app | Quem já roda [Nextcloud em casa](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario) e não quer outro serviço |
| **Syncthing (Android -> NAS)** | Técnica, sem galeria bonita (foco em sincronizar pastas) | Leve, ponto a ponto, ótimo para sincronização de pasta de câmera Android | Uso complementar ou para usuários técnicos que preferem pastas puras no Android |

## Arquitetura recomendada passo a passo (Immich + Pastas Organizadas + Snapshots)

### Passo 1: Separe o armazenamento no NAS antes de subir a primeira foto

Crie um dataset dedicado (no TrueNAS/ZFS) ou pasta compartilhada dedicada chamada `fotos-familia`, separada de filmes/downloads temporários. Isso permite aplicar **snapshots diários + backup externo prioritário** somente no que é insubstituível (fotos e documentos), sem gastar espaço com arquivos descartáveis.

### Passo 2: Ative o Storage Template no Immich (seguro para os próximos 20 anos!)

Por padrão, o Immich guarda arquivos em pastas internas com IDs aleatórios (`upload/library/<uuid>/...`). Antes de importar milhares de fotos, vá em **Administration > Settings > Storage Template** e ative um padrão humano e limpo:

```text
{{y}}/{{y}}-{{MM}}/{{filename}}
```

Com isso, o NAS passa a armazenar fisicamente os arquivos em `2026/2026-05/IMG_4821.HEIC` dentro da pasta de cada usuário! Mesmo que você nunca mais abra o Immich no futuro, qualquer computador consegue navegar pelas pastas de ano e mês normalmente.

### Passo 3: Configure o app no celular de cada membro da família

1. Crie uma conta separada para cada adulto (nunca coloque todos os celulares na mesma conta se alguém quiser privacidade ou para evitar misturar capturas de tela e memes do WhatsApp de todo mundo!).
2. **Selecione APENAS as pastas que importam no Backup:**
   * **Marque:** `Camera` (`DCIM/Camera`), `Screenshots` (se desejar) e pastas específicas de fotos importantes.
   * **Desmarque (muito importante!):** `WhatsApp Images` / `WhatsApp Videos` / `Download` / `Telegram` (a menos que você queira encher 100 GB do NAS com figurinhas, vídeos de "bom dia" e boletos!). Se quiser guardar fotos específicas recebidas no WhatsApp, salve na galeria ou crie um álbum separado.
3. **Configure as opções de rede:**
   * **Ative:** Backup em segundo plano (`Background Backup`), **Somente Wi-Fi** (evita torrar o 4G/5G na rua!) e, opcionalmente, **Somente carregando** para economizar bateria.
   * **No Android:** vá em **Configurações > Apps > Immich > Bateria** e selecione **Sem restrições** (impede o Android de matar o processo de upload à noite).
   * **No iPhone (iOS):** ative **Atualização em 2º Plano** e configure a opção de manter a tela ativa durante o primeiro grande upload inicial (depois do primeiro upload, as fotos novas do dia sobem em segundos!).

### Passo 4: Acesso fora de casa sem abrir portas perigosas

O backup só precisa acontecer quando o celular chega no Wi-Fi de casa, **mas** a família quase sempre quer consultar fotos antigas na rua (por exemplo, mostrar uma foto da viagem no almoço na casa da avó).

Você tem duas opções seguras conforme explicamos em [acesso remoto seguro ao homelab](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor):
* **Opção mais simples e segura:** instalar **Tailscale** ou **WireGuard** no celular (no Immich você pode configurar **Automatic URL Switching**: usa o IP local rápido `http://192.168.10.20:2283` quando está no Wi-Fi de casa e muda automaticamente para o endereço da VPN fora de casa!).
* **Opção com domínio próprio:** proxy reverso HTTPS (Nginx/Caddy) com autenticação forte, 2FA/senhas únicas e sem jamais expor portas SMB/admin diretamente na internet.

### Passo 5: Feche a blindagem contra apagamento e desastre físico

1. **Snapshots ZFS / Btrfs somente leitura no NAS:** agende snapshots diários (retenção de 30 dias) no dataset `fotos-familia`. Se alguém apagar um álbum inteiro no Immich por acidente e esvaziar a lixeira, você recupera tudo em 1 minuto (veja [recuperando arquivos apagados do NAS](/pt/recuperando-arquivos-apagados-do-nas-lixeira-snapshot-e-versionamento)).
2. **Cópia externa (Regra 3-2-1):** configure uma rotina automática semanal ou mensal copiando o dataset `fotos-familia` (junto com o dump do banco PostgreSQL do Immich!) para um **HD externo offline guardado na gaveta** ou para uma nuvem barata criptografada com `restic` / `rclone` (ex.: Backblaze B2 ou Cloudflare R2 / outro NAS na casa de um familiar). Confira o desenho completo em [backup de fotos da família à prova de ransomware e celular quebrado](/pt/backup-de-fotos-da-familia-a-prova-de-ransomware-e-de-celular-quebrado) e [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

## Como importar seu histórico antigo do Google Fotos ou iCloud sem perder datas

Se você já tem 10 anos de fotos no Google Fotos:

1. Exporte tudo pelo **Google Takeout** em blocos de 10 GB ou 50 GB (arquivos `.zip`).
2. **Não suba os ZIPs descompactados direto pelo navegador**, pois o Google Takeout separa a data original da foto dentro de arquivos `.json` auxiliares!
3. Use a ferramenta open source **`immich-go`** no seu computador apontando direto para os arquivos `.zip` do Google Takeout: ela lê automaticamente os `.json` do Google, restaura a data e a localização GPS corretas de cada foto, elimina duplicadas e envia tudo limpo para o seu NAS!

## Checklist de verificação trimestral (5 minutos que salvam décadas)

* [ ] Abrir o app no celular de cada membro da família e conferir se a foto tirada ontem já aparece no NAS.
* [ ] Conferir no NAS se o espaço livre do pool está abaixo de 80% (ZFS perde desempenho acima de 80%) e se os discos estão saudáveis no SMART.
* [ ] Confirmar que o backup do banco de dados do Immich + cópia externa (HD offline ou nuvem criptografada) rodou sem erros.
* [ ] Abrir 3 fotos aleatórias diretamente na cópia externa para testar restauração real.

## Perguntas frequentes (FAQ)

### Se eu apagar uma foto do celular para liberar espaço, ela some do NAS também?

No **Immich**, **PhotoSync** e no **Auto Upload do Nextcloud**, **NÃO**: apagar a foto na galeria nativa do celular (Google Fotos local / Fotos do iPhone) mantém a foto intacta no NAS! Apenas evite apagar a foto de dentro do próprio app do Immich se você quiser mantê-la no servidor. (Já no Syncthing, se configurado em modo bidirecional padrão, apagar no celular apaga no NAS; por isso no Syncthing seria obrigatório usar modo *Send Only* com *Ignore Delete*, o que é menos amigável que o Immich.)

### O iPhone (iOS) realmente consegue fazer backup automático em segundo plano para o NAS?

Sim, mas o iOS é mais restritivo que o Android para economizar bateria. No Immich para iOS, o upload em segundo plano funciona bem quando o celular está no Wi-Fi e conectado ao carregador à noite; para garantir 100% de confiabilidade após viagens longas, basta abrir o app do Immich uma vez ao chegar em casa e deixar sincronizar enquanto carrega.

### O que acontece com fotos em formato HEIC / Live Photos do iPhone?

Tanto o Immich quanto o PhotoSync preservam o arquivo original `.HEIC` e o pequeno vídeo `.MOV` das **Live Photos** (Motion Photos no Android), exibindo o movimento normalmente na galeria web e móvel sem perder qualidade.

### Preciso de placa de vídeo (GPU) cara no NAS para rodar o Immich com busca inteligente?

Não. Um mini PC simples com processador Intel N100 ou Core i3/i5 usado (com gráfico integrado Intel QuickSync para transcodificação de vídeos) roda o Immich com busca inteligente (Machine Learning) tranquilamente para uma família de 4 pessoas. Na importação inicial de 50.000 fotos, a indexação pode levar algumas horas em segundo plano e depois passa a consumir quase zero CPU no dia a dia.

## Fontes

* [Immich Official Documentation: Mobile App Backup, Storage Template and Administration](https://immich.app/docs/features/mobile-app/) (Immich Project)
* [immich-go: Official CLI Tool for Importing Google Takeout Archives Preserving Metadata](https://github.com/simulot/immich-go) (immich-go Project)
* [PhotoSync Official Documentation: Automated SMB/SFTP/NAS Transfer on iOS and Android](https://www.photosync-app.com/support) (touchbyte / PhotoSync)
* [TrueNAS / OpenZFS Documentation: Datasets and Periodic Snapshots for Media Protection](https://www.truenas.com/docs/) (iXsystems / TrueNAS)
