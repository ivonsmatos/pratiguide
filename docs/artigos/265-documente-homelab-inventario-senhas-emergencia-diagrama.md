# Documente seu homelab: inventário, senhas de emergência e diagrama da rede

**Resposta direta:** Se a sua casa inteira depende do homelab para DNS, automação, fotos da família e backups, mas toda a arquitetura mora apenas na sua cabeça, um único imprevisto transforma o servidor em uma caixa preta impossível de recuperar. Documentar seu homelab leva menos de 2 horas e precisa de apenas quatro peças vivas: um inventário curto de máquinas e IPs fixos, um diagrama simples de cabos e portas, o passo a passo de restauração dos serviços críticos e uma folha física de emergência (fora do servidor) indicando como acessar o cofre de senhas e o backup na nuvem.

---

## Pontos-chave

1. **Nunca guarde a única documentação dentro do próprio servidor que pode queimar:** mantenha uma cópia sincronizada fora do homelab (nuvem criptografada ou repositório privado) e uma **folha de emergência impressa** em envelope seguro na casa.
2. **Documentação curta vence documentação perfeita que ninguém atualiza:** 1 tabela de IPs/serviços + 1 diagrama simples de rede + 1 guia de "se a internet ou o servidor cair, faça isto" cobrem 95% das necessidades reais.
3. **Pense no "fator família":** se você estiver viajando sem sinal e o Wi-Fi ou o Home Assistant travar, outro morador precisa conseguir olhar uma etiqueta física no rack ou na folha de emergência e saber exatamente qual tomada reiniciar sem estragar nada.
4. **Etiquetas físicas nos cabos e nos equipamentos** economizam mais tempo em emergências do que qualquer painel bonito.

---

## O problema clássico: "eu montei isso há 8 meses e não lembro como funciona"

Todo mundo que administra um homelab já passou por isso: você configura uma VLAN, um túnel VPN, um script de backup e três containers no domingo, tudo roda liso por dez meses, e quando precisa trocar um disco ou restaurar uma VM não lembra qual porta era usada, qual usuário acessava o banco nem qual cabo azul vai para a sala.

Pior ainda: se você ficar indisponível (viagem, doença ou imprevisto), ninguém da família sabe como recuperar as fotos guardadas no NAS ou como religar o roteador sem derrubar a rede. Documentar é o que transforma um experimento pessoal em infraestrutura doméstica confiável.

---

## Os 4 pilares da documentação enxuta do homelab

| Pilar | O que deve conter | Onde guardar | Frequência de revisão |
| :--- | :--- | :--- | :--- |
| **1. Inventário de hardware e IPs** | Lista de máquinas, IP fixo, VLAN, porta, serviços principais e onde fica o backup de cada um | Wiki pessoal ([BookStack/Forgejo](/pt/git-em-casa-wiki-pessoal-e-bookmarks-servicos-leves-que-valem-o)) + cópia Markdown na nuvem | Sempre que adicionar/trocar máquina |
| **2. Diagrama de rede em 1 página** | Desenho simples: Fibra -> Modem -> Roteador -> Switch -> Portas (Servidor, NAS, APs, Câmeras) | Draw.io / Excalidraw (salvo em PNG/PDF) + 1 cópia impressa no rack | Semestral |
| **3. Guia de emergência ("Se cair")** | Instruções em linguagem simples para reiniciar modem/roteador/UPS e como desligar com segurança | Folha impressa plastificada colada perto do roteador/rack | Anual |
| **4. Folha de acesso de emergência (Break-Glass)** | Onde está a senha mestra do cofre ([Vaultwarden](/pt/vaultwarden-cofre-de-senhas-da-familia-hospedado-por-voce)), conta da nuvem de backup e chave de descriptografia | **Envelope físico lacrado** em local seguro na casa (nunca em texto aberto na nuvem!) | A cada troca de senha mestra |

---

## Modelo pronto de inventário em 1 tabela (copie e adapte)

Em vez de escrever textos longos que ninguém lê, uma tabela curta em Markdown (`INVENTARIO.md`) resolve tudo:

| Dispositivo / VM | IP Fixo | Papel / Serviços | Onde está o backup |
| :--- | :--- | :--- | :--- |
| **Roteador Principal** | `192.168.1.1` | Gateway, DHCP, VLANs, Wi-Fi | Export `.bin` na nuvem + NAS |
| **Mini PC Infra (Nó 1)** | `192.168.1.10` | Home Assistant, AdGuard Home, Tailscale | Backup diário no NAS + R2 |
| **NAS Principal (Nó 2)** | `192.168.1.20` | TrueNAS/OMV, Immich, Jellyfin, Forgejo | Snapshots ZFS + HD externo + nuvem |
| **Switch PoE** | `192.168.1.2` | Porta 1: Roteador, 2: Nó 1, 3: NAS, 4–5: APs, 6–7: Câmeras | Config salva no Forgejo |
| **Nobreak (UPS)** | USB no Nó 2 | NUT server (desliga Nó 1 e Nó 2 com 25% bateria) | Config no Git local |

---

## Etiquetas físicas: o truque mais barato e mais subestimado

Antes mesmo de desenhar diagramas bonitos, pegue fita crepe branca + caneta permanente (ou uma etiquetadora simples) e marque:
1. **Todas as fontes de energia na régua/nobreak:** escreva na própria fonte `MODEM FIBRA`, `ROTEADOR`, `SWITCH`, `MINI PC HA`, `NAS`. Assim ninguém puxa a tomada do NAS por engano achando que é o carregador do telefone.
2. **As duas pontas dos cabos de rede principais:** `SALA AP`, `ESCRITORIO`, `NAS 2.5G`, `CAMERA GARAGEM`.
3. **As baias de HDs do NAS:** cole uma pequena etiqueta na gaveta de cada disco com os **últimos 4 caracteres do número de série (S/N)** e a data da compra. Quando o alerta SMART avisar que o disco `...8F4K` falhou, você puxa a gaveta certa na primeira tentativa sem desligar o disco saudável por acidente!

---

## O que colocar no Envelope de Emergência (para você e para a família)

Siga a mesma filosofia do guia de [gerenciar senhas de um familiar em emergência](/pt/gerenciar-as-senhas-de-um-familiar-que-faleceu-ou-adoeceu-guia) e do [teste de restauração simulada](/pt/como-testar-seu-backup-restauracao-simulada-antes-de-precisar-de):

- **Não imprima todas as 150 senhas da casa no papel.** Imprima apenas as **chaves-mestras de entrada**:
  1. Acesso ao **gerenciador de senhas** (onde vivem todas as outras senhas) + códigos de recuperação do 2FA do e-mail principal.
  2. Acesso ao provedor do **backup externo na nuvem** e a **chave de descriptografia** (Restic/Borg/ZFS) das fotos da família.
  3. Contato de 1 amigo técnico de confiança (se houver) que possa ajudar a família a copiar as fotos do NAS para um HD comum caso você não esteja presente.

---

## Perguntas frequentes

### Qual ferramenta gratuita é melhor para desenhar o diagrama da rede doméstica?
**Excalidraw** (excalidraw.com, super limpo, rápido e sem cadastro) ou **draw.io / diagrams.net** (ótimo para diagramas técnicos mais detalhados). Salve o arquivo editável no seu Git local e exporte uma cópia em PDF/PNG para imprimir.

### Como manter a documentação atualizada sem virar um trabalho chato?
Crie a regra dos **2 minutos pós-mudança**: toda vez que você subir um novo container, reservar um IP fixo ou trocar um HD, edite imediatamente 1 linha na tabela `INVENTARIO.md` antes de fechar o terminal. E na sua revisão trimestral de backup, gaste 5 minutos conferindo se a folha impressa ainda bate com a realidade.

### Posso guardar minhas chaves de emergência em um pendrive em vez de papel?
O papel impresso em local seco (dentro de envelope lacrado em cofre ou pasta de documentos) não sofre falha eletrônica, não depende de adaptador USB-C daqui a 10 anos e qualquer pessoa consegue ler na hora. Se quiser redundância extra, use **papel + cópia criptografada em nuvem confiável**.

---

## Próximo passo prático

Separe 30 minutos hoje e faça apenas duas coisas: **etiquete as fontes na tomada/nobreak** e crie a tabela `INVENTARIO.md` com os IPs fixos e serviços das suas máquinas atuais. No próximo fim de semana, desenhe o diagrama de 1 página e imprima o Envelope de Emergência. Seu "eu do futuro" (e sua família) vai agradecer muito.
