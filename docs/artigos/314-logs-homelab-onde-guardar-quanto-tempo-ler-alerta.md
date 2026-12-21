# Logs do homelab: onde guardar, quanto tempo manter e como ler um alerta

**Resposta direta:** Em um homelab doméstico, você não precisa montar um cluster corporativo complexo para ter logs úteis: basta limitar o tamanho dos logs locais no `systemd-journald` (200 MB a 500 MB) e no Docker (`json-file` com `max-size: 10m` e `max-file: 3`), usar uma interface leve como Dozzle para ver logs de containers em tempo real e manter retenção de 14 a 30 dias para operação comum (ou 90 dias para segurança/autenticação), separando alertas críticos acionáveis (disco, SMART, backup e OOM) de avisos rotineiros.

Um dos problemas mais silenciosos em servidores domésticos é nunca olhar os logs até o dia em que o disco raiz (`/`) enche 100% por causa de um único container gerando gigabytes de mensagens repetidas, travando o banco de dados e o acesso SSH. No extremo oposto, muita gente tenta instalar pilhas pesadas como Elasticsearch em um mini PC simples só para monitorar oito containers. O equilíbrio certo é leve, rotacionado automaticamente e focado em resolver falhas em menos de 5 minutos.

## Pontos-chave

1. **Rotação obrigatória no Docker:** sem configurar `max-size` e `max-file` no `/etc/docker/daemon.json`, um container com erro em loop pode preencher seu SSD inteiro em poucos dias.
2. **Retenção realista:** para um homelab doméstico, **14 a 30 dias** bastam para depurar atualizações e quedas; guarde **60 a 90 dias** apenas para logs de acesso (SSH, VPN, proxy reverso).
3. **Ferramenta leve vence pilha gigante:** `journalctl` + **Dozzle** (um container de 15 MB para visualizar logs Docker no navegador) atendem 90% dos homelabs sem consumir gigabytes de RAM.
4. **Leia de trás para frente filtrando por prioridade:** comece sempre pelos níveis `err`, `crit` e `emerg` em vez de ler milhares de linhas `info` irrelevantes.

## Onde os logs ficam no seu servidor (e como impedir que encham o disco)

Em um servidor Linux rodando Docker (base padrão de [o que é homelab e como começar do zero](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem)), existem três fontes principais de logs:

### 1. Sistema operacional e serviços (`systemd-journald`)
Controla kernel, rede, discos, SSH, cron e serviços do host. Para limitar o uso de disco permanentemente, edite `/etc/systemd/journald.conf`:

```ini
[Journal]
SystemMaxUse=300M
MaxRetentionSec=30day
```

Depois reinicie o serviço com `sudo systemctl restart systemd-journald`.

### 2. Containers Docker (`/var/lib/docker/containers/...`)
Por padrão, o Docker não limita o tamanho do arquivo de log JSON de cada container! Configure a rotação global no arquivo `/etc/docker/daemon.json`:

