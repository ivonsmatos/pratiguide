# Homelab para estudar TI: laboratório de redes e Linux sem pagar nuvem

**Resposta direta:** Montar um homelab de estudos em um único mini PC usado ou desktop corporativo com 16 GB ou 32 GB de RAM rodando Proxmox VE permite praticar Linux, Docker, redes, VLANs, firewall OPNsense, automação com Ansible, bancos de dados e até Kubernetes em casa sem gastar um centavo em faturas surpresa de AWS, Azure ou Google Cloud. O segredo para o laboratório realmente acelerar sua carreira (em vez de virar apenas um PC parado com 20 serviços quebrados) é separar um ambiente de estudo "descartável" (com snapshots e templates prontos para quebrar e recriar em 30 segundos) da rede de produção da sua família, seguindo uma trilha prática por projetos reais.

## Pontos-chave

1. **RAM vale muito mais do que processador caro em laboratório de TI:** para rodar 6 a 12 máquinas virtuais Linux, containers Docker e um roteador virtual ao mesmo tempo, 32 GB de RAM em um Intel Core i5 usado de 8ª geração entrega muito mais do que um processador top de linha com apenas 8 GB.
2. **Proxmox VE + Templates + Snapshots são o superpoder do estudante:** você cria uma VM limpa de Ubuntu/Debian com `cloud-init`, salva como template e clona um novo servidor de teste em 10 segundos; se errar uma regra de `iptables` ou corromper o banco, volta o snapshot em um clique.
3. **Nunca use a rede principal da casa como cobaia de roteamento:** crie uma bridge isolada dentro do próprio Proxmox (`vmbr1` sem placa física!) para simular empresas inteiras com roteador, firewall, servidores e clientes sem derrubar o Wi-Fi da família durante uma aula ou reunião.
4. **Custo previsível versus susto na nuvem:** um mini PC de 15 W consome cerca de R$ 8 a R$ 15 por mês na conta de luz no Brasil e fica ligado 24h; na nuvem pública, esquecer 3 VMs e um Load Balancer ligados por um mês pode gerar uma fatura de R$ 300 a R$ 1.200 em dólar.
5. **Documente tudo em Git e Markdown como se fosse uma empresa real:** o homelab só vira diferencial em entrevistas quando você consegue explicar o desenho da rede, mostrar seu repositório com `docker-compose.yml` / playbooks Ansible e provar que sabe restaurar um backup do zero.

## Por que estudar TI em homelab ensina o que curso em vídeo não ensina

Assistir a 40 horas de vídeo sobre Linux, DNS, proxy reverso ou redes cria uma ilusão perigosa de domínio. No mundo real de infraestrutura, DevOps, suporte avançado e cibersegurança, o aprendizado de verdade começa quando algo **quebra** e você precisa ler logs no `journalctl`, testar portas com `ss -tlnp`, inspecionar pacotes no `tcpdump` e descobrir por que o DNS não resolve ou por que o certificado TLS falhou.

Fazer isso na nuvem pública (AWS, GCP, Azure) tem seu valor na etapa final de certificações de nuvem, mas para construir a base sólida de **Linux + Redes + Containers + Automação**, o homelab caseiro vence em quatro frentes:

| Critério | Laboratório na Nuvem (AWS/Azure/GCP) | Homelab Local com Proxmox VE |
| :--- | :--- | :--- |
| **Custo recorrente** | Variável em dólar (risco real de esquecer recurso ligado) | Custo único de hardware + ~R$ 10/mês de energia elétrica |
| **Controle da camada de rede (L2/L3)** | Abstraído pela VPC do provedor | Controle real de bridges, VLANs 802.1Q, DHCP, DNS e firewall |
| **Velocidade para criar/quebrar VMs** | Depende de quota e billing | Ilimitado dentro da sua RAM/SSD, com snapshots instantâneos |
| **Acesso a console de boot/kernel** | Limitado ou pago | Console completo (VNC/Serial) vendo GRUB, kernel e erros de boot |
| **Funcionamento offline** | Exige internet constante | Roda 100% na rede local, mesmo sem internet |

## Hardware inteligente para começar sem gastar demais

Você não precisa comprar um servidor rack barulhento da Dell ou HP usado de data center (que faz barulho de turbina de avião e puxa 150 W a 250 W na tomada!). Veja as três opções mais inteligentes no mercado brasileiro (confira mais detalhes no comparativo [mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa)):

1. **Nível Enxuto (R$ 0 a R$ 900):** um notebook velho com tela quebrada ou desktop corporativo usado (Lenovo ThinkCentre Tiny, Dell OptiPlex Micro, HP ProDesk Mini) com CPU de 4 núcleos (Intel i5 6ª a 8ª geração), **16 GB de RAM** e SSD de 256 GB a 512 GB. Já roda Proxmox com 4 a 6 VMs Linux + 15 containers Docker confortavelmente.
2. **Nível Ideal para Infra/DevOps/Segurança (R$ 1.200 a R$ 2.200):** mini PC corporativo usado ou Intel N100/Ryzen com **32 GB de RAM** (dois pentes de 16 GB) e **SSD NVMe de 1 TB**. Permite subir um mini cluster Kubernetes (k3s), laboratório completo de Active Directory/Samba, firewall OPNsense virtual, SIEM/monitoramento e containers sem faltar memória.
3. **O que evitar no início:** não compre Raspberry Pi novo apenas para estudar infraestrutura x86-64/virtualização, pois ele usa arquitetura ARM, tem pouca RAM e não roda Proxmox oficialmente nem imagens x86 comuns de laboratório de redes/firewall (entenda os limites no guia [Raspberry Pi como servidor: o que aguenta e o que não aguenta](/pt/raspberry-pi-como-servidor-o-que-ele-aguenta-e-o-que-ele-nao-aguenta)).

