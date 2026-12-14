# Auditoria de permissões no Android e iPhone em 20 minutos

**Resposta direta:** Uma auditoria de permissões no Android e no iPhone em 20 minutos consiste em quatro etapas rápidas: desinstalar aplicativos sem uso nos últimos 90 dias (5 minutos), revisar as cinco permissões de maior impacto (localização precisa, microfone, câmera, fotos e contatos) no gerenciador de privacidade do sistema (8 minutos), cortar acessos silenciosos como leitura de área de transferência, Bluetooth para rastreamento próximo, execução em segundo plano e notificações de acesso (4 minutos) e conferir apps com privilégios especiais como Acessibilidade, VPN ou perfis de gerenciamento (3 minutos).

Ao longo de um ano, instalamos dezenas de aplicativos para uma única ocasião: pagar estacionamento, ler um cardápio, rastrear uma encomenda ou testar um filtro de foto. Na pressa do primeiro uso, quase todo mundo toca em "Permitir" sem ler. Meses depois, aplicativos esquecidos continuam coletando localização aproximada, lendo redes próximas ou rodando em segundo plano. A boa notícia é que você não precisa formatar o celular nem viver sem conforto: vinte minutos bem organizados reduzem drasticamente a superfície de exposição do seu aparelho.

## Pontos-chave

1. Antes de ajustar permissões uma a uma, remova os aplicativos que você não abre há meses: o aplicativo mais seguro é o que não está instalado.
2. Concentre sua energia primeiro nas cinco permissões sensíveis: Localização, Câmera, Microfone, Fotos/Arquivos e Contatos.
3. No Android e no iPhone, prefira "Durante o uso do app" ou "Perguntar sempre" em vez de "Permitir o tempo todo", reservando localização contínua apenas para pouquíssimos serviços essenciais.
4. No Android, revise sempre a seção de Acesso Especial (Acessibilidade, Acesso a notificações e Administrador do dispositivo), onde moram os maiores riscos de abuso e golpes.

## Passo 1 (5 minutos): faxina de aplicativos esquecidos

Não perca tempo configurando privacidade de um app de farmácia ou loja que você usou uma vez no ano passado.

- **No Android:** abra a Play Store > toque na sua foto > **Gerenciar apps e dispositivos** > **Gerenciar** > ordene por **Menos usados**. Desinstale tudo o que não faz falta no dia a dia.
- **No iPhone (iOS):** abra **Ajustes > Geral > Armazenamento do iPhone**. A lista mostra a data do último uso de cada app. Apague aplicativos parados há meses e mantenha apenas o que realmente usa.

Além de reduzir coleta de dados e telemetria, essa limpeza libera armazenamento e melhora a autonomia de bateria. Se você guarda fotos ou conversas importantes em algum app antes de remover, garanta que o [backup do celular](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o) está em dia.

## Passo 2 (8 minutos): as cinco permissões mais sensíveis

Tanto o Android quanto o iOS reúnem todas as permissões por categoria em um único painel. Revisar por categoria (e não app por app) é muito mais rápido.

- **Android:** **Configurações > Privacidade > Gerenciador de permissões** (em aparelhos Samsung, **Segurança e privacidade > Gerenciador de permissões**).
- **iPhone:** **Ajustes > Privacidade e Segurança**.

Passe pelas cinco categorias abaixo nesta ordem:

### 1. Localização
- Deixe em **Permitir o tempo todo** apenas apps que realmente dependem disso em segundo plano (como automação residencial por geofence ou compartilhamento familiar proposital).
- Para mapas, transporte por aplicativo e entrega de comida, use **Apenas durante o uso do app**.
- Desative a chave **Localização precisa** para apps de clima, notícias, compras e redes sociais: a localização aproximada (nível de cidade ou bairro) já basta para eles funcionarem.

### 2. Microfone e Câmera
- Retire o acesso de jogos, lanternas, leitores de PDF, calculadoras e apps de compras que não precisam gravar áudio ou vídeo.
- Em redes sociais ou apps de videochamada usados raramente, deixe em **Perguntar sempre** (Android) ou desative até precisar.

### 3. Fotos e Vídeos
- Em vez de liberar a galeria inteira, use a opção **Acesso limitado** (iPhone) ou **Selecionar fotos** (Android 14+), autorizando apenas as imagens específicas que você quer enviar naquele momento.
- Esse ajuste simples impede que um aplicativo de edição ou rede social varra capturas de tela com documentos, boletos ou códigos de recuperação.

### 4. Contatos
- Pergunte-se: este app precisa mesmo saber o nome e telefone de toda a minha família e colegas de trabalho?
- Mantenha acesso apenas em telefone, mensageiros principais (como WhatsApp e Signal) e backup oficial. Para ajustar também quem vê seus dados no mensageiro, veja [privacidade no WhatsApp](/pt/privacidade-no-whatsapp-foto-visto-por-ultimo-grupos-e-confirmacao).

### 5. Calendário e Saúde
- Revise rapidamente quem lê seus compromissos e dados biométricos. Apps de compras, jogos e redes sociais não têm motivo legítimo para ler sua agenda.

## Passo 3 (4 minutos): permissões silenciosas que passam despercebidas

Algumas permissões não assustam pelo nome, mas entregam muito sobre sua rotina ou abrem brechas em caso de golpe.

