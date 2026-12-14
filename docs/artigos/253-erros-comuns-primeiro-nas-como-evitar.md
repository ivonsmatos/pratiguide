# Erros mais comuns de quem monta o primeiro NAS e como evitar cada um

**Resposta direta:** Quem monta o primeiro NAS doméstico costuma errar em sete pontos previsíveis: tratar RAID como se fosse backup, comprar discos SMR baratos que travam na reconstrução do pool, superdimensionar o gabinete/CPU esquecendo o consumo de energia 24h, instalar o NAS no Wi-Fi ou em armário fechado sem ventilação, ignorar alertas SMART e scrub, esquecer o nobreak (UPS) e deixar tudo exposto na internet sem VPN. Evitar esses sete erros desde o primeiro dia economiza dinheiro e protege seus arquivos por anos.

---

## Pontos-chave

1. **RAID garante disponibilidade, nunca substitui backup:** apagar uma pasta por engano ou sofrer um surto elétrico destrói os dois discos espelhados ao mesmo tempo; mantenha sempre uma cópia externa (regra 3-2-1).
2. **Fuja de HDs SMR em arrays ZFS ou RAID:** na hora de reconstruir um disco que falhou (resilver), HDs SMR despencam de velocidade e podem derrubar o pool inteiro; escolha discos **CMR** próprios para NAS.
3. **Respeite o trio físico (cabo Ethernet, ventilação e nobreak):** um NAS precisa de cabo de rede direto no switch/roteador, fluxo de ar constante mantendo discos abaixo de 45 °C e um UPS com desligamento limpo.
4. **Configure alertas automáticos no Dia 1:** ativar testes SMART agendados, `zfs scrub` mensal e notificações por e-mail/Telegram avisa sobre um disco começando a falhar semanas antes de ele parar de vez.

---

## Por que o primeiro NAS quase sempre tropeça nos mesmos pontos

Montar um [NAS caseiro](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar) é um dos projetos mais recompensadores do homelab: você centraliza fotos da família, documentos, backups de computadores e filmes sem pagar mensalidade crescente de nuvem. O problema é que decisões pequenas feitas na empolgação da primeira compra ficam caras para corrigir depois que você já copiou 4 TB de arquivos.

Veja os **7 erros clássicos** e a correção simples para cada um deles.

---

## 1. Achar que RAID / espelhamento já é backup

Esse é o erro número 1 disparado. O iniciante coloca dois HDs de 4 TB em espelho (RAID 1 / ZFS Mirror), copia todas as fotos dos filhos para lá e apaga do computador achando que "agora está 100% seguro".

O [RAID protege contra a falha física de um disco](/pt/raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade), mas **não protege** contra:
- Apagar ou sobrescrever uma pasta por acidente (o espelho apaga nos dois discos em milissegundos).
- Ransomware criptografando a pasta compartilhada pela rede.
- Raio, fonte queimando todos os discos ao mesmo tempo, furto ou incêndio.

**Como evitar:** combine o NAS com **snapshots periódicos** (que permitem voltar no tempo em segundos) e uma rotina automática de [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) (pelo menos 1 cópia criptografada fora de casa ou em HD externo desconectado).

---

## 2. Comprar HDs SMR em vez de CMR para economizar R$ 80

Nem todo HD mecânico de 3,5 polegadas funciona igual dentro de um NAS. Discos baratos de desktop frequentemente usam gravação sobreposta (**SMR - Shingled Magnetic Recording**), onde gravar uma trilha exige reescrever várias trilhas vizinhas. Em uso contínuo de RAID ou ZFS, discos SMR sofrem quedas drásticas de desempenho e timeouts durante a reconstrução (resilvering), chegando a ser expulsos do array como se estivessem mortos.

**Como evitar:** antes de fechar a compra, pesquise o código exato do modelo na ficha do fabricante e confirme que é **CMR (Conventional Magnetic Recording)**: linhas como WD Red Plus/Pro, Seagate IronWolf/Exos ou Toshiba N300 são CMR e projetadas para rodar 24/7 com sensores de vibração. Veja também [onde usar SSD e onde usar HDD no NAS](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio).

---

## 3. Esquecer de planejar expansão e consumo elétrico 24h

Dois extremos opostos acontecem com frequência:
- **Subdimensionar baias:** comprar um gabinete ou NAS fechado de 2 baias com discos pequenos de 2 TB e descobrir 8 meses depois que já encheu 85% do espaço (lembrando que no ZFS convém manter o pool abaixo de 80% de ocupação para manter boa performance).
- **Superdimensionar hardware antigo:** reaproveitar um servidor rack ou PC gamer antigo que consome 120 W ociosos e faz barulho de turbina na sala.

**Como evitar:** compre discos maiores do que você acha que precisa hoje (ex.: 2x 8 TB em espelho sobra mais espaço e consome menos energia do que 4x 2 TB) e priorize hardware eficiente de baixo consumo em repouso (como Intel Core i3/i5 recente ou placa N100/NAS dedicado).

