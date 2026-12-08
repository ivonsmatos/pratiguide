# Home Assistant Server em mini PC: instalação local do zero

**Resposta direta:** Instalar o **Home Assistant OS (HAOS)** em um mini PC x86-64 (como Intel N100, N95 ou Dell/Lenovo corporativo usado de 6ª a 8ª geração) entrega uma central de automação 100% local muito mais rápida, confiável e durável do que rodar em Raspberry Pi com cartão microSD. Você tem dois caminhos excelentes: instalar o **HAOS direto no SSD** do mini PC (mais simples, zero manutenção extra) ou subir o **HAOS dentro de uma Máquina Virtual no Proxmox VE** (ideal para aproveitar o mesmo mini PC com Pi-hole, Immich, Tailscale e backups automáticos com snapshots).

## O essencial em quatro pontos

1. **SSD de verdade elimina a falha nº 1 do Home Assistant:** cartões microSD desgastam rápido com as gravações constantes do banco de histórico (`recorder`); um mini PC com SSD SATA ou NVMe aguenta anos rodando 24 horas sem corromper o sistema.
2. **Um mini PC usado custa menos que um kit Raspberry Pi completo:** enquanto um Raspberry Pi 4/5 com fonte oficial, case, cooler e adaptador SSD frequentemente ultrapassa R$ 700 a R$ 1.000 no Brasil, um mini PC usado (Dell OptiPlex Micro, Lenovo ThinkCentre Tiny ou Beelink/GMKtec N100) sai na mesma faixa com processador mais rápido, 8 GB de RAM e SSD embutido.
3. **Escolha entre HAOS dedicado ou VM no Proxmox VE:** se o mini PC será exclusivo da casa inteligente, grave a imagem x86-64 direto no SSD via Ubuntu Live USB; se quiser rodar outros serviços do homelab na mesma máquina, instale Proxmox VE e rode o HAOS como VM dedicada.
4. **Cabo Ethernet, BIOS para religar sozinho e extensão USB no Zigbee fecham a instalação:** esses três detalhes físicos evitam 90% dos travamentos, quedas de sensores e dores de cabeça depois de uma falta de energia.

## Por que um mini PC supera o Raspberry Pi como servidor de Home Assistant

Quem começa a explorar a automação local em [Home Assistant para iniciantes: instalação e primeiros dispositivos](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos) e avalia hardware em [Mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) descobre rapidamente que o mini PC x86-64 resolve quase todas as limitações clássicas de placas menores:

- **Consumo elétrico baixíssimo:** um Intel N100 ou Core i3/i5 série T (35 W TDP) em repouso rodando Home Assistant consome apenas **6 W a 12 W** na tomada (menos de R$ 6 a R$ 10 por mês de energia elétrica no Brasil, como calculamos em [Quanto custa manter um homelab ligado 24 horas](/pt/quanto-custa-manter-um-homelab-ligado-24-horas-medindo-o-consumo-real)).
- **Compilação rápida do ESPHome e câmeras locais:** compilar firmwares ESPHome ou analisar vídeo de 2 câmeras locais no Frigate que trava um Raspberry Pi roda com sobra de CPU e RAM em um mini PC.
- **Portas USB e Ethernet Gigabit nativas e estáveis:** sem depender de adaptadores frágeis ou fontes USB-C subdimensionadas que reiniciam o sistema sob carga.

## Comparativo: HAOS direto no SSD (Bare Metal) vs. VM no Proxmox VE vs. Docker

| Critério | HAOS direto no SSD (Bare Metal) | HAOS em VM no Proxmox VE | Home Assistant Container (Docker) |
| :--- | :--- | :--- | :--- |
| **Facilidade para iniciantes** | **Máxima** (instala em 15 minutos, interface pronta) | Alta (usa 1 script oficial/comunidade após instalar Proxmox) | Média (exige subir Zigbee2MQTT, Mosquitto e backups manualmente) |
| **Loja oficial de Add-ons (Supervisor)** | **Sim** (Zigbee2MQTT, ESPHome, Tailscale, Samba em 1 clique) | **Sim** (mesma experiência completa do HAOS) | **Não** (cada serviço vira um container separado) |
| **Aproveita o mini PC para outros apps?** | Apenas via Add-ons do próprio Home Assistant | **Sim** (VM HAOS + VM Docker para Immich, Pi-hole, Jellyfin) | Sim (roda lado a lado com qualquer stack Docker) |
| **Backup e rollback de atualizações** | Backup nativo do HAOS (fácil de mandar para NAS/nuvem) | Backup nativo do HAOS **+ snapshot completo da VM em segundos** | Backup manual de volumes e `docker-compose.yml` |
| **Para quem recomendamos** | Quem quer simplicidade máxima em um mini PC dedicado só à casa | **Padrão ouro do homelab** (como explicamos em [Containers ou máquinas virtuais](/pt/containers-ou-maquinas-virtuais-como-decidir-em-cada-projeto)) | Usuários avançados que já gerenciam toda a infraestrutura em Docker |