```json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

Com isso, cada container ocupa no máximo **30 MB** de logs (3 arquivos de 10 MB rotacionados automaticamente). Lembre-se de recriar os containers existentes após reiniciar o daemon Docker (`sudo systemctl restart docker`) para que todos adotem o limite.

### 3. Aplicações específicas (proxy reverso, banco de dados, Home Assistant)
Serviços como Nginx, Caddy, Pi-hole e PostgreSQL costumam gravar logs próprios em `/var/log/` ou dentro dos seus volumes. Confira se o `logrotate` está ativo para arquivos em `/var/log/` e evite deixar modo `DEBUG` ligado permanentemente em produção.

## Quanto tempo manter cada tipo de log

| Tipo de log | Onde fica | Retenção recomendada | Motivo prático |
| --- | --- | --- | --- |
| Containers comuns (mídia, apps) | Docker `json-file` (30 MB/app) | 7 a 14 dias | Basta para depurar atualizações recentes |
| Sistema operacional e kernel | `systemd-journald` (300 MB) | 30 dias | Captura erros de disco, OOM e quedas de rede |
| Autenticação, SSH e VPN | `journald` / `/var/log/auth.log` | 60 a 90 dias | Auditoria de acessos e tentativas inválidas |
| Tarefas de backup e SMART | Log dedicado (`/var/log/backup.log`) | 90 dias | Comprova histórico contínuo das cópias 3-2-1 |

## Como ler um alerta sem entrar em pânico (5 comandos essenciais)

Quando um serviço cai ou o servidor fica lento, use estes comandos diretos em vez de abrir arquivos gigantes manualmente:

1. **Ver apenas erros reais do sistema nas últimas 24h:**
   ```bash
   sudo journalctl -p err..emerg --since "24 hours ago" --no-pager
   ```
2. **Investigar se o Linux matou algum processo por falta de memória (OOM Killer):**
   ```bash
   sudo journalctl -k | grep -iE "oom|out of memory|killed process"
   ```
3. **Ver erros de disco ou I/O no kernel (sinal precoce de falha física):**
   ```bash
   sudo journalctl -k | grep -iE "i/o error|ata|nvme|ext4-fs error|zfs"
   ```
   Se aparecer erro de leitura/escrita física, cheque imediatamente o estado do disco conforme [SMART do disco rígido: sinais de falha](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer).
4. **Ver as últimas 100 linhas de um container Docker com timestamp:**
   ```bash
   docker logs --tail 100 -t nome-do-container
   ```
5. **Acompanhar logs ao vivo pelo navegador sem SSH:** suba o **Dozzle** em [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) (acesso somente interno/VPN, nunca exposto à internet) para filtrar erros em vários containers com busca instantânea.

## Separando ruído de alertas realmente acionáveis

O maior erro ao configurar notificações (Telegram, Discord, Ntfy ou e-mail) é mandar tudo para o celular: depois de três dias recebendo 40 avisos irrelevantes, você silencia o canal e perde o único alerta importante do mês.

Envie notificação ativa para o celular **somente** para cinco eventos críticos:
- Falha no script de [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).
- Erro SMART em HDD/SSD ou pool ZFS degradada.
- Disco acima de 85% de ocupação.
- Temperatura de CPU ou disco acima do limite seguro.
- Serviço essencial fora do ar por mais de 3 minutos.

Veja como montar essa camada de avisos leves em [monitoramento do homelab: temperatura, disco e alertas antes da falha](/pt/monitoramento-do-homelab-temperatura-disco-e-alertas-antes-da-falha) e revise tudo na [rotina mensal de manutenção do homelab](/pt/rotina-mensal-de-manutencao-do-homelab-em-menos-de-uma-hora).

## Perguntas frequentes

### Vale a pena instalar Grafana Loki ou ELK Stack no homelab?

Só se você tiver múltiplos servidores físicos e quiser aprender observabilidade corporativa como laboratório de estudos. Para 1 ou 2 mini PCs domésticos, `journald` limitado + rotação no Docker + Dozzle (ou Beszel/Uptime Kuma para alertas) entregam 95% do benefício usando uma fração mínima de memória RAM e SSD.

### Os logs gravados continuamente estragam meu SSD ou cartão microSD?

Em cartões microSD (como em Raspberry Pi), escrita contínua de logs reduz bastante a vida útil do cartão (por isso vale usar `log2ram` ou migrar para SSD). Em SSDs NVMe ou SATA modernos, logs domésticos rotacionados representam um volume minúsculo de escrita diária e não causam desgaste relevante.

### Devo incluir os arquivos de log no meu backup 3-2-1?

Em geral, não. Logs são volumosos, mudam a cada segundo e são descartáveis após a janela de retenção. Exclua `/var/log` e logs de containers do backup remoto para economizar espaço e banda, mantendo no backup apenas configurações, bancos de dados e arquivos pessoais.