---

## 4. Esconder o NAS dentro de um armário fechado (ou no Wi-Fi)

Para "não aparecer na decoração da sala", muita gente coloca o NAS dentro de um nicho fechado de MDF sem saída de ar, ou usa um adaptador Wi-Fi USB porque o cabo de rede não chegava até lá.

- **Calor mata HDs:** discos rodando acima de 50 °C continuamente têm taxa de falha muito maior.
- **Wi-Fi derruba transferências:** backups de centenas de gigabytes e streams pesados engasgam na rede sem fio e deixam o NAS instável.

**Como evitar:** mantenha o NAS sempre **cabeado por Ethernet Gigabit (ou 2.5 GbE)** e em local arejado onde os discos trabalhem entre **30 °C e 42 °C** mesmo no verão.

---

## 5. Rodar sem nobreak (UPS)

Uma queda brusca de luz durante uma gravação pesada pode corromper o sistema de arquivos, danificar bancos de dados ou forçar uma reconstrução demorada do pool.

**Como evitar:** ligue o NAS em um [nobreak (UPS) com cabo USB](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca) configurado para desligar o servidor automaticamente após 3 a 5 minutos sem energia elétrica.

---

## 6. Nunca configurar alertas SMART, Scrub nem testar restauração

O NAS fica funcionando tão silenciosamente que o dono esquece de abrir o painel por 10 meses. Quando lembra, descobre que o disco 1 já estava com erro há 4 meses e o disco 2 acabou de apresentar setores realocados.

**Como evitar:**
- Agende testes **SMART curto (semanal)** e **SMART longo (mensal)** (entenda os sinais no guia de [SMART do disco rígido](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer)).
- Agende **[scrub no ZFS](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados)** uma vez por mês para detectar e corrigir corrupção silenciosa.
- Configure envio de alertas (e-mail, Telegram ou ntfy) para qualquer aviso de temperatura, disco degradado ou espaço acima de 80%.

---

## 7. Expor SMB/painel do NAS direto na internet

Abrir portas do NAS (como SMB 445, SSH ou painel web administrativo) diretamente no roteador para "acessar arquivos na rua" é um convite aberto a ransomware e bots automatizados.

**Como evitar:** mantenha **zero portas abertas** para o NAS no roteador e acesse seus arquivos fora de casa exclusivamente por VPN pessoal (como **Tailscale** ou **WireGuard**).

---

## Checklist rápido antes de colocar o primeiro NAS em produção

- [ ] Discos confirmados como **CMR** e testados com SMART antes de copiar dados definitivos.
- [ ] Conexão **cabo Ethernet** e temperatura dos discos abaixo de 45 °C sob carga.
- [ ] **Snapshots automáticos** + cópia externa (regra 3-2-1) configurados.
- [ ] **UPS (nobreak)** com desligamento limpo testado.
- [ ] Alertas de disco/temperatura chegando no seu celular ou e-mail.
- [ ] Acesso externo apenas via VPN privada (nenhuma porta de administração aberta na internet).

---

## Perguntas frequentes

### Posso usar HDs externos USB desmontados (shucking) ou direto na USB no primeiro NAS?
Conectar vários HDs em hubs USB baratos para montar RAID/ZFS é uma fonte clássica de desconexões aleatórias que corrompem o pool (controladoras USB frequentemente escondem dados SMART e caem sob carga). Para NAS 24/7, prefira sempre conexão **SATA direta** (ou NVMe) dentro do gabinete. Deixe o HD externo USB para o que ele faz melhor: **backup frio desconectado**!

### TrueNAS, OpenMediaVault ou NAS pronto (Synology/UGREEN)? Qual dá menos erro para iniciantes?
Se você quer praticidade máxima com zero manutenção de hardware, um NAS pronto confiável reduz muito a curva de aprendizado. Se gosta de montar com peças próprias, o **TrueNAS** (excelente com ZFS e >= 16 GB RAM) e o **OpenMediaVault** (super leve, roda bem até em mini PC com 4–8 GB RAM) são opções gratuitas maduras e muito bem documentadas.

### Quantos dias devo rodar testes antes de apagar os arquivos originais do computador?
Mantenha seus arquivos originais intactos por pelo menos **15 a 30 dias** enquanto valida temperatura, estabilidade, backups externos e faz pelo menos um teste de restauração simulada. Só libere espaço no computador depois que o NAS e o backup externo passarem na prova real.

---

## Próximo passo prático

Se você já tem um NAS rodando (ou está escolhendo as peças esta semana), revise agora os 6 itens do checklist acima. Corrigir um disco SMR, ativar alertas SMART ou adicionar um backup externo antes de qualquer susto é o que transforma um NAS caseiro em um arquivo realmente confiável para a vida toda.