## Hardware mínimo recomendado (sem gastar à toa)

- **Processador:** qualquer Intel Celeron N5105, N95, N100 ou Core i3/i5/i7 de 6ª geração em diante (64 bits com suporte a virtualização VT-x / AMD-V).
- **Memória RAM:** **4 GB** bastam para HAOS puro; **8 GB a 16 GB** se for usar Proxmox VE + outros serviços ou Frigate.
- **Armazenamento:** SSD SATA ou NVMe de **64 GB a 256 GB** (evite HD mecânico lento e evite cartão SD).
- **Rede:** cabo **Ethernet RJ45** direto no roteador principal (nunca deixe o servidor da casa inteligente dependendo de Wi-Fi!).
- **Dongle Zigbee (opcional mas recomendado):** um coordenador USB Zigbee 3.0 conectado com **cabo extensor USB 2.0 de 1 a 2 metros** longe das portas USB 3.0 do mini PC (que geram interferência em 2,4 GHz, conforme detalhamos em [Coordenador Zigbee: como escolher e posicionar](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar)).

## Passo a passo: instalando o Home Assistant OS direto no SSD do mini PC

### Passo 1: Ajuste três configurações essenciais na BIOS/UEFI

Ligue o mini PC com monitor e teclado, entre na BIOS (`F2`, `F10`, `Del` ou `F12`, dependendo do fabricante) e ajuste:

1. **Modo de boot em UEFI** (desative Legacy/CSM).
2. **Desative o Secure Boot** (obrigatório para o kernel do HAOS dar boot corretamente).
3. **Restore on AC Power Loss: Power On** (ou "After Power Loss: Always On"). Isso garante que, se faltar luz na rua, o servidor do Home Assistant ligue sozinho assim que a energia retornar.

### Passo 2: Prepare um pendrive com Ubuntu Live

No seu computador principal, baixe a ISO oficial do **Ubuntu Desktop** e grave em um pendrive de pelo menos 8 GB usando o **Balena Etcher** ou **Rufus**. Espete o pendrive no mini PC, dê boot por ele e escolha **Try Ubuntu** (testar sem instalar).

### Passo 3: Grave a imagem oficial `haos_generic-x86-64` direto no SSD interno

Dentro do ambiente Ubuntu Live (com o cabo de rede conectado à internet):

1. Abra o navegador e baixe a versão mais recente de **Generic x86-64** (arquivo `.img.xz`) diretamente da página oficial de instalação do Home Assistant (`home-assistant.io/installation/generic-x86-64`).
2. Abra o aplicativo **Discos (Disks)** já incluído no Ubuntu.
3. Na coluna da esquerda, clique cuidadosamente no **SSD interno do mini PC** (confira o tamanho para não selecionar o pendrive por engano!).
4. Clique no menu superior direito (três pontinhos) > **Restaurar imagem de disco (Restore Disk Image)**, selecione o arquivo `haos_generic-x86-64-*.img.xz` baixado e confirme a gravação. Em 2 a 3 minutos a imagem oficial é escrita por completo no SSD.

### Passo 4: Reinicie sem o pendrive e faça o onboarding

Desligue o Ubuntu, remova o pendrive e ligue o mini PC novamente. Na tela do monitor aparecerá o banner do **Home Assistant CLI** exibindo o endereço IP local (por exemplo, `http://192.168.1.50:8123`). A partir desse momento você já pode desconectar monitor e teclado e guardar o mini PC perto do roteador (de preferência ligado a um pequeno [nobreak UPS](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca)).

Abra `http://homeassistant.local:8123` (ou o IP exibido) no navegador do seu computador ou celular na mesma rede, crie seu usuário administrador com senha forte do [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) e conclua a configuração inicial de fuso horário e localização da casa.

### Passo 5: Fixe o IP local, ative backups automáticos e configure acesso remoto seguro