- **Dispositivos por perto / Bluetooth:** apps de varejo e redes sociais pedem acesso ao Bluetooth para identificar beacons em lojas físicas e cruzar localização. Deixe ativo apenas para fones, relógios, carro e dispositivos reais da sua casa.
- **Rastreamento entre apps (iPhone):** vá em **Ajustes > Privacidade e Segurança > Rastreamento** e desative **Permitir que apps solicitem rastreamento**.
- **ID de publicidade (Android):** vá em **Configurações > Privacidade > Anúncios** e toque em **Excluir código de publicidade**.
- **Colar de outros apps (iPhone):** em apps específicos que você desconfia, verifique se a permissão de colar da área de transferência está em **Perguntar** para evitar leitura silenciosa de senhas ou chaves Pix copiadas.
- **Notificações na tela bloqueada:** oculte o conteúdo sensível na tela bloqueada para que códigos de 2FA por SMS, avisos de banco e mensagens privadas não fiquem visíveis para quem pegar o aparelho. Isso complementa as medidas de [proteção da conta do banco no celular](/pt/proteja-a-conta-do-banco-limites-notificacoes-e-aparelho-confiavel).

## Passo 4 (3 minutos): privilégios especiais e sinais de alerta

Esta é a checagem de segurança mais importante da auditoria, especialmente no Android, onde aplicativos maliciosos tentam escalar privilégios para ler telas de banco ou interceptar SMS.

### No Android
Vá em **Configurações > Apps > Acesso especial** e verifique quatro itens:
1. **Acessibilidade:** nenhum app de lanterna, limpador de memória, jogo ou arquivo baixado fora da loja deve ter permissão de Acessibilidade. Só mantenha gerenciadores de senha confiáveis ou recursos reais de acessibilidade que você usa.
2. **Acesso a notificações:** confira quais apps conseguem ler todas as suas notificações (incluindo códigos de banco). Mantenha apenas seu relógio inteligente ou integrações legítimas conhecidas.
3. **Instalar apps desconhecidos:** deixe **Não permitido** para navegador, WhatsApp e gerenciador de arquivos no uso comum.
4. **Apps de administrador do dispositivo:** confira se há apenas o recurso oficial "Encontre Meu Dispositivo" ou gerenciamento corporativo autorizado.

### No iPhone
Vá em **Ajustes > Geral > VPN e Gerenciamento de Dispositivos**:
- Se o celular é pessoal, não deve existir nenhum **Perfil de Configuração** desconhecido instalado.
- Verifique se a lista de **VPN** contém apenas a VPN confiável que você escolheu usar (como WireGuard ou Tailscale para sua casa) e remova VPNs "gratuitas" antigas que coletam tráfego.

## Resumo da auditoria em 20 minutos

| Etapa | Tempo | Onde ir | Meta prática |
| --- | --- | --- | --- |
| 1. Faxina de apps | 5 min | Play Store / Armazenamento iOS | Remover apps sem uso há 90+ dias |
| 2. 5 permissões-chave | 8 min | Gerenciador de permissões | Cortar "Tempo todo" e liberar fotos sob demanda |
| 3. Coleta silenciosa | 4 min | Anúncios, Bluetooth, Rastreamento | Bloquear tracking e ocultar tela bloqueada |
| 4. Acesso especial | 3 min | Acesso especial / Perfis e VPN | Zero apps suspeitos em Acessibilidade ou perfis |

## Como manter o celular limpo sem repetir tudo toda semana

Você não precisa fazer essa auditoria todo domingo. Repetir o processo **duas vezes por ano** (ou sempre que notar bateria caindo rápido demais) já mantém o aparelho enxuto. No dia a dia, crie o hábito de responder "Não permitir" primeiro quando um app novo pedir permissão: se um recurso realmente precisar da câmera ou da localização, o próprio app pedirá de novo no momento exato em que você tocar no botão correspondente.

E se quiser entender o que realmente protege contra ameaças no celular (e o que é apenas marketing), vale ler também [antivírus no Windows, Mac, Android e iPhone: o que ainda é necessário](/pt/antivirus-no-windows-mac-android-e-iphone-o-que-ainda-e-necessario).

## Perguntas frequentes

### Se eu revogar uma permissão, o aplicativo vai quebrar ou apagar meus dados?

Não. Revogar localização, câmera, microfone ou contatos não apaga sua conta nem seus arquivos. Na pior hipótese, quando você tentar usar uma função específica (como anexar uma foto ou pedir um carro), o aplicativo simplesmente exibirá um aviso pedindo para reativar aquela permissão.

### O recurso "Remover permissões de apps não usados" do Android resolve tudo sozinho?

Ele ajuda bastante, mas não substitui uma auditoria rápida. Esse recurso só revoga permissões automaticamente depois de meses sem abrir o aplicativo e não corrige excessos em apps que você abre com frequência (como uma loja online que tem acesso à localização precisa ou aos seus contatos).

### Preciso instalar um aplicativo de "privacidade" ou "otimizador" para auditar permissões?

Não. Os painéis nativos do Android e do iOS já oferecem controle completo e transparente sobre todas as permissões sem exigir acesso extra aos seus dados. Aliás, muitos apps gratuitos de "otimização" ou "limpeza de celular" são justamente os que mais exibem anúncios invasivos e coletam telemetria desnecessária.