## A arquitetura de "Laboratório Dentro da Caixa" no Proxmox VE

O maior medo de quem começa a estudar redes em casa é derrubar a internet da família ao testar servidor DHCP, DNS ou firewall. A solução profissional no **Proxmox VE** (instalado direto no SSD do mini PC) usa uma rede virtual totalmente isolada:

* **`vmbr0` (Bridge ligada na placa física Ethernet):** conecta o Proxmox e eventuais serviços estáveis da casa (ou apenas a porta WAN do seu roteador de laboratório) à sua rede doméstica.
* **`vmbr1` (Bridge interna SEM placa física conectada!):** funciona como um switch virtual corporativo gerenciável (com suporte a **VLAN Aware** marcado!). Tudo o que você pluga na `vmbr1` fica 100% isolado da rede da sua família.

Dentro dessa `vmbr1`, você sobe:
1. **1 VM pequena de Firewall/Roteador (`OPNsense` ou `VyOS`):** 1 vCPU, 1 GB RAM, WAN ligada na `vmbr0` e LAN ligada na `vmbr1`. Ela entrega DHCP, DNS e várias VLANs (`VLAN 10 Servidores`, `VLAN 20 DMZ`, `VLAN 30 Clientes`) para o seu laboratório sem encostar na rede real da casa! (Se quiser aplicar depois na casa inteira, veja [firewall em casa com OPNsense](/pt/firewall-em-casa-com-opnsense-primeiro-passo-alem-do-roteador-da) e [VLANs em casa sem complicar](/pt/vlans-em-casa-sem-complicar-separar-iot-visitas-e-computadores).)
2. **3 a 5 VMs leves de Linux (`Debian 12` ou `Ubuntu Server 24.04` sem interface gráfica):** cada uma consome apenas 256 MB a 512 MB de RAM em repouso!

## Trilha prática de 6 semanas para sair do zero ao nível de entrevista

Em vez de instalar coisas aleatórias, siga um roteiro progressivo onde cada semana constrói em cima da anterior:

### Semana 1: Fundamentos de Linux e administração remota
* Crie um template `cloud-init` de Debian/Ubuntu Server no Proxmox.
* Configure acesso **SSH exclusivamente por chave pública (`ed25519`)**, desative login com senha e root, configure `ufw` e `fail2ban`.
* Pratique linha de comando de verdade: permissões (`chmod`/`chown`), discos (`lsblk`, `df`, `mount`), processos (`htop`, `ps`), serviços (`systemctl`, `journalctl -u`) e agendamento (`cron` / systemd timers).

### Semana 2: Redes na prática (sem decorar slide)
* Suba o roteador OPNsense virtual na `vmbr1` e crie duas VLANs de teste (`VLAN 10` e `VLAN 20`).
* Configure DNS interno (`Unbound` ou `Bind9`), reservas DHCP e regras de firewall bloqueando `VLAN 20 -> VLAN 10` exceto na porta `443`.
* Valide cada regra usando ferramentas reais: `ip addr`, `ip route`, `dig`, `curl -v`, `ss -tlnp`, `nc -zv` e captura de pacotes com `tcpdump`.

### Semana 3: Containers com Docker, Compose e Proxy Reverso
* Crie uma VM dedicada a Docker Engine + Docker Compose.
* Suba uma aplicação web completa com banco PostgreSQL em rede Docker privada (sem expor a porta `5432` para fora!), com Nginx ou Caddy na frente fazendo TLS/HTTPS e proxy reverso.
* Aprenda a ler `docker logs`, inspecionar volumes persistentes e simular um backup + restauração completa do banco em um container zerado!

### Semana 4: Automação e Infraestrutura como Código (Ansible + Git)
* Instale **Ansible** no seu notebook (ou em uma VM controladora) e escreva um playbook simples que, em um único comando, configura 3 servidores Linux zerados: atualiza pacotes, cria usuário, copia chave SSH, instala Docker e ativa o firewall.
* Versione seus playbooks e arquivos Compose no GitHub (sempre mantendo segredos fora do Git com `.gitignore` ou Ansible Vault!).

### Semana 5: Monitoramento, logs e simulações de crise (Troubleshooting)
* Suba uma pilha enxuta de observabilidade (**Prometheus + Grafana + Node Exporter** ou **Uptime Kuma**).
* Crie alertas para disco acima de 85%, RAM crítica ou serviço fora do ar.
* **Exercício de ouro:** tire um snapshot, depois quebre algo de propósito (encha o disco com um arquivo falso, mude uma regra de firewall ou pare o banco) e pratique o diagnóstico metódico lendo métricas e logs até restaurar!

