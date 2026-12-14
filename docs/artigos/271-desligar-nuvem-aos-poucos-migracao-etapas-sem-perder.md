# Desligar a nuvem aos poucos: migração em etapas sem perder arquivos

**Resposta direta:** Sair do Google Fotos, iCloud, OneDrive ou Dropbox de uma vez só em um único fim de semana é a receita certa para perder arquivos, quebrar links antigos e irritar a família inteira. A migração segura para o seu homelab acontece em quatro etapas paralelas de 30 dias cada: primeiro você monta o destino local com backup 3-2-1 validado, depois importa o histórico (como Google Takeout) rodando em paralelo com a nuvem antiga, migra a rotina diária de um tipo de arquivo por vez (fotos -> documentos -> senhas/notas) e só reduz ou cancela o plano pago depois de 30 dias sem tocar na nuvem antiga.

---

## Pontos-chave

1. **Nunca cancele a nuvem paga no mesmo dia em que subiu o servidor em casa:** rode o sistema novo e a nuvem antiga **em paralelo por pelo menos 30 dias** até ter certeza de que o backup externo (regra 3-2-1) e o acesso da família estão 100% redondos.
2. **Migre por blocos, do mais caro em espaço para o mais sensível:** começar por **fotos e vídeos** (com Immich) costuma liberar 70% a 85% do espaço pago na nuvem logo na primeira fase, já permitindo baixar de plano!
3. **Respeite os metadados (datas e álbuns) na exportação:** usar ferramentas dedicadas como `immich-go` no Google Takeout evita perder a data original de milhares de fotos antigas.
4. **Deixe o e-mail pessoal fora do self-hosting doméstico:** hospedar servidor de e-mail próprio em IP residencial costuma gerar bloqueios de entrega (spam); migre fotos, arquivos, mídia, senhas e notas, mas mantenha seu e-mail em um provedor confiável.

---

## Por que a regra "paralelo por 30 dias" salva você de sustos

Quando alguém decide sair de assinaturas de nuvem de 2 TB (Google One, iCloud+, OneDrive), a tentação é baixar tudo, jogar no NAS, apagar a nuvem e cancelar o cartão na mesma noite. O problema aparece duas semanas depois: uma pasta de 2019 não baixou completa por erro de rede, o backup do celular da esposa parou sem avisar ou uma foto antiga ficou com a data trocada para "hoje".

Trabalhar em **migração por fases com sobreposição de 30 dias** custa apenas 1 mês extra de mensalidade e entrega paz de espírito absoluta.

---

## O plano de migração em 4 fases (sem atrito com a família)

| Fase | O que migrar | Ferramenta self-hosted | Critério para desligar a nuvem antiga |
| :--- | :--- | :--- | :--- |
| **Fase 0: Preparação** | Infraestrutura + Backup 3-2-1 + Teste de restauração | NAS/Mini PC + Restic/Borg/PBS + HD externo/R2 | Fazer 1 [teste de restauração simulada](/pt/como-testar-seu-backup-restauracao-simulada-antes-de-precisar-de) com sucesso |
| **Fase 1: Fotos e Vídeos** | Rolo da câmera (Google Fotos / iCloud Fotos) | **[Immich](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca)** + app móvel | 30 dias de backup automático funcionando nos celulares da família + histórico importado com datas corretas |
| **Fase 2: Arquivos e Documentos** | Google Drive / Dropbox / OneDrive | **[Nextcloud](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario)** ou pastas SMB + Syncthing | Todos os documentos importantes abrindo nos PCs/celulares e sincronizando sem conflito |
| **Fase 3: Senhas, Notas e Mídia** | Cofre pago, notas, filmes/músicas locais | **[Vaultwarden](/pt/vaultwarden-cofre-de-senhas-da-familia-hospedado-por-voce)**, BookStack/Obsidian, **[Jellyfin](/pt/jellyfin-em-casa-sua-biblioteca-de-midia-sem-mensalidade)** | Uso diário normal da família + Envelope de Emergência impresso |

---

## Como migrar cada bloco sem perder nada no caminho

### Bloco 1: Fotos e vídeos (o que mais consome espaço pago)
1. Suba o **Immich** no seu NAS/homelab e configure o [fluxo automático de fotos do celular](/pt/foto-e-video-da-familia-no-nas-fluxo-de-backup-automatico-do-celular) nos celulares da casa (ainda mantendo o Google Fotos / iCloud ativo temporariamente!).
2. Peça o **Google Takeout** (selecione apenas Google Fotos, em arquivos `.zip` de 10 GB ou 50 GB) ou baixe os originais do iCloud.
3. Importe usando a ferramenta **`immich-go`**, que lê automaticamente os arquivos `.json` do Google Takeout e preserva a data original, a localização GPS e os álbuns (sem bagunçar a linha do tempo!).
4. Confira a contagem total de fotos e vídeos entre a nuvem antiga e o Immich, confirme que o backup externo 3-2-1 já copiou tudo e **só então** desative o backup automático da nuvem paga e baixe para o plano gratuito (ou menor).