Antes de parear 30 sensores, faça três ajustes que garantem paz por anos:

- **IP fixo (DHCP Reservation):** no painel do seu roteador, associe o endereço MAC da placa Ethernet do mini PC a um IP fixo (ex.: `192.168.1.50`) para que o endereço da central nunca mude após uma reinicialização.
- **Backup automático semanal fora do mini PC:** em **Configurações > Sistema > Backups**, ative a rotina automática criptografada enviando uma cópia para seu NAS local (SMB/NFS) ou nuvem criptografada, seguindo a regra de [Backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).
- **Acesso fora de casa sem abrir portas:** instale o Add-on oficial do **Tailscale** ou siga [Acesso remoto seguro ao homelab: VPN, Tailscale e o que evitar expor](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor) para controlar a casa do celular no 4G/5G com segurança.

## Alternativa em 5 minutos para quem usa Proxmox VE

Se o seu mini PC já roda [Proxmox VE passo a passo](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa), reserve apenas **2 vCPUs, 2 GB a 4 GB de RAM e 32 GB de disco virtual** para uma VM dedicada ao HAOS (com UEFI/OVMF habilitado e Secure Boot desativado). Em seguida, faça o **USB Passthrough** da porta do coordenador Zigbee/Thread diretamente para essa VM. Assim você mantém a casa inteligente isolada e ainda sobra hardware livre para rodar Pi-hole, Vaultwarden e Immich na mesma caixinha.

## Perguntas frequentes

### Qual é a diferença prática entre rodar Home Assistant em mini PC N100 e em um Dell/Lenovo usado (i3/i5 6ª ou 7ª geração)?

Os dois funcionam com folga absoluta para centenas de dispositivos Zigbee e automações. O **Intel N100 novo** consome um pouco menos energia (6 W a 9 W em repouso) e tem decodificação de vídeo moderna (Quick Sync AV1/HEVC excelente para câmeras); já um **Dell OptiPlex Micro / Lenovo ThinkCentre Tiny usado** costuma ter construção corporativa silenciosa, peças fáceis de achar e ótimo preço no mercado de seminovos do Brasil.

### O Home Assistant OS exige monitor e teclado ligados depois de instalado?

Não! O mini PC opera totalmente **headless** (sem monitor, teclado nem mouse), apenas com o cabo de força, o cabo Ethernet e o cabo extensor do coordenador Zigbee. Toda a administração, atualizações e logs acontecem pelo navegador ou pelo aplicativo oficial.

### Preciso desativar o Wi-Fi interno do mini PC?

Sim, é altamente recomendável não configurar Wi-Fi no servidor e usar exclusivamente o cabo Ethernet. Uma conexão cabeada evita micro-quedas de rede que fazem sensores Wi-Fi, ESPHome e integrações locais aparecerem como "Indisponível" no painel.

### Posso usar um notebook velho com tela quebrada no lugar do mini PC?

Pode sim! Um notebook antigo tem inclusive uma vantagem embutida: a bateria funciona como um pequeno nobreak integrado (desde que a bateria não esteja inchada!). Lembre-se apenas de configurar no sistema operacional ou BIOS para não suspender quando a tampa estiver fechada e remover baterias estufadas por segurança.

### Se o SSD do mini PC queimar daqui a 4 anos, perco todas as minhas automações e dispositivos Zigbee?

Não, desde que você tenha ativado o backup automático externo! Basta trocar o SSD, gravar novamente a imagem do HAOS, subir o arquivo de backup na tela inicial de boas-vindas e espetar o mesmo dongle Zigbee: todas as automações, painéis, históricos e pareamentos voltam funcionando em poucos minutos.

## Fontes consultadas

- [Home Assistant Official Documentation: Generic x86-64 Installation Guide](https://www.home-assistant.io/installation/generic-x86-64)
- [Home Assistant Official Documentation: Common Tasks and Automatic Backups](https://www.home-assistant.io/common-tasks/os/)
- [Proxmox VE Official Documentation: USB Passthrough and Virtual Machines](https://pve.proxmox.com/pve-docs/)

## Próximo passo

Com o Home Assistant Server rodando redondo no seu mini PC, configure sua primeira automação realmente útil seguindo [Rotina de bom dia e boa noite 100% local, sem assistente de voz na nuvem](/pt/rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem) e escolha sensores compatíveis no [Comparador de Dispositivos Zigbee](/pt/ferramentas/comparador-zigbee).