### Semana 6: Backup real, acesso remoto seguro e portfólio
* Configure acesso remoto seguro ao seu laboratório usando **WireGuard** ou **Tailscale** sem abrir portas arriscadas no roteador da operadora (confira [acesso remoto seguro ao homelab](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor)).
* Aplique [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) para os arquivos de configuração e dados importantes.
* Escreva um `README.md` limpo no GitHub com o diagrama da sua arquitetura (usando Mermaid ou Draw.io), explicando decisões técnicas, problemas encontrados e como resolveu cada um.

## Criando seu template Linux com `cloud-init` no Proxmox (comandos úteis)

Com um template pronto, criar uma VM nova para testar um projeto leva menos de 10 segundos:

```bash
# No shell do host Proxmox VE: baixa imagem oficial Ubuntu 24.04 Cloud
wget -q https://cloud-images.ubuntu.com/noble/current/noble-server-cloudimg-amd64.img

# Cria VM base ID 9000 e importa o disco para o storage local-lvm
qm create 9000 --name ubuntu-2404-template --memory 1024 --cores 2 --net0 virtio,bridge=vmbr1
qm importdisk 9000 noble-server-cloudimg-amd64.img local-lvm
qm set 9000 --scsihw virtio-scsi-pci --scsi0 local-lvm:vm-9000-disk-0
qm set 9000 --ide2 local-lvm:cloudinit --boot c --bootdisk scsi0 --serial0 socket --vga serial0

# Converte em Template reutilizavel (depois basta clicar em "Clone" na interface!)
qm template 9000
```

## Erros comuns de quem monta homelab para estudar

* **Gastar meses montando hardware caro em vez de estudar:** comece hoje mesmo com o PC ou mini PC que você já tem (até mesmo com VirtualBox/KVM/Hyper-V no próprio notebook enquanto junta dinheiro para o mini PC dedicado).
* **Misturar serviços da família com testes destrutivos:** se o servidor de fotos ou o DNS da casa estiverem na mesma VM onde você está testando scripts experimentais, uma queda gera estresse em casa. Mantenha o laboratório separado.
* **Nunca apagar VMs antigas e entupir o SSD:** ao terminar um módulo de estudo, documente os comandos no Git, exporte os arquivos úteis e apague a VM descartável para manter o disco limpo e organizado.
* **Focar só em instalar apps prontos (dashboard bonito) e fugir do terminal:** subir 15 containers copiando YAML pronto sem entender redes, permissões, DNS e logs não prepara para vagas reais de TI.

## Perguntas frequentes (FAQ)

### Preciso saber Linux avançado antes de instalar o Proxmox VE?

Não. A instalação do Proxmox VE é guiada por interface gráfica simples via pen drive (leva 15 minutos) e toda a administração diária de VMs, snapshots e redes virtuais pode ser feita pelo navegador web, enquanto você aprende o terminal Linux dentro das VMs de estudo sem medo de quebrar o sistema principal.

### Posso usar esse homelab para estudar para certificações (CompTIA Network+, Linux+, RHCSA, CCNA, CKA)?

Sim! O homelab cobre 100% da prática exigida em **LPIC-1 / Linux+ / RHCSA** (VMs AlmaLinux/Rocky Linux), **CKA/CKAD** (cluster Kubernetes k3s/kubeadm com 3 nós leves), **CompTIA Network+ / Security+** (OPNsense, VLANs, Wireshark/tcpdump, Wazuh) e até topologias de roteadores virtuais com **Containerlab** ou **EVE-NG / GNS3** para **CCNA**.

### Um homelab em casa aumenta muito a conta de luz?

Não, desde que você use um mini PC moderno ou desktop corporativo compacto em vez de servidores antigos de rack. Um mini PC consumindo 15 W médios ligado 24 horas por dia gasta cerca de `10,8 kWh/mês` (algo em torno de R$ 9 a R$ 13 por mês dependendo da tarifa da sua cidade).

### Como transformar meu homelab em diferencial real no currículo e em entrevistas?

Evite apenas escrever "tenho homelab" no currículo. Descreva projetos concretos: *"Projetei laboratório virtualizado em Proxmox VE com segmentação de 3 VLANs via OPNsense, automação de provisionamento Linux com Ansible, containers Docker sob proxy reverso HTTPS e rotina testada de backup/restore PostgreSQL"*, acompanhado de um repositório Git público com diagramas e documentação técnica limpa.

## Fontes

* [Proxmox VE Official Documentation: Installation, Cloud-Init Templates and Virtual Networking](https://pve.proxmox.com/pve-docs/) (Proxmox Server Solutions)
* [Docker Official Documentation: Engine, Compose and Networking](https://docs.docker.com/) (Docker Inc.)
* [Ansible Official Documentation: Getting Started with Infrastructure Automation](https://docs.ansible.com/) (Red Hat / Ansible)
* [Ubuntu Cloud Images: Official Minimal Server Images for Virtualization](https://cloud-images.ubuntu.com/) (Canonical)