### Bloco 2: Documentos e pastas do Drive / OneDrive / Dropbox
1. Baixe a árvore de pastas (no Google Drive, atenção especial a **Google Docs/Planilhas**: ao baixar, eles convertem para `.docx`/`.xlsx` ou `.odt`: verifique se fórmulas importantes nas planilhas foram preservadas!).
2. Use uma ferramenta com verificação de integridade (como **rclone copy** ou **rsync**) para copiar para o seu NAS/Nextcloud.
3. **Não apague os arquivos da nuvem ainda:** mova tudo na nuvem antiga para uma única pasta chamada `_MIGRADO_NAO_EDITAR_2026`. Se durante 30 dias ninguém precisar abrir nada nessa pasta nem reclamar de link quebrado, você sabe que a migração está 100% completa!

### Bloco 3: O que NÃO vale a pena tirar da nuvem (seja pragmático!)
Sair da nuvem não precisa ser fanatismo. Três coisas costumam funcionar **melhor** fora de casa:
1. **E-mail pessoal:** manter em Gmail, Proton, Fastmail ou Tuta evita sofrer com IPs residenciais bloqueados em listas anti-spam.
2. **A cópia externa do seu [backup 3-2-1](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez):** usar um armazenamento barato de objetos (como Backblaze B2, Cloudflare R2 ou Hetzner Storage Box) com arquivos **criptografados pelo seu próprio servidor antes de subir** garante proteção contra incêndio ou furto físico da sua casa, pagando centavos por gigabyte e mantendo privacidade total.
3. **Arquivos colaborativos de trabalho externo:** se clientes ou escolas exigem editar um documento compartilhado no Google Docs, mantenha apenas a pasta de trabalho colaborativo lá no plano gratuito de 15 GB.

---

## Checklist final antes de cancelar qualquer plano pago

- [ ] Contagem de arquivos e pastas conferida entre origem (nuvem) e destino (NAS).
- [ ] Fotos antigas verificadas na linha do tempo (datas de 2015–2025 preservadas).
- [ ] Cópia criptografada de backup externo (HD fora de casa ou nuvem S3/B2/R2) já concluída e testada.
- [ ] Familiares usando o aplicativo novo (Immich/Nextcloud) há pelo menos 30 dias sem reclamações.
- [ ] Plano antigo reduzido para o nível gratuito (em vez de deletar a conta inteira, preservando seu e-mail e logins!).

---

## Perguntas frequentes

### Se eu baixar o plano do Google One de 2 TB para o gratuito (15 GB), perco meus e-mails?
Se você reduzir o plano **antes** de esvaziar o Google Fotos e o Google Drive para ficar abaixo de 15 GB, a sua caixa do Gmail **para de receber novos e-mails** quando exceder a cota! A ordem certa é: 1) migrar e confirmar o backup 3-2-1; 2) apagar as fotos/arquivos antigos do Google Fotos/Drive e esvaziar a Lixeira até o uso cair para menos de 10 GB; 3) só então cancelar o plano de 2 TB.

### Quanto economizo saindo de planos de nuvem de 2 TB?
Um plano familiar de 2 TB custa hoje entre R$ 40 e R$ 55 por mês (R$ 480 a R$ 660/ano), e planos maiores (5 TB / 6 TB) passam facilmente de R$ 1.500/ano. Um homelab enxuto com dois HDs de 4 TB ou 8 TB se paga em 2 a 3 anos e ainda entrega privacidade total, velocidade de rede local e controle sobre seus arquivos.

### E se a família ainda quiser usar iCloud só para backup do sistema do iPhone?
É uma combinação excelente! Você desliga **Fotos do iCloud** (que ocupa 90% do espaço) usando o **Immich** no NAS, e mantém apenas o plano baratinho de 50 GB (ou os 5 GB grátis) para backup de ajustes e contatos do iPhone.

---

## Próximo passo prático

Não tente migrar tudo hoje. Escolha apenas a **Fase 1 (Fotos)**, valide seu backup externo 3-2-1 no homelab e comece a rodar o Immich em paralelo com o Google Fotos ou iCloud pelos próximos 30 dias. Quando o primeiro mês passar sem nenhum susto, você ganha confiança para avançar para documentos e reduzir sua primeira mensalidade de nuvem.
