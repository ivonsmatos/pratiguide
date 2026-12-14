# Checklist anual de segurança digital: renove senhas, backups e acessos

**Resposta direta:** Um checklist anual de segurança digital de cerca de 90 minutos protege toda a sua vida online sem exigir paranoia diária: revise a senha mestra e contas críticas no gerenciador de senhas (trocando apenas senhas fracas, reutilizadas ou vazadas), confira 2FA/passkeys e códigos de recuperação impressos, teste a restauração real dos seus backups (celular, computador e nuvem), revogue aplicativos e dispositivos antigos conectados às suas contas principais, audite permissões de celular e atualize o plano de emergência digital da família.

A segurança digital de quase todo mundo degrada silenciosamente ao longo do ano: você faz login em um computador emprestado e esquece de sair, autoriza um aplicativo antigo a ler seu Google Drive, troca de celular sem atualizar os códigos de recuperação do 2FA e confia em um backup automático que parou de sincronizar há cinco meses. Separar uma única manhã por ano (por exemplo, na primeira semana de janeiro ou no mês do seu aniversário) para passar por este checklist fecha quase todas as brechas que golpistas realmente exploram.

## Pontos-chave

1. Você não precisa trocar todas as suas senhas todo ano se elas já são longas, aleatórias e únicas; troque apenas senhas repetidas, fracas ou envolvidas em vazamentos.
2. Conferir os códigos de recuperação de 2FA, passkeys e o acesso ao e-mail principal evita ficar trancado fora das próprias contas se o celular quebrar ou for roubado.
3. Um backup que nunca foi testado na prática não é garantia: restaure pelo menos um arquivo ou pasta real do computador e das fotos do celular durante a revisão anual.
4. Revogar sessões antigas, apps conectados por OAuth ("Entrar com Google/Apple") e permissões excessivas no smartphone reduz drasticamente o impacto de futuros vazamentos.

## Bloco 1 (20 minutos): senhas, cofre e contas-chave

A regra moderna de segurança (adotada pelo NIST e pelo CERT.br) abandonou a troca periódica obrigatória de senhas fortes e únicas, porque isso induzia padrões fracos. O foco anual é **higiene e eliminação de reutilização**:

1. Abra o relatório de saúde do seu [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) (Bitwarden, Vaultwarden, 1Password ou KeePassXC).
2. Elimine todas as **senhas reutilizadas**, **fracas** ou marcadas como **vazadas**, priorizando e-mail, bancos, Gov.br, Apple/Google, operadora de celular e redes sociais.
3. Verifique se você ainda lembra perfeitamente da **senha mestra** e se a cópia de emergência dela está guardada em local físico seguro.
4. Revise as contas-mãe que controlam todo o resto: [e-mail principal](/pt/e-mail-principal-e-a-chave-de-tudo-como-blindar-a-conta-de-recuperacao), conta Apple/Google e conta Gov.br (nível Ouro/Prata com 2FA ativo).

## Bloco 2 (15 minutos): 2FA, passkeys e códigos de recuperação

Autenticação em duas etapas protege contra invasão, mas perder o segundo fator sem reserva pode bloquear você mesmo.

- **Migre o que ainda usa SMS:** se seu e-mail principal, banco ou nuvem ainda dependem apenas de SMS, ative um aplicativo autenticador (Aegis, 2FAS, Ente Auth) ou [passkeys](/pt/passkeys-sem-misterio-o-que-sao-e-como-ativar-nas-contas-principais).
- **Verifique o backup do autenticador:** confirme que o cofre do seu app 2FA tem backup criptografado atualizado (ou segunda chave física cadastrada) caso seu celular pare de funcionar hoje.
- **Revise os códigos de recuperação impressos:** abra a pasta física de emergência e confirme se os códigos de recuperação da Conta Google, Apple ID, Microsoft e gerenciador de senhas ainda são os atuais (lembrando que gerar códigos novos invalida os antigos).

## Bloco 3 (20 minutos): limpeza de sessões, dispositivos e apps conectados

Ao longo de 12 meses, acumulamos dezenas de autorizações antigas que ninguém lembra de revogar:

1. **Dispositivos logados:** acesse as configurações de segurança do Google, Apple, Microsoft, WhatsApp, bancos e redes sociais e remova celulares antigos, notebooks vendidos ou navegadores que você não reconhece.
2. **Apps conectados por OAuth ("Entrar com Google/Apple/Facebook"):** revogue todos os sites, jogos, extensões e serviços antigos que continuam com permissão de ler seu e-mail, calendário ou arquivos.
3. **Extensões de navegador:** abra Chrome, Firefox, Edge ou Brave e desinstale extensões que você não usa mais (extensões vendidas para terceiros maliciosos são um vetor real de roubo de sessão).
4. **Permissões no celular:** faça uma passagem rápida seguindo o roteiro de [auditoria de permissões no Android e iPhone em 20 minutos](/pt/auditoria-de-permissoes-no-android-e-iphone-em-20-minutos) (ou agende essa etapa para o semestre seguinte).

## Bloco 4 (20 minutos): teste real de backups e dispositivos da casa

Não confie apenas no ícone verde de sincronização:

- **Celular:** confirme que fotos, contatos e conversas importantes estão salvos e acessíveis fora do aparelho. Revise o checklist de [backup do celular](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o).
- **Computador e arquivos importantes:** abra o HD externo guardado fora do computador (ou sua nuvem criptografada) e **restaure 2 ou 3 arquivos reais** (por exemplo, declarações de imposto de renda, fotos recentes e documentos escaneados) para ter certeza de que abrem sem erro.
- **Roteador Wi-Fi e equipamentos de casa:** verifique se há atualização de firmware disponível para o roteador, confirme que a rede de visitas continua separada dos seus computadores e atualize notebooks e celulares pendentes.

## Bloco 5 (15 minutos): finanças, CPF e plano de emergência da família

Feche o checklist anual protegendo seu patrimônio e garantindo que a família saiba agir em caso de imprevisto:

1. **Consulte o Registrato do Banco Central (via Gov.br):** em 5 minutos você confirma todas as contas bancárias, chaves Pix e operações de crédito vinculadas ao seu CPF.
2. **Revise cartões virtuais e assinaturas:** cancele cartões virtuais antigos de serviços que você não usa mais e revise limites de Pix noturno nos bancos principais.
3. **Atualize o plano de emergência digital:** confira se telefones, bancos, instruções de bloqueio do Celular Seguro e contatos de confiança continuam atuais no seu [plano de emergência digital da família em uma página](/pt/plano-de-emergencia-digital-da-familia-em-uma-pagina-contatos-e).
4. **Alinhe o combinado antigolpe com a família:** lembre pais, cônjuge e filhos da regra simples de nunca transferir dinheiro por urgência no WhatsApp sem confirmar por chamada de voz ou vídeo, e saiba exatamente o que fazer se surgir algum incidente com [as primeiras 24h após um vazamento de dados](/pt/o-que-fazer-nas-primeiras-24h-apos-um-vazamento-dos-seus-dados).

## Resumo do checklist anual em 90 minutos

| Bloco | Tempo | O que conferir | Resultado esperado |
| --- | --- | --- | --- |
| 1. Senhas | 20 min | Relatório do cofre + contas-mãe | Zero senhas repetidas ou vazadas em contas críticas |
| 2. 2FA e Passkeys | 15 min | App autenticador, passkeys, códigos | Acesso garantido mesmo se perder o celular |
| 3. Sessões e apps | 20 min | Dispositivos, OAuth, extensões | Apenas aparelhos e apps atuais autorizados |
| 4. Backups e rede | 20 min | Teste real de restore + roteador | Arquivos legíveis e firmware em dia |
| 5. Finanças e família | 15 min | Registrato, cartões, folha de 1 página | CPF limpo e família preparada para emergências |

## Perguntas frequentes

### Preciso trocar minha senha mestra do gerenciador de senhas todo ano?

Não, a menos que você desconfie que alguém a viu ou que ela seja curta/fraca. Uma frase-senha forte, longa (16+ caracteres) e exclusiva para o cofre, combinada com 2FA na conta do gerenciador, é mais segura mantida estável do que trocada às pressas por variações fáceis de esquecer.

### Qual a melhor época do ano para fazer esse checklist?

Escolha uma data que você nunca esquece e coloque um evento recorrente anual no calendário: a primeira semana de janeiro, o mês do seu aniversário ou o mês da declaração do Imposto de Renda (quando você já costuma reunir documentos financeiros e revisar contas).

### Como fazer essa revisão com pais ou familiares que não gostam de tecnologia?

Não entregue uma lista técnica para eles lerem sozinhos. Proponha 30 minutos juntos em um fim de semana tomando café: foque apenas no que tem maior impacto para eles (backup das fotos do celular, 2FA no e-mail e WhatsApp, limites do banco e o combinado de sempre confirmar pedidos de dinheiro por ligação).
