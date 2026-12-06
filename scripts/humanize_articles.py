from __future__ import annotations

import json
import re
import unicodedata
from datetime import date, datetime
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

WORKBOOK_PATH = Path(r"C:\Users\ivonm\Downloads\calendario-posts-pratiguide.xlsx")
TODAY = "2026-12-06"

SOURCES: dict[str, list[dict[str, str]]] = {
    "Homelab / Self-hosting / NAS": [
        {"title": "Documentação oficial do Docker Engine", "url": "https://docs.docker.com/engine/", "publisher": "Docker Docs"},
        {"title": "Volumes Docker: backup, restauração e migração", "url": "https://docs.docker.com/engine/storage/volumes/", "publisher": "Docker Docs"},
        {"title": "Segurança e firewall no Ubuntu Server", "url": "https://ubuntu.com/server/docs/how-to/security/firewalls/", "publisher": "Ubuntu Server Documentation"},
    ],
    "Automação Residencial Local (sem nuvem)": [
        {"title": "Guias oficiais de instalação do Home Assistant", "url": "https://www.home-assistant.io/installation/", "publisher": "Home Assistant"},
        {"title": "Integração Zigbee Home Automation (ZHA)", "url": "https://www.home-assistant.io/integrations/zha/", "publisher": "Home Assistant"},
        {"title": "Especificações abertas Matter e Zigbee", "url": "https://csa-iot.org/", "publisher": "Connectivity Standards Alliance"},
    ],
    "Segurança Digital Prática": [
        {"title": "Cartilha de Segurança para Internet: dicas rápidas", "url": "https://cartilha.cert.br/dicas-rapidas/", "publisher": "CERT.br"},
        {"title": "Fascículo de Autenticação em duas etapas e senhas", "url": "https://cartilha.cert.br/fasciculos/autenticacao/fasciculo-autenticacao.pdf", "publisher": "CERT.br"},
        {"title": "Fascículo de Backup e recuperação de dados", "url": "https://cartilha.cert.br/fasciculos/backup/fasciculo-backup.pdf", "publisher": "CERT.br"},
    ],
    "Genealogia / História da Família": [
        {"title": "Pesquisa genealógica no Brasil", "url": "https://www.familysearch.org/pt/brasil/", "publisher": "FamilySearch"},
        {"title": "Guia de Registros Civis do Brasil", "url": "https://www.familysearch.org/pt/blog/registros-civis-do-brasil", "publisher": "FamilySearch"},
        {"title": "Consulta ao acervo do Arquivo Nacional", "url": "https://consulta.an.gov.br/", "publisher": "Arquivo Nacional"},
    ],
    "Reparo Doméstico / Manutenção da Casa": [
        {"title": "Orientações para evitar acidentes elétricos em casa", "url": "https://www.gov.br/mme/pt-br/assuntos/noticias/julho-26/saiba-como-evitar-acidentes-eletricos-dentro-de-casa", "publisher": "Ministério de Minas e Energia"},
        {"title": "Prevenção de acidentes em ambientes domésticos", "url": "https://www.ba.gov.br/bombeiros/ambientes-domesticos", "publisher": "Corpo de Bombeiros"},
        {"title": "Norma Regulamentadora NR-10 (segurança em eletricidade)", "url": "https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-10-nr-10", "publisher": "Ministério do Trabalho e Emprego"},
    ],
    "Meliponicultura / Abelhas sem Ferrão": [
        {"title": "Meliponicultura: 500 perguntas e 500 respostas", "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf", "publisher": "Embrapa"},
        {"title": "Manejo de colônias de abelhas sem ferrão", "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102", "publisher": "Embrapa"},
        {"title": "Criação racional de abelhas sem ferrão", "url": "https://www.embrapa.br/busca-de-publicacoes/-/publicacao/409474/meliponicultura-criacao-de-abelhas-sem-ferrao", "publisher": "Embrapa"},
    ],
}


def clean_inline(text: str) -> str:
    value = text.replace(" — ", ": ").replace("—", ", ")
    return re.sub(r"[ \t]+", " ", value)


def no_emdash(text: str) -> str:
    return clean_inline(text).strip()


def strip_accents(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c))


def norm(text: str) -> str:
    return strip_accents(text).lower()


def wc(text: str) -> int:
    return len(re.findall(r"\S+", text.strip()))


def cap_first(text: str) -> str:
    text = text.strip()
    if not text:
        return text
    # Fix odd spreadsheet casing like "nAS caseiro", "rAID", "home Assistant"
    fixes = {
        "nAS": "NAS",
        "rAID": "RAID",
        "trueNAS": "TrueNAS",
        "proxmox": "Proxmox",
        "home Assistant": "Home Assistant",
        "zigbee": "Zigbee",
        "wi-Fi": "Wi-Fi",
        "immich": "Immich",
        "jellyfin": "Jellyfin",
        "nextcloud": "Nextcloud",
        "docker": "Docker",
        "pi-hole": "Pi-hole",
        "vaultwarden": "Vaultwarden",
    }
    for wrong, right in fixes.items():
        if text.startswith(wrong):
            text = right + text[len(wrong):]
    return text[0].upper() + text[1:]


def clean_topic(keyword: str, title: str) -> str:
    kw = cap_first(no_emdash(keyword))
    if len(kw) < 4:
        return no_emdash(title)
    return kw


def parse_internal_link(cell: str) -> tuple[str, str]:
    matches = re.findall(r"/pt/[a-z0-9-]+", cell)
    url = matches[-1] if matches else "/pt/busca"
    label = no_emdash(cell.split(" — ", 1)[0].split(" (este artigo", 1)[0].strip())
    return label, url


# 24 distinct domain profiles written in PratiGuide Tom de Voz (70% authority / 30% human, zero em-dash, concrete bench details)
SUBTOPIC_PROFILES: dict[str, dict[str, Any]] = {
    "homelab_media": {
        "direct_tpl": (
            "{topic} funciona melhor quando você separa o servidor de aplicação, o banco de dados e o armazenamento das mídias em volumes próprios no Docker. "
            "Comece com uma biblioteca pequena, confira o espaço em disco e valide o backup das fotos e vídeos antes de migrar todo o acervo da família."
        ),
        "takeaways": [
            "Separe a pasta de arquivos originais do banco de dados para facilitar backups e migrações futuras.",
            "Valide a restauração de um álbum ou vídeo de teste antes de cancelar qualquer assinatura de nuvem.",
            "Avalie uso de CPU e transcodificação no seu hardware atual antes de comprar placa dedicada.",
            "Mantenha o acesso restrito à rede local ou VPN privada, evitando expor o painel sem proteção.",
        ],
        "speakable_tpl": (
            "Para configurar {topic_lower} em casa, use Docker com volumes separados para mídia e banco de dados. "
            "Comece com uma pasta de teste, confira o consumo de disco e valide a restauração do backup antes de mover seus arquivos definitivos."
        ),
        "h2s": [
            ("O que {topic_lower} resolve em casa sem depender da nuvem?", [
                "Quem decide rodar {topic_lower} em servidor doméstico busca duas coisas concretas: controlar onde ficam os arquivos da família e encerrar a dependência de planos mensais que mudam de preço ou limite. No caso de fotos, vídeos e documentos pessoais, manter a cópia principal na sua rede interna reduz o tempo de envio no Wi-Fi de casa e garante acesso mesmo sem internet.",
                "Antes de subir o serviço, vale alinhar expectativa com realidade. Hospedar sua própria mídia entrega privacidade e autonomia, mas transfere para você a responsabilidade de atualizar contêineres, monitorar saúde dos discos e manter cópias de segurança. Se um HD falha sem backup externo, o servidor caseiro não recupera lembranças perdidas sozinho.",
                "Na prática, o melhor começo é tratar a primeira semana como bancada de teste. Suba a instância com poucas dezenas de arquivos, teste o aplicativo no celular dentro do Wi-Fi doméstico e meça quanto espaço os metadados e miniaturas consomem no seu disco. Esse cuidado evita surpresas quando você importar anos de arquivos acumulados.",
            ]),
            ("Qual estrutura de pastas e volumes evita dor de cabeça em {topic_lower}?", [
                "O erro mais frequente em instalações domésticas de {topic_lower} é misturar sistema, banco de dados e biblioteca de arquivos no mesmo disco pequeno. Quando as miniaturas e caches crescem, o sistema operacional fica sem espaço e o contêiner trava. Separar a pasta de mídia em um volume dedicado simplifica tanto a leitura quanto as cópias de segurança.",
                "Use um arquivo compose.yml versionado em uma pasta limpa, como /srv/homelab, definindo explicitamente caminhos de banco de dados, biblioteca e cache. Nunca use a tag latest sem ler as notas de versão antes de atualizar, pois projetos ativos de mídia e fotos costumam trazer mudanças de schema de banco entre versões principais.",
                "Verifique também se o hardware atende o uso real da casa. Mini PCs com decodificação por hardware lidam melhor com vídeos pesados e geração de miniaturas do que placas muito antigas. Caso precise estimar o espaço útil dos discos antes de expandir o servidor, use nossa calculadora gratuita de NAS e RAID no portal.",
            ]),
            ("Como validar backup, restauração e acesso remoto com segurança?", [
                "Nenhum serviço de fotos ou mídia pessoal está pronto até passar por um teste real de restauração. Copie o dump do banco de dados e a pasta de arquivos originais para um disco externo separado, suba uma pasta de validação e confirme se os arquivos abrem íntegros. Backup que nunca foi restaurado é apenas uma hipótese otimista.",
                "Para acessar {topic_lower} fora de casa pelo celular, prefira uma VPN privada ligada ao seu roteador ou servidor em vez de abrir portas aleatórias na internet. Se você realmente precisar de acesso público por domínio próprio, use proxy reverso com HTTPS, autenticação forte e limites de tentativa de login, conferindo sempre a documentação oficial do projeto.",
            ]),
        ],
        "steps": [
            ("Separar disco e pastas", "Crie pastas distintas para configuração, banco de dados e arquivos originais no volume principal de armazenamento."),
            ("Subir serviço com compose.yml", "Fixe a versão da imagem no arquivo Compose, suba o contêiner na rede local e confira os logs iniciais sem erros."),
            ("Importar amostra pequena", "Envie primeiro um conjunto pequeno de fotos ou vídeos de teste para validar miniaturas, busca e aplicativo móvel."),
            ("Testar backup e restauração", "Copie banco e arquivos para mídia externa, restaure um item de teste e só então traga o acervo completo."),
        ],
        "faqs": [
            ("O que preciso antes de instalar {topic_lower}?", "Você precisa de um computador ou mini PC cabeado ao roteador, Docker instalado, espaço livre com folga para arquivos e miniaturas e um disco externo separado para backup. Antes de importar toda a biblioteca, leia os requisitos de versão e banco de dados na documentação oficial do projeto."),
            ("Qual é o erro mais comum ao hospedar {topic_lower} em casa?", "O erro mais comum é importar toda a biblioteca de fotos ou vídeos no primeiro dia, apagar a cópia antiga e descobrir depois que o disco encheu ou que uma atualização quebrou o banco de dados. Comece com uma amostra pequena, fixe versões e teste a restauração primeiro."),
            ("Como saber se a instalação está pronta para uso da família?", "A instalação está pronta quando o aplicativo sincroniza arquivos na rede local sem erros, o serviço volta sozinho após reiniciar o computador e você já conseguiu restaurar tanto um arquivo original quanto o backup do banco de dados em um teste controlado."),
            ("Quando vale manter uma cópia na nuvem junto com o servidor local?", "Mantenha uma cópia criptografada fora de casa sempre que o acervo for insubstituível, como fotos de família e documentos antigos. O servidor local protege contra falhas de nuvem e mensalidades, enquanto a cópia externa protege contra incêndio, roubo ou pane elétrica no equipamento."),
        ],
    },
    "homelab_nas": {
        "direct_tpl": (
            "{topic} protege seus arquivos quando você separa disponibilidade de backup real. "
            "Escolha o nível de RAID conforme a quantidade de discos e a tolerância a falhas, calcule a capacidade útil antes da compra e mantenha sempre uma cópia independente fora do servidor doméstico."
        ),
        "takeaways": [
            "RAID aumenta disponibilidade contra falha de disco, mas não protege contra exclusão acidental ou ransomware.",
            "A capacidade útil real em TiB é sempre menor do que a soma nominal dos discos comprados.",
            "Discos CMR entregam reconstrução mais estável em arranjos RAID do que modelos SMR de entrada.",
            "Combine o NAS com a regra de backup 3-2-1 e teste a restauração antes de confiar no arranjo.",
        ],
        "speakable_tpl": (
            "Ao planejar {topic_lower}, lembre que RAID mantém o servidor no ar se um disco falhar, mas não substitui backup. "
            "Calcule o espaço útil antes de comprar os discos, confira se o modelo é adequado para NAS e mantenha uma cópia fora de casa."
        ),
        "h2s": [
            ("Como funciona {topic_lower} sem confundir redundância com backup?", [
                "Quase todo iniciante em armazenamento doméstico tropeça na mesma confusão ao pesquisar sobre {topic_lower}: acreditar que espelhar discos elimina a necessidade de backup. Se você apagar uma pasta importante por engano ou sofrer um ataque de ransomware, o arranjo RAID replica o estrago para todos os discos no mesmo segundo.",
                "O papel real do NAS com redundância é evitar parada imediata quando um HD apresenta falha mecânica. Com RAID 1, 5, 6 ou 10, você substitui o disco defeituoso e o sistema reconstrói os dados. Já o backup garante histórico e isolamento físico, permitindo recuperar arquivos de semanas atrás mesmo se o equipamento inteiro pifar.",
                "Antes de decidir quantas baias e qual tamanho de disco comprar, faça a conta real de crescimento para os próximos três anos. Somar fotos da família, backups de computadores e serviços do homelab costuma ocupar espaço muito mais depressa do que parece na primeira estimativa.",
            ]),
            ("Quais critérios técnicos definem um arranjo confiável em {topic_lower}?", [
                "O primeiro critério é o tipo de gravação do disco. Em arranjos de paridade ou espelho, discos CMR lidam muito melhor com reconstruções longas do que discos SMR, que podem derrubar drasticamente a velocidade durante um rebuild. Confira sempre a ficha técnica do fabricante na data da compra, pois códigos de modelos mudam com frequência.",
                "O segundo critério é o equilíbrio entre espaço útil e risco durante a reconstrução. Em discos grandes, reconstruir um RAID 5 leva muitas horas de leitura intensa em todos os discos restantes. Para volumes acima de quatro baias com arquivos críticos, RAID 6 ou espelhos em RAID 10 reduzem o risco de uma segunda falha no meio do processo.",
                "O terceiro ponto é energia estável e monitoramento SMART. Um desligamento brusco durante gravação pode corromper metadados do sistema de arquivos. Agendar testes SMART periódicos e alertas de temperatura avisa semanas antes de um disco parar definitivamente.",
            ]),
            ("Como aplicar backup 3-2-1 e validar a recuperação na prática?", [
                "A regra 3-2-1 traduz segurança de dados em um desenho simples: mantenha três cópias dos dados importantes, em duas mídias diferentes, com pelo menos uma cópia fora de casa. No cenário doméstico, isso significa os arquivos originais no computador ou NAS, uma cópia em HD externo desconectado da rede e uma cópia criptografada na casa de um familiar ou nuvem de arquivamento.",
                "Agende um teste trimestral de restauração escolhendo uma pasta real e recuperando o conteúdo em um diretório temporário. Esse hábito leva menos de quinze minutos e evita a pior descoberta possível: perceber que o backup estava corrompido ou sem a chave de descriptografia justamente no dia em que o disco parou.",
            ]),
        ],
        "steps": [
            ("Calcular capacidade útil", "Defina quantos discos e qual nível de RAID cabem no seu orçamento usando a calculadora de NAS e RAID do portal."),
            ("Conferir especificações dos discos", "Verifique na ficha do fabricante se os discos são CMR e compatíveis com operação contínua."),
            ("Ativar monitoramento SMART", "Configure alertas automáticos de setores defeituosos, temperatura e uso acima de 80% do volume."),
            ("Implementar e testar backup externo", "Crie uma cópia fora do NAS e valide a restauração de arquivos antes de apagar dados de origem."),
        ],
        "faqs": [
            ("Posso misturar discos de tamanhos diferentes em {topic_lower}?", "Em arranjos RAID tradicionais, todos os discos são nivelados pela capacidade do menor HD instalado, desperdiçando o espaço excedente. Alguns sistemas modernos oferecem arranjos híbridos, mas vale simular a perda de espaço antes de comprar."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é confiar apenas no RAID e deixar de fazer backup externo, ou usar discos SMR em arranjos que exigem rebuild pesado. Outro descuido frequente é ignorar avisos de saúde SMART até o disco travar de vez."),
            ("Como saber se meu NAS está realmente protegido?", "Seu armazenamento está protegido quando os testes SMART rodam em dia, há folga de pelo menos 20% no volume e você já testou restaurar arquivos reais a partir da cópia externa em outro computador."),
            ("Quando vale comprar um NAS pronto em vez de montar em um PC antigo?", "O NAS pronto vale mais quando você quer baixo consumo, tamanho compacto e sistema gerenciado sem perder fins de semana ajustando hardware. Montar em um PC antigo compensa quando você já tem a máquina e quer flexibilidade de expansão e aprendizado."),
        ],
    },
    "homelab_containers": {
        "direct_tpl": (
            "{topic} fica previsível e fácil de manter quando você isola cada serviço em seu próprio contêiner ou máquina virtual, documenta a configuração em texto e separa dados persistentes do sistema. "
            "Suba um serviço útil por vez, valide logs e backup e só avance depois que a reinicialização automática estiver confirmada."
        ),
        "takeaways": [
            "Isolar serviços em contêineres ou VMs evita que uma atualização quebre todo o servidor de casa.",
            "Guardar arquivos compose.yml e anotações de portas transforma configuração em documentação viva.",
            "Subir um único serviço por semana reduz falhas acumuladas e facilita o diagnóstico.",
            "Snapshots e backups antes de atualizar permitem voltar ao estado anterior em poucos minutos.",
        ],
        "speakable_tpl": (
            "Para trabalhar com {topic_lower} sem complicar o servidor de casa, isole cada serviço em seu próprio contêiner ou VM. "
            "Mantenha a configuração documentada em arquivo de texto, faça backup antes de atualizar e teste sempre um serviço por vez."
        ),
        "h2s": [
            ("Por que isolar serviços muda tudo em {topic_lower}?", [
                "Instalar dezenas de programas diretamente no sistema operacional principal parece mais rápido no primeiro dia, mas cobra caro na primeira atualização de biblioteca. Quando um pacote entra em conflito com outro, você perde horas descobrindo qual serviço parou. Em {topic_lower}, o isolamento limpa essa bagunça desde a raiz.",
                "Com contêineres ou máquinas virtuais, cada aplicação recebe suas próprias dependências, portas mapeadas e pastas de dados. Se você testar um serviço novo e decidir não usar mais, basta derrubar a pilha e remover o volume, deixando o sistema base intacto e leve.",
                "Essa separação também facilita migrar o homelab para um equipamento mais econômico no futuro. Em vez de reconfigurar tudo à mão, você leva os arquivos de definição e os volumes de dados para a máquina nova com muito menos atrito.",
            ]),
            ("Como organizar pastas, portas e atualizações sem virar refém do lab?", [
                "Crie uma convenção simples desde o primeiro serviço: uma pasta por aplicação contendo o arquivo de configuração, um registro de variáveis de ambiente fora de repositórios públicos e um volume dedicado aos dados. Anote em uma tabela curta o endereço local, a porta e a data da última atualização.",
                "Evite atualizar todos os serviços ao mesmo tempo de forma cega. Leia o registro de mudanças da nova versão, gere um backup ou snapshot do estado atual e atualize um serviço por vez. Se algo quebrar na interface ou nos logs, você reverte exatamente aquela mudança sem derrubar o restante da casa.",
            ]),
            ("Quais cuidados de segurança e rede não podem ficar para depois?", [
                "Deixe cada painel administrativo acessível apenas na rede interna enquanto você aprende a operar o ambiente. Evite usar senhas padrão de documentação ou contas sem autenticação em duas etapas em serviços sensíveis como cofres de senhas e painéis de virtualização.",
                "Sempre verifique os logs após reiniciar o servidor completo. Um erro clássico é configurar tudo manualmente na sessão atual e descobrir semanas depois, numa queda de luz, que o serviço não estava marcado para iniciar sozinho no boot.",
            ]),
        ],
        "steps": [
            ("Preparar sistema base limpo", "Atualize o sistema operacional, fixe o IP local no roteador e ative acesso seguro por chave SSH."),
            ("Criar estrutura de pastas por serviço", "Organize um diretório dedicado para o arquivo de definição e os volumes persistentes de dados."),
            ("Subir e validar em rede interna", "Inicie o serviço apenas localmente, troque credenciais padrão e confira os logs em busca de alertas."),
            ("Testar reinicialização e backup", "Reinicie o host para confirmar subida automática e valide uma restauração de backup em pasta de teste."),
        ],
        "faqs": [
            ("Preciso saber programar para usar {topic_lower}?", "Não. Você precisa ler a documentação oficial com calma, entender caminhos de pastas, portas de rede e editar arquivos de texto simples como YAML. Programação pode ajudar em automações avançadas no futuro, mas não é pré-requisito para começar."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é subir cinco serviços na mesma noite sem documentar portas nem configurar backup, usando senhas repetidas e deixando tudo sem política de reinicialização automática."),
            ("Como saber se a configuração está estável?", "Ela está estável quando o serviço volta automaticamente após reiniciar o equipamento, o uso de memória e disco permanece previsível ao longo de uma semana e o backup foi testado em restauração real."),
            ("Quando vale usar máquina virtual completa em vez de contêiner?", "Use máquina virtual quando precisar isolar sistemas operacionais diferentes, testar kernels distintos ou rodar appliances prontos como o Home Assistant OS. Para serviços leves de rede, mídia e arquivos, contêineres consomem menos memória."),
        ],
    },
    "homelab_infra": {
        "direct_tpl": (
            "{topic} pede decisão guiada por uso real, consumo elétrico e facilidade de manutenção, não por hardware exagerado. "
            "Meça quantos serviços rodam juntos, ligue o equipamento por cabo Ethernet e priorize silêncio, eficiência energética e acesso remoto seguro por VPN."
        ),
        "takeaways": [
            "Um servidor ligado 24 horas cobra em energia todo mês; medir watts em repouso evita sustos na conta.",
            "Cabo Ethernet entre servidor e roteador entrega estabilidade muito superior ao Wi-Fi doméstico.",
            "Acesso remoto via VPN privada reduz exposição em comparação a abrir portas no roteador.",
            "Documentar IPs fixos, cabos e plano de energia economiza horas em quedas de luz.",
        ],
        "speakable_tpl": (
            "Ao planejar {topic_lower}, olhe primeiro para consumo em watts, cabeamento por cabo e acesso remoto seguro via VPN. "
            "Hardware modesto e econômico ligado por cabo costuma atender melhor uma casa do que servidores barulhentos e caros."
        ),
        "h2s": [
            ("Como dimensionar {topic_lower} sem gastar à toa?", [
                "Uma armadilha comum no homelab é comprar hardware empresarial usado antes de saber o que vai rodar nele. Servidores de rack antigos consomem muita energia em repouso, fazem barulho constante e esquentam o escritório. Para a maioria das residências, um mini PC econômico ou um computador reaproveitado com SSD resolve muito melhor.",
                "Antes de investir em upgrade de rede ou máquina nova, meça o gargalo real. Acompanhe uso de CPU, memória RAM e taxa de transferência durante uma semana de uso normal. Em muitos casos, trocar um cabo antigo ou organizar o armazenamento traz mais ganho do que comprar outro computador.",
                "Coloque o consumo elétrico na conta desde o início. Multiplique a potência média em watts por 720 horas mensais e pela tarifa da sua distribuidora para saber o custo recorrente real, conferindo sempre sua conta de luz atualizada.",
            ]),
            ("Por que rede cabeada e VPN são a base da confiabilidade?", [
                "Servidores domésticos sofrem quando dependem de Wi-Fi sujeito a interferência de vizinhos e oscilações de sinal. Um cabo de rede bem crimpado ligado ao roteador ou switch gigabit elimina quedas aleatórias e estabiliza backups e streaming interno.",
                "Para alcançar seus serviços da rua, evite redirecionar portas administrativas direto no roteador. Montar uma VPN privada permite acessar a rede de casa com criptografia forte, inclusive em conexões residenciais atrás de CGNAT quando se usam soluções de malha adequadas.",
            ]),
            ("Como proteger o equipamento contra quedas de energia e falhas silenciosas?", [
                "Quedas rápidas de luz corrompem bancos de dados e sistemas de arquivos que estavam gravando no instante do corte. Um nobreak dimensionado para a carga real do servidor e do roteador permite executar desligamento automático limpo antes da bateria acabar.",
                "Combine proteção elétrica com alertas simples de monitoramento. Saber que o disco passou de 80% de ocupação ou que um serviço parou de responder evita descobrir o problema dias depois.",
            ]),
        ],
        "steps": [
            ("Mapear uso e consumo atual", "Liste os serviços ativos, estime RAM e disco necessários e confira o consumo elétrico do equipamento."),
            ("Padronizar cabeamento e IP fixo", "Ligue o servidor por cabo Ethernet ao roteador e crie reserva fixa no DHCP."),
            ("Configurar acesso seguro", "Substitua portas abertas por VPN privada e mantenha firewall local ativo apenas para o necessário."),
            ("Validar energia e recuperação", "Simule reinicialização completa e anote o mapa de IPs, cabos e procedimentos em documento local."),
        ],
        "faqs": [
            ("Um notebook velho serve para {topic_lower}?", "Serve muito bem para começar. Ele consome pouca energia e já possui bateria interna que ajuda em quedas breves. Apenas configure o sistema para não suspender ao fechar a tampa, cuide da ventilação e ligue por cabo Ethernet."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é comprar hardware superdimensionado ou caro antes de testar o uso real no equipamento que você já tem, ignorando barulho, calor e gasto mensal de energia elétrica."),
            ("Como saber se preciso fazer upgrade de rede ou hardware?", "Faça upgrade apenas quando medições reais mostrarem gargalo recorrente, como RAM acima de 85% o tempo todo, transferências lentas limitadas pela placa de rede ou travamentos em tarefas diárias."),
            ("Quando vale adicionar um nobreak ao homelab?", "Vale adicionar um nobreak assim que o servidor passar a guardar arquivos importantes da família ou rodar automação essencial da casa, especialmente em regiões com oscilações frequentes de energia."),
        ],
    },
    "smarthome_protocols": {
        "direct_tpl": (
            "{topic} garante resposta rápida e funcionamento sem internet quando você escolhe protocolos locais abertos como Zigbee, Thread, Matter ou Z-Wave e planeja os canais de rádio longe do Wi-Fi. "
            "Use um coordenador cabeado ou com cabo extensor USB 2.0 e valide cada dispositivo com o cabo de internet desconectado."
        ),
        "takeaways": [
            "Zigbee e Thread compartilham 2,4 GHz com o Wi-Fi; separar canais evita quedas de sensores.",
            "Use cabo extensor USB 2.0 no coordenador para afastá-lo de interferência de portas USB 3.0.",
            "Matter sobre Thread exige IPv6 local ativo na LAN e um Thread Border Router compatível.",
            "Dispositivos ligados na rede elétrica com fio neutro costumam fortalecer a malha mesh local.",
        ],
        "speakable_tpl": (
            "Para acertar em {topic_lower}, prefira padrões locais como Zigbee, Thread, Matter ou Z-Wave. "
            "Separe o canal do rádio do Wi-Fi de 2,4 GHz, use cabo extensor USB no coordenador e teste tudo sem internet."
        ),
        "h2s": [
            ("Como escolher o protocolo certo em {topic_lower} sem travar sua casa?", [
                "Misturar vários hubs proprietários de marcas diferentes cria uma casa cheia de aplicativos que não conversam entre si e param quando a internet cai. Em {topic_lower}, escolher um padrão local aberto reduz latência e mantém o controle na sua própria rede.",
                "Zigbee se destaca hoje pelo catálogo amplo de sensores a bateria, interruptores e tomadas com resposta quase instantânea. Já Matter com Thread aposta em comunicação IP nativa (IPv6) para interoperabilidade entre marcas, desde que o roteador doméstico não bloqueie o tráfego IPv6 interno.",
                "O Z-Wave trabalha em faixa sub-GHz com excelente alcance através de paredes e menos conflito com o Wi-Fi, mas exige conferir a frequência homologada para a sua região e o custo local das peças antes de adotar como padrão principal.",
            ]),
            ("Como planejar canais e posicionamento para a rede mesh não cair?", [
                "O maior inimigo de uma rede Zigbee ou Thread instável não é o software, mas a interferência em 2,4 GHz. Fixe o Wi-Fi do roteador nos canais 1 ou 6 (largura de 20 MHz) e configure a rede Zigbee no canal 25 ou 20, evitando troca automática de canal.",
                "Se o coordenador for USB, nunca plugue direto ao lado de um SSD externo ou porta USB 3.0 sem um cabo extensor USB 2.0 de pelo menos 50 cm. Posicione tomadas ou interruptores com neutro no caminho entre o hub e os cômodos mais afastados para que funcionem como repetidores.",
            ]),
            ("Como confirmar compatibilidade local antes de comprar novos aparelhos?", [
                "Antes de fechar qualquer compra, consulte a lista oficial de compatibilidade do ZHA, Zigbee2MQTT ou Matter no Home Assistant. Nem todo aparelho anunciado como inteligente permite controle local sem conta do fabricante.",
                "Use também o Comparador Zigbee gratuito do PratiGuide para filtrar por alimentação e função, e teste sempre cada aparelho novo desligando o cabo WAN do roteador por alguns minutos.",
            ]),
        ],
        "steps": [
            ("Fixar canal do Wi-Fi 2,4 GHz", "Acesse o roteador, trave o Wi-Fi 2,4 GHz no canal 1 ou 6 e confirme IPv6 local se for usar Matter/Thread."),
            ("Posicionar coordenador sem ruído", "Ligue o coordenador com cabo extensor USB 2.0 ou via Ethernet PoE em ponto central da casa."),
            ("Fortalecer malha mesh", "Pareie primeiro dispositivos ligados na tomada ou com neutro antes de parear sensores a bateria distantes."),
            ("Testar operação offline", "Desconecte o link de internet do roteador e acione sensores e interruptores para comprovar resposta local."),
        ],
        "faqs": [
            ("Preciso trocar todos os aparelhos da casa para usar {topic_lower}?", "Não. Comece por um cômodo ou pelos dispositivos que você mais usa no dia a dia. Dispositivos Wi-Fi que oferecem controle local nativo podem conviver com Zigbee e Thread dentro do Home Assistant."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é deixar o Wi-Fi em canal automático disputando espectro com o Zigbee e ligar o dongle USB direto na porta USB 3.0 do servidor, gerando desconexões aleatórias."),
            ("Como saber se um dispositivo funciona como repetidor na malha?", "Em geral, dispositivos alimentados continuamente na rede elétrica (tomadas e interruptores com neutro) atuam como roteadores mesh, enquanto sensores a bateria e módulos sem neutro atuam como nós finais. Confirme sempre na ficha técnica do modelo."),
            ("Posso usar Zigbee e Thread no mesmo adaptador USB?", "Embora existam firmwares multiprotocolo, a documentação oficial do Home Assistant recomenda cautela. Usar um rádio dedicado para Zigbee e outro para Thread entrega diagnósticos mais simples e rede mais estável."),
        ],
    },
    "smarthome_lighting": {
        "direct_tpl": (
            "{topic} só melhora a rotina da casa quando preserva o interruptor físico da parede e evita luz acendendo ou apagando na hora errada. "
            "Escolha entre interruptor local, relé embutido ou lâmpada conforme o cômodo, configure tempos realistas e teste o acionamento manual sem internet."
        ),
        "takeaways": [
            "Preservar o botão físico da parede evita frustração para moradores e visitas quando o app não está por perto.",
            "Sensores de presença mmWave detectam pessoas paradas, enquanto sensores PIR detectam apenas movimento.",
            "Lâmpadas inteligentes desligadas no interruptor comum perdem energia e quebram a malha mesh.",
            "Defina condições de horário ou luminosidade para a luz não acender à toa durante o dia.",
        ],
        "speakable_tpl": (
            "Ao planejar {topic_lower}, mantenha sempre o botão físico funcionando na parede. "
            "Combine o tipo certo de interruptor ou sensor com condição de luminosidade e tempo adequado para a automação ajudar sem irritar quem mora na casa."
        ),
        "h2s": [
            ("Como escolher o caminho certo em {topic_lower} para o uso da família?", [
                "Automação de iluminação que irrita os moradores costuma ser desligada na primeira semana. O motivo quase sempre é o mesmo: alguém entra no banheiro ou fica lendo na sala e a luz apaga no meio do nada, ou uma visita aperta o interruptor da parede e nada responde.",
                "Para corredores, garagens e áreas de passagem rápida, um sensor de movimento PIR com temporizador bem ajustado funciona com custo baixo e bateria duradoura. Já para escritórios, salas e banheiros onde a pessoa fica parada, sensores de presença mmWave evitam falsos desligamentos.",
                "Na escolha entre interruptor inteligente e lâmpada smart, o interruptor (ou relé local atrás da tecla original) costuma vencer em áreas comuns porque mantém o gesto natural da parede. Lâmpadas inteligentes fazem mais sentido em abajures ou quando você realmente quer variar temperatura de cor à noite.",
            ]),
            ("Quais cuidados elétricos e de configuração evitam dor de cabeça?", [
                "Antes de comprar interruptores ou relés de embutir, verifique se a caixa 4x2 da parede possui fio neutro e espaço físico suficiente para acomodar o módulo sem esmagar cabos. Sempre desligue o disjuntor e teste ausência de tensão antes de abrir qualquer espelho. Em caso de dúvida elétrica, chame um eletricista habilitado.",
                "Na lógica do Home Assistant, use o modo restart nas automações de presença para que cada novo movimento renove o cronômetro, e adicione condição de pôr do sol ou sensor de lux para não desperdiçar energia durante o dia.",
            ]),
            ("Como testar a automação antes de replicar para o resto da casa?", [
                "Aplique a automação em um único cômodo e viva com ela por uma semana inteira. Observe se o tempo de desligamento incomoda alguém, se o atraso ao abrir a porta é imperceptível e se o botão manual continua respondendo mesmo com o servidor reiniciando.",
                "Anote os ajustes feitos no primeiro ambiente. Só depois que toda a família aprovar o comportamento real vale expandir o padrão para outros cômodos.",
            ]),
        ],
        "steps": [
            ("Avaliar uso do cômodo e caixa elétrica", "Defina se o local é passagem rápida ou permanência e verifique se há fio neutro na caixa com o disjuntor desligado."),
            ("Instalar hardware com controle local", "Pareie interruptor, módulo ou sensor via Zigbee, Thread ou Matter sem depender de conta externa."),
            ("Criar regra com condição de luz e restart", "Configure o acionamento apenas quando estiver escuro e renove o temporizador a cada detecção."),
            ("Validar uso manual e offline", "Teste o botão físico da parede e desconecte a internet para confirmar resposta imediata."),
        ],
        "faqs": [
            ("Lâmpada inteligente funciona atrás de interruptor comum?", "Só enquanto o interruptor ficar ligado. Se alguém desligar a tecla física, a lâmpada perde energia, some da automação e pode derrubar sensores ligados à malha Zigbee. Em áreas comuns, prefira interruptor inteligente ou módulo compatível."),
            ("Qual é a diferença prática entre sensor de movimento e de presença?", "O sensor de movimento (PIR) reage ao deslocamento térmico e funciona com bateria por meses, mas não percebe alguém parado lendo. O sensor de presença (mmWave) detecta micro-movimentos como respiração, geralmente usa alimentação na tomada e evita apagar a luz cedo."),
            ("Como evitar que a luz apague enquanto alguém ainda está no cômodo?", "Use modo restart na automação, aumente o tempo de espera para 3 a 5 minutos em áreas de permanência ou adote um sensor de presença mmWave ajustado para a área real do ambiente."),
            ("Quando devo chamar um eletricista nesta etapa?", "Chame um eletricista habilitado se não houver disjuntor identificado no quadro, se faltar fio neutro, se a fiação estiver ressecada ou se você não tiver segurança para trabalhar com instalações elétricas."),
        ],
    },
    "smarthome_climate": {
        "direct_tpl": (
            "{topic} entrega economia e conforto reais quando combina sensores locais confiáveis com limites claros de acionamento e controle manual de segurança. "
            "Meça consumo ou umidade antes de criar regras automáticas, configure travas contra falhas e valide tudo dentro da sua rede local."
        ),
        "takeaways": [
            "Medir consumo real por uma semana revela qual aparelho realmente pesa na conta de luz.",
            "Regras para clima, irrigação ou aquários precisam sempre de limite máximo de tempo ligado.",
            "Controle infravermelho local dispensa nuvem para integrar aparelhos antigos ao Home Assistant.",
            "Conferir corrente máxima (em amperes) de tomadas inteligentes evita superaquecimento e risco elétrico.",
        ],
        "speakable_tpl": (
            "Em {topic_lower}, comece medindo dados reais de consumo, temperatura ou umidade na rede local. "
            "Crie automações com travas de segurança contra acionamento contínuo e confira sempre a potência suportada pela tomada ou módulo."
        ),
        "h2s": [
            ("Como tirar resultado prático de {topic_lower} sem exagerar na complexidade?", [
                "Automatizar conforto, energia ou cuidados domésticos como clima, plantas e aquários funciona melhor quando a regra parte de uma medição concreta. Em vez de adivinhar quanto um aparelho consome ou quando o solo seca, o sensor local entrega números objetivos que guiam a decisão.",
                "Em tomadas com medição de energia, acompanhe o consumo por sete dias completos antes de mudar hábitos. Geladeiras, servidores, filtros e aquecedores têm ciclos diferentes ao longo da semana, e uma leitura isolada de dez minutos engana facilmente.",
                "Para aparelhos antigos controlados por controle remoto infravermelho, como ar-condicionado split, um emissor IR compatível com controle local permite enviar comandos de temperatura e desligamento sem trocar o equipamento e sem depender de servidores externos.",
            ]),
            ("Quais limites de segurança são obrigatórios em {topic_lower}?", [
                "Todo equipamento que lida com carga elétrica elevada, água ou seres vivos exige trava de segurança. Nunca ligue chuveiros, fornos, aquecedores ou ar-condicionado de alta corrente em tomadas inteligentes comuns de 10 A. Confira sempre a corrente nominal em amperes e a certificação do componente antes de ligar.",
                "Em irrigação automática ou controle de aquário, nunca confie apenas em um gatilho de ligar sem um desligamento máximo por tempo. Se um sensor de umidade desconectar no meio da rega, a trava por tempo impede vazamento ou excesso de água.",
            ]),
            ("Como validar leituras e manter o controle manual acessível?", [
                "Compare as leituras iniciais do sensor com um termômetro comum ou com o medidor conhecido da casa para detectar desvios grandes de calibração logo no primeiro dia.",
                "Garanta também que qualquer morador consiga ligar, desligar ou pausar a automação por um botão físico ou comando simples, sem precisar abrir código nem depender de internet ativa.",
            ]),
        ],
        "steps": [
            ("Conferir limite elétrico e físico", "Valide potência em watts, corrente em amperes e proteção contra umidade no manual do fabricante."),
            ("Coletar dados por 7 dias", "Registre leituras reais de consumo, temperatura ou umidade antes de ativar ações automáticas."),
            ("Configurar regra com trava de segurança", "Inclua limite máximo de tempo ligado e alerta local caso o sensor fique indisponível."),
            ("Testar falha e acionamento manual", "Simule desconexão da internet e verifique se a trava de segurança e o controle manual respondem."),
        ],
        "faqs": [
            ("Posso ligar ar-condicionado ou aquecedor em tomada inteligente comum?", "Não faça isso sem conferir a corrente máxima suportada pela tomada e o pico de partida do aparelho. Cargas pesadas exigem tomadas de 20 A ou contatores dimensionados por eletricista habilitado."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é criar automações sem limite máximo de tempo ligado nem alerta de sensor offline, ou ignorar a capacidade elétrica máxima do módulo utilizado."),
            ("Como saber se a automação trouxe economia ou melhoria real?", "Compare os registros coletados na semana anterior à automação com duas semanas depois, observando consumo em kWh, estabilidade de temperatura ou redução de intervenções manuais."),
            ("O que fazer se o sensor parar de enviar dados no meio da rotina?", "Configure uma condição de segurança no Home Assistant para interromper a ação e enviar aviso se a entidade ficar com estado unavailable por mais de alguns minutos."),
        ],
    },
    "smarthome_security": {
        "direct_tpl": (
            "{topic} aumenta a tranquilidade da casa quando alertas críticos rodam localmente e todo equipamento mantém um plano B físico. "
            "Configure sensores em pontos de risco real, proteja o servidor com backup e garanta que portas e acessos continuem abrindo mesmo sem bateria ou internet."
        ),
        "takeaways": [
            "Sensores de vazamento sob pias e máquinas evitam prejuízos altos com instalação simples.",
            "Fechaduras inteligentes precisam sempre de chave mecânica ou alimentação externa de emergência.",
            "Painéis e rotinas locais continuam funcionando dentro de casa mesmo quando o provedor cai.",
            "Acesso remoto ao Home Assistant deve usar VPN privada, nunca porta 8123 aberta sem proteção.",
        ],
        "speakable_tpl": (
            "Para aplicar {topic_lower} com segurança, combine sensores locais confiáveis com um plano B físico. "
            "Teste alertas de vazamento, abertura ou acesso sem internet e mantenha o painel remoto protegido por VPN."
        ),
        "h2s": [
            ("Como {topic_lower} protege a rotina sem criar novos riscos?", [
                "Colocar sensores e controles locais em pontos críticos da casa resolve problemas antes que virem prejuízo. Um pequeno sensor de vazamento embaixo da pia da cozinha ou atrás da máquina de lavar dispara um alerta imediato na primeira poça, muito antes da água atingir móveis ou o apartamento de baixo.",
                "Da mesma forma, sensores de porta e janela servem para muito além de alarme: eles avisam se o portão ficou aberto ao anoitecer, pausam o ar-condicionado quando a janela abre ou acendem a luz da despensa automaticamente.",
                "O segredo é manter o processamento dessas regras dentro da rede local. Um alerta de vazamento ou acesso não deveria falhar só porque a operadora de internet entrou em manutenção.",
            ]),
            ("Por que o plano B físico é inegociável em {topic_lower}?", [
                "Qualquer dispositivo eletrônico pode ficar sem bateria ou travar em uma atualização. Por isso, em fechaduras inteligentes, exija sempre cilindro de chave mecânica acessível ou entrada externa de bateria de emergência, além de alertas antecipados quando a pilha cair abaixo de 25%.",
                "Em painéis de parede e automações de segurança, mantenha botões físicos e procedimentos claros para que qualquer pessoa da casa saiba destravar, silenciar ou operar o básico sem celular.",
            ]),
            ("Como revisar privacidade, backup e manutenção do sistema local?", [
                "Faça backup automático do Home Assistant antes de cada atualização mensal e guarde uma cópia fora do servidor. Assim, uma falha no armazenamento não obriga você a parear todos os sensores da casa do zero.",
                "Revise semestralmente o nível de bateria de todos os sensores críticos e faça um teste físico real encostando um pano úmido no sensor de vazamento ou abrindo a porta monitorada com a internet desconectada.",
            ]),
        ],
        "steps": [
            ("Mapear pontos críticos", "Liste os locais de maior impacto prático, como pias, portas externas e áreas de circulação."),
            ("Validar plano B físico", "Confirme chave reserva, troca fácil de pilhas e alerta automático de bateria baixa."),
            ("Configurar alertas locais", "Crie notificações claras indicando exatamente qual cômodo e sensor dispararam."),
            ("Testar sem internet", "Desconecte o cabo WAN e dispare cada sensor manualmente para confirmar a resposta."),
        ],
        "faqs": [
            ("Fechadura inteligente sem nuvem funciona se acabar a luz e a internet?", "Sim, porque a fechadura usa pilhas próprias e se comunica localmente. Ainda assim, escolha um modelo com chave mecânica física e entrada externa de emergência para bateria descarregada."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é instalar sensores de segurança ou vazamento e nunca testar a bateria nem o disparo real meses depois, descobrindo uma pilha gasta só quando acontece um incidente."),
            ("Posso receber alertas no celular fora de casa mantendo a automação local?", "Pode. A lógica roda 100% na sua casa e o envio da notificação para a rua usa a internet quando ela está disponível. Mesmo se a internet cair, sirenes locais, luzes e registros internos seguem funcionando."),
            ("Com que frequência devo testar sensores de vazamento e bateria?", "Crie um lembrete automático para bateria abaixo de 25% e faça um teste físico rápido a cada seis meses em cada sensor crítico."),
        ],
    },
    "security_auth": {
        "direct_tpl": (
            "{topic} reduz drasticamente invasões por senha vazada quando você combina senhas únicas em um cofre confiável, autenticação em duas etapas por aplicativo ou chave física e códigos de reserva guardados fora do celular. "
            "Comece pelas contas críticas: e-mail principal, banco e conta do aparelho."
        ),
        "takeaways": [
            "Reutilizar a mesma senha em vários sites permite que um único vazamento abra todas as suas contas.",
            "Aplicativo autenticador e passkeys resistem muito melhor a golpes do que códigos enviados por SMS.",
            "Códigos de reserva impressos em local seguro evitam perder acesso se o celular for roubado.",
            "Migre a família gradualmente, começando pelo e-mail principal antes de mexer em todas as contas.",
        ],
        "speakable_tpl": (
            "Para fortalecer {topic_lower}, use um gerenciador de senhas com senhas únicas, ative autenticação em duas etapas por aplicativo ou chave e guarde os códigos de reserva fora do celular. "
            "Comece sempre pelo e-mail principal e pelas contas bancárias."
        ),
        "h2s": [
            ("Por que {topic_lower} é a barreira que mais evita invasão de contas?", [
                "A maioria das invasões de contas pessoais não acontece por ataques complexos de cinema, mas por senhas repetidas que vazaram em outro cadastro anos atrás. Quando alguém testa esse par de e-mail e senha em bancos, redes sociais e lojas, entra sem esforço se você reutilizou a mesma combinação.",
                "Adotar {topic_lower} corta esse efeito dominó. Com senhas únicas geradas por um cofre confiável e uma segunda camada de verificação, um vazamento isolado não compromete o resto da sua vida digital. A Cartilha de Segurança do CERT.br reforça que senhas longas e exclusivas combinadas com duplo fator bloqueiam a maior parte dos acessos indevidos.",
                "Ao mesmo tempo, é importante ser honesto sobre o limite: nenhuma camada técnica protege se você digitar a senha e repassar o código de verificação para um golpista por telefone ou site falso. Por isso, método e atenção caminham juntos.",
            ]),
            ("Qual ordem prática adotar sem travar você nem a família?", [
                "O erro que faz muita gente desistir no segundo dia é tentar trocar cem senhas de uma vez. Comece apenas pelas três contas que controlam todas as outras: seu e-mail principal, a conta Google ou Apple do celular e o acesso ao banco principal.",
                "Escolha uma senha-mestra longa e memorizável para o cofre (por exemplo, quatro palavras aleatórias sem ligação entre si) e anote essa frase e os códigos de recuperação em papel guardado em local seguro em casa. Nunca deixe os códigos de reserva salvos apenas dentro da própria conta que eles deveriam destravar.",
            ]),
            ("Como escolher entre aplicativo autenticador, passkeys e chave física?", [
                "Entre receber código por SMS e usar um aplicativo autenticador (TOTP), prefira sempre o aplicativo. O SMS é vulnerável a troca fraudulenta de chip (SIM swap) e leitura na tela bloqueada do celular roubado.",
                "Onde o serviço já oferece passkeys ou chave física USB/NFC, ative essa opção como camada principal. Passkeys vinculam a autenticação ao domínio verdadeiro do site, dificultando muito cair em páginas falsas de phishing.",
            ]),
        ],
        "steps": [
            ("Proteger a conta-mãe primeiro", "Troque a senha do e-mail principal e da conta do celular por senhas únicas longas geradas no cofre."),
            ("Ativar 2FA sem depender de SMS", "Configure aplicativo autenticador ou passkey nas três contas mais críticas."),
            ("Guardar códigos de reserva fora da nuvem", "Imprima ou anote os códigos de recuperação e guarde em envelope físico seguro em casa."),
            ("Expandir uma conta por semana", "Troque senhas repetidas aos poucos sempre que acessar um serviço, sem pressa."),
        ],
        "faqs": [
            ("O que acontece se eu perder o celular com o autenticador?", "Se você guardou os códigos de reserva em papel seguro ou ativou backup criptografado do autenticador com acesso por outro dispositivo, você recupera a conta em minutos. Sem códigos de reserva, o processo depende da verificação lenta de suporte do serviço."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é ativar a verificação em duas etapas sem salvar os códigos de reserva, ou continuar usando o mesmo e-mail com senha fraca para recuperar todas as contas."),
            ("Gerenciador de senhas não coloca todos os ovos na mesma cesta?", "Coloca tudo protegido por criptografia forte e uma senha-mestra única com 2FA, o que é muito mais seguro do que repetir duas senhas fracas em dezenas de sites ou anotar tudo sem proteção."),
            ("Passkeys substituem totalmente o gerenciador de senhas hoje?", "Ainda não em 100% dos sites. Muitos serviços bancários e governamentais continuam exigindo senha tradicional. O cenário mais prático hoje é usar passkeys onde há suporte e manter o cofre de senhas para todo o restante."),
        ],
    },
    "security_scams": {
        "direct_tpl": (
            "{topic} se combate com uma regra simples de pausa: nunca transfira dinheiro, informe códigos ou clique em links sob pressa emocional. "
            "Confirme qualquer pedido urgente por outro canal de voz, desconfie de pedidos de código de 6 dígitos e saiba agir rápido junto ao banco se algo acontecer."
        ),
        "takeaways": [
            "Pressa artificial, prêmio inesperado ou familiar com número novo são os sinais mais comuns de golpe.",
            "Nunca repasse código de 6 dígitos recebido por SMS ou WhatsApp para ninguém, mesmo se parecer suporte.",
            "Confirme pedidos de transferência por chamada de voz no número antigo antes de enviar qualquer Pix.",
            "Em caso de fraude via Pix, registre boletim e acione imediatamente o Mecanismo Especial de Devolução no banco.",
        ],
        "speakable_tpl": (
            "Para se proteger em {topic_lower}, desconfie de qualquer urgência fora do comum. "
            "Nunca informe códigos de verificação, confirme pedidos de dinheiro por ligação no número já salvo e reduza os limites de Pix no aplicativo do banco."
        ),
        "h2s": [
            ("Como os golpistas operam em {topic_lower} e qual sinal entrega a armadilha?", [
                "A engenharia social funciona porque ataca a atenção, não o aparelho. Em {topic_lower}, o roteiro quase sempre cria urgência imediata: um parente com foto conhecida dizendo que trocou de número e precisa de um Pix agora, uma central falsa avisando sobre compra suspeita ou uma mensagem de entrega retida com link encurtado.",
                "Repare no padrão comum a quase todos esses episódios: o golpista tenta manter você dentro daquela conversa e impedir que você pare por dois minutos para checar a história. Segundo a Cartilha do CERT.br, interromper a interação e validar a informação por um canal independente neutraliza a grande maioria das tentativas.",
                "Nenhuma instituição séria pede que você instale aplicativo de acesso remoto, informe senha do cartão ou leia em voz alta um código de confirmação enviado por SMS.",
            ]),
            ("Quais ajustes preventivos reduzem o estrago antes de qualquer contato?", [
                "Reduza os limites diário e noturno de Pix no aplicativo do banco para valores compatíveis com o seu dia a dia. Se precisar fazer uma transferência maior em uma compra planejada, você solicita o aumento temporário com antecedência.",
                "No WhatsApp, ative a confirmação em duas etapas com PIN de 6 dígitos e restrinja a foto de perfil apenas para seus contatos salvos. Isso dificulta que desconhecidos copiem sua foto para se passar por você com parentes e colegas.",
            ]),
            ("O que fazer imediatamente se alguém da família cair no golpe?", [
                "Se houve transferência fraudulenta via Pix, aja na primeira hora sem vergonha nem demora: salve capturas da conversa e do comprovante, acione o banco pelo canal oficial pedindo o bloqueio cautelar via Mecanismo Especial de Devolução (MED) e registre boletim de ocorrência.",
                "Caso tenha digitado senha ou instalado aplicativo desconhecido, desconecte o celular da internet, troque as senhas a partir de outro dispositivo limpo e encerre sessões ativas nas contas afetadas.",
            ]),
        ],
        "steps": [
            ("Criar regra da pausa", "Combine com a família que nenhum pedido de dinheiro por mensagem é pago sem ligação de voz ou vídeo."),
            ("Ajustar limites bancários", "Reduza limites diurnos e noturnos de Pix no aplicativo oficial do banco."),
            ("Blindar mensageiros", "Ative PIN de confirmação em duas etapas no WhatsApp e oculte foto de perfil para desconhecidos."),
            ("Conferir remetente e endereço", "Abra o site ou app oficial digitando o endereço manualmente em vez de clicar em links recebidos."),
        ],
        "faqs": [
            ("Como saber rapidamente se uma mensagem sobre {topic_lower} é golpe?", "Desconfie de três sinais combinados: urgência extrema, pedido de dinheiro ou código de verificação e link diferente do domínio oficial da instituição. Feche a mensagem e confira diretamente no aplicativo oficial."),
            ("Qual é o erro mais comum diante de uma tentativa de golpe?", "O erro mais comum é responder à mensagem tentando argumentar ou clicar no link apenas para conferir do que se trata. Ignorar, bloquear e confirmar por outro canal é sempre mais seguro."),
            ("O banco sempre devolve dinheiro de golpe do Pix?", "Não há garantia automática de devolução, pois depende de ainda haver saldo na conta recebedora no momento do bloqueio pelo MED. Por isso, agir nos primeiros minutos e prevenir com limites baixos faz toda a diferença."),
            ("Como orientar pais e idosos sem causar medo de usar o celular?", "Combine duas regras simples fáceis de lembrar: nunca transferir dinheiro por mensagem sem ligar antes para a pessoa, e nunca passar nenhum código numérico para quem ligar se dizendo do banco."),
        ],
    },
    "security_mobile": {
        "direct_tpl": (
            "{topic} protege seus dados e contas financeiras quando você prepara o aparelho antes de qualquer imprevisto: bloqueio automático curto, PIN no chip SIM, backup criptografado e lista de ações pronta para as primeiras duas horas em caso de roubo ou perda."
        ),
        "takeaways": [
            "Ativar o PIN do chip SIM impede que um ladrão coloque seu número em outro celular para receber códigos SMS.",
            "Usar senha de tela diferente da senha dos bancos bloqueia acesso rápido caso alguém observe você digitando.",
            "Manter o número IMEI e contatos de bloqueio anotados fora do aparelho acelera a resposta em emergências.",
            "Backup automático de fotos e contatos evita perder memórias se o aparelho quebrar ou sumir.",
        ],
        "speakable_tpl": (
            "Para se preparar em {topic_lower}, ative o PIN do chip SIM, use senhas diferentes na tela e nos bancos e mantenha backup automático das fotos e contatos. "
            "Deixe anotado fora do celular o roteiro de bloqueio para agir rápido se o aparelho sumir."
        ),
        "h2s": [
            ("O que preparar no celular hoje antes de precisar de {topic_lower}?", [
                "Ninguém planeja ter o celular roubado ou derrubado na água, mas quem faz cinco ajustes simples hoje evita semanas de prejuízo depois. O primeiro ajuste é ativar o PIN do chip SIM nas configurações de segurança do aparelho: sem ele, qualquer pessoa pode tirar o chip, colocar em outro telefone e pedir redefinição de senhas por SMS.",
                "O segundo ajuste é separar a senha de desbloqueio de tela das senhas de aplicativos financeiros e reduzir o tempo de bloqueio automático para 30 segundos ou 1 minuto. Também vale desativar a prévia de mensagens e códigos na tela bloqueada.",
                "Anote em um papel seguro em casa o código IMEI do telefone (obtido discando *#06#), o e-mail principal vinculado ao aparelho e os telefones oficiais dos seus bancos.",
            ]),
            ("Qual é a ordem certa de ação nas primeiras horas após perda ou roubo?", [
                "Se o aparelho sumir ou for levado, a ordem importa: primeiro bloqueie ou apague o dispositivo remotamente usando Buscar Meu Dispositivo (Android) ou Buscar (iPhone) a partir de um computador ou telefone de confiança.",
                "Em seguida, ligue para os bancos pedindo bloqueio imediato do aplicativo e cartões digitais, troque a senha do e-mail principal encerrando sessões ativas e peça à operadora o bloqueio da linha e do IMEI. Depois de conter o risco financeiro, registre o boletim de ocorrência.",
            ]),
            ("Como manter backup do celular sem depender de uma única cópia?", [
                "Configure o backup automático de fotos, contatos e conversas em uma conta protegida com 2FA e faça uma cópia periódica das fotos mais importantes para o computador de casa ou HD externo. Confira no fascículo de backup do CERT.br como validar se os arquivos foram realmente salvos.",
                "Em redes Wi-Fi públicas de hotéis e aeroportos, evite acessar bancos ou digitar senhas críticas sem usar a rede móvel do celular ou uma VPN confiável.",
            ]),
        ],
        "steps": [
            ("Ativar PIN do chip SIM", "Entre nas configurações de segurança do sistema e habilite o bloqueio do cartão SIM com PIN próprio."),
            ("Ocultar códigos na tela bloqueada", "Configure notificações para não exibir conteúdo sensível enquanto o celular estiver travado."),
            ("Validar rastreamento e backup", "Confirme que a localização remota está ativa e que fotos e contatos sincronizam sem erro."),
            ("Guardar ficha de emergência fora do aparelho", "Anote IMEI, e-mail da conta e canais oficiais dos bancos em local seguro em casa."),
        ],
        "faqs": [
            ("Se eu ativar o PIN do SIM e esquecer o número, perco o chip?", "Após três tentativas erradas o chip pede o código PUK, que vem no cartão plástico original da operadora ou pode ser obtido pelo atendimento oficial. Guarde o PUK junto aos seus documentos."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é manter a mesma senha numérica curta na tela de bloqueio, no e-mail e nos aplicativos de banco, além de nunca verificar se o backup de fotos realmente completou."),
            ("Posso confiar em redes Wi-Fi gratuitas de café ou aeroporto?", "Para leitura casual de notícias, o risco é menor em sites HTTPS, mas evite abrir aplicativos bancários ou fazer compras em Wi-Fi aberto. Use seus dados móveis ou uma VPN confiável nessas tarefas."),
            ("O que fazer se o celular roubado ainda estiver desbloqueado?", "Use outro dispositivo imediatamente para alterar a senha da conta Google ou Apple, acionar o bloqueio remoto e avisar os bancos para suspender o acesso do aparelho na hora."),
        ],
    },
    "security_network": {
        "direct_tpl": (
            "{topic} fecha as portas mais exploradas em computadores e redes domésticas sem exigir programas pesados. "
            "Mantenha sistema operacional e navegador atualizados automaticamente, ajuste a segurança do roteador com senha forte e desative recursos legados como WPS."
        ),
        "takeaways": [
            "Atualizações de sistema e navegador corrigem brechas já exploradas ativamente antes mesmo do antivírus reagir.",
            "Trocar a senha padrão do roteador e desativar WPS bloqueia invasões simples na rede doméstica.",
            "Usar conta de usuário comum no dia a dia reduz o impacto de programas maliciosos no computador.",
            "Segurança prática combina atualização em dia, backup fora do aparelho e cautela com downloads.",
        ],
        "speakable_tpl": (
            "Em {topic_lower}, o ganho maior vem do básico bem feito: atualizações automáticas ligadas, senha forte no roteador sem WPS e backups regulares fora do computador. "
            "Evite instalar programas de fontes desconhecidas ou desativar a proteção nativa do sistema."
        ),
        "h2s": [
            ("Por que o básico bem configurado em {topic_lower} supera soluções milagrosas?", [
                "Muita gente instala vários aplicativos de proteção pesando o computador, mas adia por meses as atualizações do Windows, macOS, Android ou navegador. A maior parte das invasões automatizadas explora falhas antigas para as quais já existe correção gratuita publicada pelo fabricante.",
                "Manter as atualizações automáticas ligadas, usar o antivírus nativo atualizado e baixar aplicativos apenas das lojas ou sites oficiais resolve a maior fatia do risco doméstico sem custo extra, como orientam as recomendações do CERT.br.",
                "Lembre que nenhum software de proteção promete blindagem total. Ele reduz a chance de infecção automática, mas não substitui bom senso ao abrir anexos suspeitos nem dispensa backup externo.",
            ]),
            ("Quais configurações do roteador doméstico merecem revisão hoje?", [
                "Acesse o painel do roteador em casa e verifique quatro pontos: troque a senha de administração padrão de fábrica, selecione criptografia WPA2-AES ou WPA3 para o Wi-Fi, desative o botão WPS e verifique se há atualização de firmware disponível.",
                "Se o roteador permitir, crie uma rede separada para visitantes e dispositivos IoT baratos. Assim, o celular de uma visita ou uma lâmpada conectada não enxerga diretamente o computador principal nem o NAS da família.",
            ]),
            ("Como manter rotina curta de segurança sem virar paranoia?", [
                "Reserve vinte minutos por trimestre para revisar aplicativos instalados que ninguém usa, conferir se os backups continuam rodando e checar se as extensões do navegador são realmente necessárias.",
                "Menos programas instalados significam menos brechas potenciais e computador mais rápido no dia a dia.",
            ]),
        ],
        "steps": [
            ("Ativar atualizações automáticas", "Confirme que sistema operacional, navegador e aplicativos principais atualizam sem adiamento indefinido."),
            ("Revisar painel do roteador", "Troque a senha administrativa padrão, ative WPA2/WPA3 e desative WPS e acesso remoto WAN."),
            ("Limpar extensões e programas", "Remova softwares sem uso e extensões desconhecidas do navegador."),
            ("Confirmar backup externo", "Verifique se documentos importantes têm cópia atualizada fora do computador principal."),
        ],
        "faqs": [
            ("Ainda preciso pagar por antivírus no Windows ou no celular?", "Para a maioria dos usuários domésticos, a proteção nativa atualizada do Windows somada a atualizações em dia, navegador seguro e cuidado com downloads já cobre bem o risco básico. No celular, evite instalar aplicativos fora da loja oficial."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é adiar atualizações de sistema e roteador indefinidamente e instalar programas piratas ou extensões desconhecidas que abrem portas para roubo de sessões e senhas."),
            ("Como saber se meu roteador precisa de atualização?", "Entre na página de administração do roteador, anote o modelo exato na etiqueta inferior e consulte a página oficial de suporte do fabricante para verificar a última versão de firmware."),
            ("Trocar o DNS ajuda na segurança doméstica?", "Usar DNS com bloqueio de domínios maliciosos ou rodar Pi-hole na rede local adiciona uma camada útil contra sites de phishing e rastreadores, embora não substitua atualizações nem 2FA."),
        ],
    },
    "genealogy_church": {
        "direct_tpl": (
            "{topic} são a principal fonte documental para encontrar antepassados no Brasil antes de 1889, quando o registro civil em cartório ainda não era obrigatório. "
            "Busque livros de batismo, casamento e óbito nas coleções digitalizadas do FamilySearch, nas paróquias de origem e nos arquivos das Cúrias Diocesanas, anotando livro, folha e data."
        ),
        "takeaways": [
            "No Brasil, o registro civil começou a vigorar em 1889; antes disso, os atos eram lavrados pela Igreja.",
            "Um assento de batismo traz nomes dos pais, avós paternos e maternos, padrinhos e a freguesia exata.",
            "Consulte primeiro os microfilmes gratuitos do FamilySearch antes de viajar ou pedir buscas pagas na cúria.",
            "Transcreva exatamente o que está no livro, mantendo variações antigas de grafia e citando livro e folha.",
        ],
        "speakable_tpl": (
            "Para pesquisar {topic_lower}, comece pelos livros de batismo, casamento e óbito digitalizados no FamilySearch e nos arquivos diocesanos. "
            "No Brasil, antes de 1889, a igreja era quem registrava nascimentos e casamentos, e cada folha guarda pistas valiosas sobre pais, avós e padrinhos."
        ),
        "h2s": [
            ("Por que {topic_lower} são indispensáveis na genealogia brasileira?", [
                "Quem pesquisa a família no Brasil cedo ou tarde chega à barreira de 1889, ano em que o registro civil em cartórios começou a ser implantado no país. Antes dessa data, e em muitas cidades do interior até o início do século XX, nascimentos, casamentos e falecimentos eram anotados exclusivamente nos livros paroquiais da Igreja Católica.",
                "Esses assentos religiosos costumam ser até mais ricos do que certidões civis resumidas. Um único registro de batismo bem conservado frequentemente informa o nome completo da criança, a data de nascimento ou batismo, os nomes dos pais, a naturalidade, os quatro avós e os padrinhos, que muitas vezes eram tios ou parentes próximos.",
                "Antes de procurar qualquer folha antiga, trabalhe sempre de trás para frente: use a certidão civil mais antiga que você já tem em casa para descobrir o município e a paróquia prováveis da geração anterior.",
            ]),
            ("Onde encontrar livros paroquiais online e em arquivos físicos?", [
                "O primeiro passo gratuito é pesquisar no catálogo do FamilySearch filtrando pelo nome do município histórico (lembrando que cidades menores pertenciam a freguesias vizinhas no século XIX). Nem todos os livros estão indexados por nome; muitos precisam ser folheados imagem por imagem pelo ano aproximado.",
                "Quando o livro não estiver digitalizado ou estiver restrito a centros de história da família, verifique se o acervo permanece na própria secretaria paroquial ou se já foi recolhido ao Arquivo da Cúria Diocesana da região. Ao entrar em contato, informe nome completo, tipo de ato (batismo, casamento ou óbito) e uma janela estreita de cinco anos para viabilizar a busca.",
            ]),
            ("Como ler caligrafia antiga e registrar a fonte sem cometer erros?", [
                "Livros do século XIX trazem abreviações comuns da época (como Bto. para batismo, fº para filho, n. para natural) e sobrenomes escritos de formas diferentes conforme o padre que ouvia o nome. Não corrija a grafia à força na transcrição: copie como está escrito e anote sua interpretação ao lado.",
                "Sempre registre a referência completa de cada achado: nome da paróquia, tipo de livro, número do livro, número da folha ou imagem e link ou data da consulta. Separar fato comprovado de hipótese evita misturar pessoas homônimas na mesma árvore.",
            ]),
        ],
        "steps": [
            ("Definir paróquia e janela de anos", "Use a certidão civil mais antiga da família para identificar cidade, freguesia histórica e intervalo de 5 a 10 anos."),
            ("Buscar no catálogo do FamilySearch", "Consulte tanto o índice por nome quanto as imagens de livros não indexados daquela paróquia."),
            ("Ler todo o assento com calma", "Anote pais, avós, padrinhos, local de origem e observações nas margens do livro."),
            ("Arquivar imagem e citação completa", "Salve a imagem com nome padronizado e registre livro, folha, paróquia e data da consulta."),
        ],
        "faqs": [
            ("Todo livro de igreja do Brasil está disponível online de graça?", "Não. O FamilySearch possui milhares de livros brasileiros digitalizados gratuitamente, mas diversas dioceses restringem a visualização a Centros do FamilySearch ou mantêm parte do acervo apenas em arquivos físicos da cúria ou da paróquia."),
            ("Qual é o erro mais comum ao pesquisar {topic_lower}?", "O erro mais comum é buscar apenas pelo nome do município atual sem verificar a qual paróquia ou cidade-mãe o povoado pertencia no século XIX, ou aceitar o primeiro homônimo encontrado sem conferir pais e avós."),
            ("Como saber se encontrei o antepassado certo e não um homônimo?", "Cruze pelo menos três dados independentes: nomes dos pais, localidade compatível e intervalo coerente de datas entre nascimento, casamento e nascimento dos filhos. Padrinhos e testemunhas também ajudam a confirmar o vínculo familiar."),
            ("E se a família não era católica antes de 1889?", "Comunidades protestantes, luteranas, judaicas e outras mantinham livros próprios de membros, batismos e casamentos em igrejas locais e colônias. Arquivos históricos estaduais e associações culturais costumam preservar esses registros."),
        ],
    },
    "genealogy_civil": {
        "direct_tpl": (
            "{topic} avançam mais depressa quando você parte de documentos oficiais verificáveis: certidões em inteiro teor nos cartórios brasileiros, listas de bordo, registros da Hospedaria de Imigrantes e fundos do Arquivo Nacional. "
            "Cruze datas, locais e variações de grafia antes de ligar gerações."
        ),
        "takeaways": [
            "Peça certidões em inteiro teor quando precisar ver declarantes, naturalidade exata e averbações completas.",
            "Listas de bordo e registros da Hospedaria de Imigrantes ajudam a localizar a cidade de origem no exterior.",
            "Sobrenomes mudavam de grafia na chegada ao Brasil; teste variações fonéticas nas buscas.",
            "Guarde protocolo, cartório, livro, folha e termo de cada documento localizado para auditoria futura.",
        ],
        "speakable_tpl": (
            "Para avançar em {topic_lower}, comece pelas certidões civis em inteiro teor e avance depois para listas de bordo, Hospedaria de Imigrantes e Arquivo Nacional. "
            "Anote livro, folha e variações de grafia para não perder pistas importantes."
        ),
        "h2s": [
            ("Quais documentos abrem caminho em {topic_lower}?", [
                "Na pesquisa civil e de imigração, o maior salto de qualidade acontece quando você troca a certidão breve pela certidão em inteiro teor. Ela reproduz tudo o que foi escrito no livro original do cartório, incluindo idade dos pais, profissão, endereço da época, testemunhas e muitas vezes a província ou comuna de origem.",
                "Com nome completo, filiação e ano aproximado de chegada em mãos, consulte os acervos públicos brasileiros: o Sistema de Informações do Arquivo Nacional (SIAN), os registros da Hospedaria de Imigrantes (como o acervo do Museu da Imigração em São Paulo) e os fundos digitalizados do FamilySearch.",
                "Lembre que a grafia do sobrenome frequentemente foi aportuguesada ou alterada pelo escrivão. Um mesmo imigrante pode aparecer com duas ou três escritas diferentes entre o passaporte, a lista de bordo e o casamento no Brasil.",
            ]),
            ("Como organizar pedidos em cartórios e arquivos sem gastar à toa?", [
                "Antes de pagar por emissão ou busca em cartório, confirme o período exato nas bases gratuitas e verifique se o livro já não está digitalizado online. Quando precisar solicitar ao cartório, informe nome completo, filiação e o período mais estreito possível para reduzir taxas de busca.",
                "Para pesquisas que envolvem passaportes, registros de estrangeiros (RNE/Modelo 19) ou arquivos distritais estrangeiros, confirme prazos, valores vigentes e requisitos de acesso diretamente no site oficial do arquivo responsável antes de pagar intermediários.",
            ]),
            ("Como validar vínculos e separar fato documental de hipótese?", [
                "Mantenha uma ficha por antepassado registrando o que já tem documento anexado e o que ainda é apenas relato familiar ou pista aberta. Nunca copie árvores prontas da internet sem abrir o documento original citado nelas.",
                "Sempre confira se a idade declarada em óbitos e casamentos bate aproximadamente com o nascimento, tolerando pequenas diferenças de um a três anos comuns em declarações antigas.",
            ]),
        ],
        "steps": [
            ("Reunir documentos civis em casa", "Fotografe certidões de nascimento, casamento e óbito já disponíveis na família e anote cartório, livro e folha."),
            ("Pesquisar acervos gratuitos", "Busque no FamilySearch e no Arquivo Nacional testando variações de grafia do sobrenome."),
            ("Solicitar inteiro teor quando necessário", "Peça a certidão completa apenas do elo que realmente falta para descobrir origem ou filiação."),
            ("Registrar fontes e datas", "Salve cada arquivo com data e referência completa antes de avançar para a geração anterior."),
        ],
        "faqs": [
            ("Qual é a diferença entre certidão em breve relato e inteiro teor?", "A certidão em breve relato traz apenas o resumo padronizado atual. A certidão em inteiro teor transcreve tudo o que consta no livro original, incluindo naturalidade detalhada, testemunhas e averbações essenciais para a pesquisa."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é começar procurando no país de origem antes de esgotar as certidões brasileiras dos filhos e netos, ou confiar em árvores prontas sem conferir os documentos originais."),
            ("Como lidar com sobrenomes que mudaram de escrita no Brasil?", "Faça buscas por radicais do sobrenome, variações fonéticas comuns (como letras dobradas, H inicial, Z/S ou I/Y) e cruze sempre pelo nome dos pais e da esposa."),
            ("Onde consultar listas de navios e registros de estrangeiros gratuitamente?", "Consulte o portal do Arquivo Nacional, acervos estaduais como o Museu da Imigração e as coleções brasileiras gratuitas do FamilySearch, conferindo sempre a cobertura de anos de cada acervo."),
        ],
    },
    "genealogy_oral": {
        "direct_tpl": (
            "{topic} preservam memórias que não existem em nenhum cartório. "
            "Combine conversas calmas com parentes mais velhos, digitalização cuidadosa de fotos e papéis antigos sem danificar os originais e uma convenção simples de nomes de pastas e backups fora de casa."
        ),
        "takeaways": [
            "Histórias orais desaparecem rápido; gravar uma conversa curta hoje vale mais que esperar o equipamento perfeito.",
            "Digitalize fotos e certidões em alta resolução (300 a 600 DPI) sem colar, plastificar ou usar fita adesiva.",
            "Padronizar nomes como AAAA-MM-DD_sobrenome_evento mantém o arquivo legível por décadas.",
            "Cemitérios e versos de fotografias costumam guardar datas, estúdios e parentes esquecidos.",
        ],
        "speakable_tpl": (
            "Em {topic_lower}, comece registrando o que ainda está vivo na memória da família e nas caixas de fotos em casa. "
            "Digitalize os originais sem plastificar, nomeie cada arquivo com data e sobrenome e mantenha cópias em mais de um lugar."
        ),
        "h2s": [
            ("Como conduzir {topic_lower} com sensibilidade e precisão?", [
                "Documentos oficiais dizem onde alguém nasceu e quando casou, mas são as conversas com avós, tios e primos mais velhos que revelam por que a família mudou de cidade, qual era o apelido de um bisavô e quem aparece naquela foto antiga sem legenda.",
                "Em entrevistas familiares, evite um interrogatório longo cheio de datas. Faça perguntas abertas sobre lugares, cheiros, trabalho, vizinhos e objetos da infância, gravando o áudio no celular com permissão clara da pessoa. Sessões curtas de 20 a 30 minutos rendem muito mais sem cansar quem conta a história.",
                "Sempre anote no mesmo dia quem falou, a data da conversa e quais nomes ou cidades precisam ser confirmados depois em certidões. A memória humana é preciosa como bússola, mas pode misturar anos e ordem de acontecimentos.",
            ]),
            ("Como digitalizar fotos e papéis antigos sem estragar o original?", [
                "Nunca plastifique certidões ou fotografias antigas: o calor e o plástico danificam o papel de forma irreversível. Manuseie papéis frágeis com as mãos limpas e secas, longe de luz solar direta e umidade, e prefira scanner de mesa plano em vez de alimentador automático que puxa e rasga folhas.",
                "Digitalize fotografias em 600 DPI e documentos de texto em pelo menos 300 DPI, salvando uma cópia matriz sem compressão agressiva (TIFF ou PNG) e outra leve em JPEG para compartilhar com parentes. Não se esqueça de escanear o verso das fotos, onde costumam aparecer carimbos de estúdio e dedicatórias datadas.",
            ]),
            ("Como organizar pastas e backup para o arquivo sobreviver a você?", [
                "Use uma estrutura de pastas simples que qualquer familiar consiga entender sem software pago: separe por ramo familiar ou sobrenome e nomeie os arquivos com AAAA-MM-DD_sobrenome_descricao.jpg.",
                "Aplique backup em pelo menos dois locais físicos diferentes (computador + HD externo ou nuvem familiar) e compartilhe o acesso com mais uma pessoa interessada na história da família.",
            ]),
        ],
        "steps": [
            ("Agendar conversa curta", "Converse por 20 a 30 minutos com um familiar mais velho, gravando áudio com consentimento e fotos antigas à mão."),
            ("Digitalizar frente e verso", "Escaneie fotos e documentos em scanner de mesa sem plastificar nem usar fita adesiva."),
            ("Padronizar nomes e pastas", "Renomeie cada arquivo com ano aproximado, sobrenome principal e evento retratado."),
            ("Fazer cópia de segurança", "Guarde o arquivo em dois dispositivos distintos e compartilhe uma pasta de leitura com a família."),
        ],
        "faqs": [
            ("Posso usar o celular para digitalizar documentos se não tenho scanner?", "Pode, usando boa luz difusa lateral (sem flash estourado), celular bem paralelo ao papel e fundo neutro. Ainda assim, para fotos muito antigas ou pequenas, um scanner de mesa em 600 DPI preserva muito mais detalhe."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é adiar a conversa com familiares mais velhos ou guardar centenas de fotos escaneadas com nomes genéricos como IMG_0421 sem anotar quem está na imagem."),
            ("Como datar uma foto antiga sem nenhuma anotação no verso?", "Observe pistas combinadas: carimbo ou endereço do estúdio fotográfico, estilo de roupas e penteados, formato do papel (cartão rígido, borda serrilhada, papel fotográfico brilhante) e idade aparente de pessoas conhecidas."),
            ("Devo descartar os papéis originais depois de digitalizar?", "Nunca descarte originais em bom estado. Guarde-os planos em envelopes de papel neutro livre de ácido, em local seco, ventilado e protegido da luz direta."),
        ],
    },
    "genealogy_method": {
        "direct_tpl": (
            "{topic} funciona de forma confiável quando você começa por você mesmo e avança uma geração por vez, apoiado em documentos primários. "
            "Separe fatos comprovados de hipóteses, cite a fonte de cada nome e data e confira homônimos antes de conectar qualquer pessoa nova à árvore."
        ),
        "takeaways": [
            "Comece pela sua própria certidão e suba uma geração por vez sem pular direto para séculos antigos.",
            "Separe sempre fato documentado de hipótese em aberto nas anotações da árvore.",
            "Cruze nome, filiação, local e janela de datas para evitar fundir homônimos na pesquisa.",
            "Pesquisas envolvendo ancestrais africanos e escravizados exigem rigor documental e respeito histórico.",
        ],
        "speakable_tpl": (
            "Para estruturar {topic_lower}, comece pelos documentos que já estão na sua casa e avance uma geração por vez. "
            "Anote a fonte de cada nome e data, confira homônimos e trate árvores prontas da internet apenas como pistas a confirmar."
        ),
        "h2s": [
            ("Por que começar de você para trás evita erros em {topic_lower}?", [
                "O impulso mais comum de quem abre uma conta em sites de genealogia é procurar um sobrenome raro no século XVIII e tentar puxar a linha até hoje. Esse atalho quase sempre leva a conectar sua família a desconhecidos que apenas compartilhavam o mesmo sobrenome.",
                "O método seguro funciona no sentido inverso: comece pela sua certidão de nascimento, avance para seus pais, depois para os quatro avós e só então para os bisavós. Cada documento traz nomes, lugares e datas que apontam exatamente onde procurar o registro da geração anterior.",
                "Trabalhar assim também respeita o ritmo real da pesquisa. Genealogia não é corrida de velocidade, mas montagem paciente de evidências que se confirmam entre si.",
            ]),
            ("Como evitar homônimos e respeitar os limites das fontes históricas?", [
                "Nomes compostos repetidos dentro da mesma cidade (como José da Silva ou Maria de Jesus) eram muito frequentes no Brasil. Nunca una dois registros apenas porque o nome coincide: confira cônjuge, filiação, freguesia e intervalo de idades.",
                "Em pesquisas que envolvem ancestrais africanos, indígenas ou pessoas escravizadas, as fontes exigem atenção e respeito redobrados. Muitos registros aparecem sem sobrenome fixo, vinculados a inventários, listas de batismo, cartas de alforria ou registros paroquiais. Reconhecer o limite documental faz parte da seriedade histórica.",
            ]),
            ("Como registrar fontes para que outra pessoa confie na sua árvore?", [
                "Cada data e vínculo adicionado na árvore deve carregar uma nota curta dizendo de onde veio: certidão civil, assento paroquial, entrevista familiar ou inventário. Se um dado ainda depende de confirmação, marque explicitamente como hipótese.",
                "Exporte periodicamente sua árvore no formato padrão GEDCOM e guarde esse arquivo junto com a pasta de documentos digitalizados em backup seguro.",
            ]),
        ],
        "steps": [
            ("Partir do documento em mãos", "Liste seus dados, pais e avós usando certidões já presentes na casa antes de abrir buscas online."),
            ("Definir uma pergunta por vez", "Escolha uma única lacuna concreta, como a certidão de casamento de um bisavô específico."),
            ("Cruzar três evidências", "Confirme nomes dos pais, localidade e coerência de datas antes de aceitar um registro."),
            ("Exportar backup em GEDCOM", "Salve periodicamente o arquivo GEDCOM da árvore junto às imagens dos documentos."),
        ],
        "faqs": [
            ("Posso confiar nas árvores prontas que aparecem no FamilySearch?", "Use árvores prontas apenas como ponto de partida ou pista. Só incorpore um dado à sua pesquisa depois de abrir a imagem do documento original e confirmar que ele corresponde realmente à sua família."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é aceitar sugestões automáticas de parentesco sem conferir o documento original, misturando homônimos da mesma cidade ou época."),
            ("Qual programa devo usar para montar minha árvore genealógica?", "Escolha uma ferramenta que permita exportar e importar o padrão aberto GEDCOM e anexar fontes em cada fato. Assim você nunca fica preso a uma única plataforma."),
            ("O que fazer quando uma linha da família empaca sem registros?", "Registre exatamente quais arquivos e anos já foram checados, amplie a busca para irmãos e padrinhos (pesquisa colateral) e verifique se houve mudança de nome do município ou divisão de comarca naquela época."),
        ],
    },
    "repair_plumbing": {
        "direct_tpl": (
            "{topic} quase sempre se resolve com diagnóstico simples antes de sair comprando peças. "
            "Feche o registro de água correspondente, esvazie a pressão da tubulação, identifique se a falha está na vedação, no mecanismo ou na rosca e faça o teste final com papel seco."
        ),
        "takeaways": [
            "Feche o registro geral ou do cômodo e abra a torneira para aliviar a pressão antes de desmontar qualquer peça.",
            "Leve a peça gasta (vedante, anel ou mecanismo) até a loja de materiais para comprar a medida exata.",
            "Aplique fita veda-rosca sempre no sentido horário da rosca e aperte com firmeza moderada sem trincar PVC.",
            "Depois de remontar, seque a junta e encoste papel toalha para detectar microvazamentos invisíveis.",
        ],
        "speakable_tpl": (
            "Antes de mexer em {topic_lower}, feche o registro de água e alivie a pressão abrindo a torneira. "
            "Desmonte com calma, leve a peça velha como amostra para comprar a nova e confirme a vedação passando papel seco nas conexões."
        ),
        "h2s": [
            ("Como diagnosticar {topic_lower} antes de comprar peças erradas?", [
                "Muita gente troca a torneira inteira ou compra um kit errado quando o problema era apenas um vedante ressecado de poucos reais. Em {topic_lower}, olhar com atenção de onde sai a água (pelo bico, pela base do volante, pela rosca da parede ou pelo sifão) já aponta qual peça precisa de atenção.",
                "Antes de encostar qualquer ferramenta, feche o registro do ambiente e abra a torneira até parar de sair água. Se o registro não fecha completamente ou está travado há anos, feche o registro geral da casa ou do cavalete para trabalhar com segurança e sem molhar o móvel.",
                "Coloque um pano grosso ou balde sob a conexão e tampe o ralo da pia. Parafusos pequenos e anéis de borracha adoram escorregar direto pelo encanamento no meio do conserto.",
            ]),
            ("Quais cuidados na montagem evitam que o vazamento volte no dia seguinte?", [
                "Limpe restos de silicone velho, lodo ou fita veda-rosca antiga antes de montar a peça nova. Superfície suja impede a borracha de assentar direito e cria gotejamento lento.",
                "Ao aplicar fita veda-rosca em conexões rosqueáveis, enrole de cinco a oito voltas esticadas no sentido horário (o mesmo sentido em que a peça vai rosquear), evitando que a fita desenrole na hora do aperto. Em peças de PVC, aperte à mão e dê apenas um leve ajuste final sem forçar, porque plástico trincado não veda mais.",
            ]),
            ("Como testar o reparo e saber quando chamar um encanador?", [
                "Reabra o registro devagar enquanto observa a peça montada. Deixe a água correr por um minuto, feche tudo, enxugue completamente as conexões e encoste um pedaço de papel toalha seco em volta das juntas. Qualquer umidade mínima aparece marcada no papel na hora.",
                "Pare e chame um encanador profissional se o vazamento vier de dentro da parede de alvenaria, se houver cano de cobre soldado trincado, se o registro geral quebrar ao girar ou se a caixa d'água exigir trabalho em telhado alto sem proteção.",
            ]),
        ],
        "steps": [
            ("Fechar registro e proteger a área", "Feche o registro de água, abra a saída para aliviar pressão, tampe o ralo e posicione um balde."),
            ("Desmontar e conferir a peça gasta", "Retire o componente com chave adequada e leve a peça velha como medida exata na loja."),
            ("Limpar, vedar e remontar sem forçar", "Limpe o assento da junta, aplique vedação correta e aperte firmemente sem espanar roscas."),
            ("Executar teste do papel seco", "Reabra o registro devagar, seque a peça e passe papel toalha ao redor para confirmar vedação total."),
        ],
        "faqs": [
            ("Quais ferramentas básicas preciso para {topic_lower}?", "Na maioria dos reparos hidráulicos simples, bastam uma chave inglesa ou alicate bomba d'água com pano para não riscar o cromo, chave de fenda ou Philips, fita veda-rosca, balde e pano seco."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é apertar demais conexões de PVC até trincar a rosca, aplicar fita veda-rosca no sentido contrário ou comprar o reparo no olho sem levar a peça antiga como amostra."),
            ("Como saber se o vazamento acabou mesmo?", "Seque completamente toda a tubulação e as conexões após reabrir o registro e encoste papel toalha seco nas emendas. Repita a checagem após duas horas de pressão normal na linha."),
            ("Quando devo parar e chamar um encanador profissional?", "Chame um profissional se houver infiltração interna em parede ou laje, cano rompido sob pressão, entupimento na prumada principal do prédio ou necessidade de quebrar alvenaria."),
        ],
    },
    "repair_electrical": {
        "direct_tpl": (
            "Em {topic}, a primeira etapa obrigatória é desligar o disjuntor correspondente no quadro e confirmar ausência de tensão com chave de teste ou multímetro. "
            "Se o quadro não estiver identificado, se houver cheiro de queimado ou fiação derretida, pare imediatamente e chame um eletricista habilitado."
        ),
        "takeaways": [
            "Desligue o disjuntor e confirme ausência de energia com instrumento de teste antes de tocar em qualquer fio.",
            "Disjuntor desarmando repetidamente é sinal de sobrecarga ou curto, nunca defeito para trocar por disjuntor maior.",
            "Chuveiros e tomadas de alta potência exigem bitola de cabo compatível, aterramento e conectores apropriados.",
            "Qualquer dúvida sobre identificação do circuito, quadro antigo ou fiação aquecida exige eletricista habilitado.",
        ],
        "speakable_tpl": (
            "Antes de qualquer checagem em {topic_lower}, desligue o disjuntor no quadro e confirme ausência de tensão com chave de teste ou multímetro. "
            "Se o disjuntor não estiver identificado ou houver fio aquecido, pare e chame um eletricista habilitado."
        ),
        "h2s": [
            ("Qual regra de segurança vem antes de tudo em {topic_lower}?", [
                "Eletricidade doméstica não perdoa pressa nem improviso. Antes de abrir o espelho de uma tomada ou tampa de chuveiro em {topic_lower}, desligue o disjuntor específico no quadro (ou o geral, se não tiver certeza) e teste os terminais com uma chave de teste ou multímetro para confirmar que realmente não há tensão.",
                "Trabalhe sempre com calçado seco de sola isolante, mãos secas e ferramentas com cabo isolado. Conforme as orientações de segurança elétrica do Ministério de Minas e Energia e da NR-10, nunca confie apenas na posição da tecla do interruptor de parede para presumir que o circuito está desenergizado.",
                "Nenhuma economia compensa risco de choque ou incêndio. Se o quadro de distribuição for antigo, sem etiquetas claras, com fios rígidos ressecados ou sinais de derretimento, encerre o diagnóstico visual e acione um eletricista qualificado.",
            ]),
            ("Como fazer diagnóstico seguro dos sintomas mais comuns?", [
                "Quando uma tomada para de funcionar em um único cômodo ou o chuveiro desarma, olhe primeiro o quadro de disjuntores e o dispositivo DR (diferencial residual). Se um disjuntor desarmou, não fique religando várias vezes à força: ele agiu para proteger a fiação contra sobrecarga ou curto-circuito.",
                "Em chuveiros elétricos, confira se o seletor de temperatura estava desligado ao trocar resistência e se a água correu fria por alguns segundos antes de religar o disjuntor. Ligar o chuveiro com a câmara vazia queima a resistência nova imediatamente.",
            ]),
            ("Quais improvisos nunca devem ser feitos na instalação de casa?", [
                "Nunca troque um disjuntor que está desarmando por outro de amperagem maior sem redimensionar a fiação: isso remove a proteção e permite que o cabo derreta dentro do conduíte.",
                "Evite também adaptadores tipo benjamim (T) empilhados em tomadas de cozinha ou lavanderia, e substitua emendas soltas com fita isolante velha por conectores certificados compatíveis com a corrente do circuito.",
            ]),
        ],
        "steps": [
            ("Desligar disjuntor e sinalizar o quadro", "Desligue o circuito no quadro de distribuição e avise quem está em casa para não religar."),
            ("Confirmar ausência de tensão", "Use chave de teste ou multímetro nos terminais antes de tocar em qualquer componente."),
            ("Inspecionar sinais de dano", "Verifique se há fiação ressecada, conector escurecido ou cheiro de queimado; se houver, pare e chame eletricista."),
            ("Testar com segurança após concluir", "Feche todas as tampas, libere a água fria no caso de chuveiro e só então religue o disjuntor."),
        ],
        "faqs": [
            ("Posso confiar apenas no interruptor desligado para mexer na lâmpada ou tomada?", "Não. Em instalações antigas ou mal feitas, o interruptor pode estar cortando o neutro em vez da fase, mantendo energia viva no ponto. Desligue sempre o disjuntor no quadro e teste ausência de tensão."),
            ("Por que o disjuntor do chuveiro continua desarmando mesmo após trocar a resistência?", "Pode haver incompatibilidade entre potência do chuveiro, bitola dos fios e corrente do disjuntor, mau contato nos conectores ou fuga de corrente acionando o DR. Isso exige avaliação de um eletricista habilitado."),
            ("Qual é o erro mais perigoso em {topic_lower}?", "Os erros mais perigosos são trabalhar com o circuito energizado, trocar o disjuntor por outro maior sem mudar a fiação e usar emendas frouxas em circuitos de alta potência como chuveiros."),
            ("Quando devo chamar um eletricista sem tentar mexer sozinho?", "Sempre que o quadro não estiver identificado, houver cheiro de plástico queimado, fios derretidos, ausência de aterramento, choques leves ao tocar na torneira ou necessidade de puxar circuito novo."),
        ],
    },
    "repair_walls": {
        "direct_tpl": (
            "{topic} só fica bonito e durável quando você corrige a origem da umidade e prepara bem a superfície antes de abrir a lata de tinta ou massa. "
            "Raspe partes soltas, trate mofo na raiz, aguarde a parede secar completamente e respeite o tempo entre demãos indicado no rótulo."
        ),
        "takeaways": [
            "Pintar por cima de infiltração ou mofo ativo faz bolhas e manchas voltarem em poucas semanas.",
            "O preparo da parede (limpeza, raspagem, lixa e fundo preparador) define a maior parte do acabamento.",
            "Use máscara, óculos e ventilação aberta ao lixar paredes ou aplicar produtos contra fungos.",
            "Siga exatamente a diluição e o intervalo de secagem indicados pelo fabricante da tinta ou impermeabilizante.",
        ],
        "speakable_tpl": (
            "Em {topic_lower}, nunca comece pintando por cima do problema. "
            "Descubra e corrija a origem da umidade primeiro, raspe partes soltas, aplique fundo preparador e respeite a secagem antes das demãos finais."
        ),
        "h2s": [
            ("Por que investigar a causa antes de começar {topic_lower}?", [
                "Pintar uma parede estufada ou manchada sem descobrir de onde vem a água é a forma mais rápida de gastar dinheiro duas vezes. A tinta nova até disfarça a mancha na primeira semana, mas a umidade represada empurra a película por trás e forma bolhas maiores logo depois.",
                "Antes de comprar massa ou tinta, observe o padrão do defeito. Manchas próximas ao rodapé costumam indicar umidade ascendente do solo ou vazamento de tubulação baixa; manchas perto do teto apontam para calha entupida, telha deslocada ou infiltração do andar superior; pontos escuros em cantos frios de quartos costumam vir de condensação por pouca ventilação.",
                "Resolver primeiro a entrada da água economiza tinta, tempo e evita retrabalho com cheiro de mofo dentro de casa.",
            ]),
            ("Como preparar a parede para o acabamento durar anos?", [
                "Retire toda a tinta descascando e partes arenosas com espátula rígida até chegar à base firme. Se houver mofo, limpe com solução adequada usando luvas, óculos de proteção e janelas abertas, esperando a parede secar por completo antes de avançar.",
                "Em paredes pulverulentas (que soltam pó branco na mão) ou reboco novo curado, aplique fundo preparador de paredes antes da massa corrida ou acrílica. Lixe com lixa fina para nivelar, remova toda a poeira com pano levemente úmido e só então comece a pintura.",
            ]),
            ("Quais cuidados na aplicação evitam manchas e marcas de rolo?", [
                "Proteja piso, rodapés e espelhos de tomadas com lona e fita crepe boa, removendo a fita antes que a última demão seque totalmente para não puxar película.",
                "Dilua a tinta exatamente na proporção do rótulo do fabricante e respeite o intervalo de secagem entre demãos. Tentar cobrir tudo em uma única demão grossa deixa marcas de rolo e escorrimentos.",
            ]),
        ],
        "steps": [
            ("Identificar e sanar origem da umidade", "Verifique telhado, calhas, rejuntes externos e encanamentos antes de preparar a superfície."),
            ("Raspar, limpar e secar bem", "Remova partes soltas, trate fungos com ventilação e aguarde secagem total da alvenaria."),
            ("Aplicar fundo e nivelar com massa", "Use fundo preparador onde houver pó solto, corrija buracos com massa adequada e lixe suavemente."),
            ("Pintar respeitando diluição e secagem", "Aplique demãos finas e cruzadas seguindo o intervalo do fabricante no rótulo."),
        ],
        "faqs": [
            ("Posso usar massa corrida comum em parede de banheiro ou área externa?", "Não. Massa corrida PVA amolece com umidade. Em banheiros, cozinhas, lavanderias e fachadas externas, use massa acrílica resistente à umidade."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é pular a investigação da infiltração e o fundo preparador, aplicando tinta nova direto sobre parede úmida ou soltando pó."),
            ("Quanto tempo esperar entre uma demão de tinta e outra?", "O intervalo varia conforme o tipo de tinta, temperatura e umidade do ar, geralmente entre 2 e 4 horas em tintas acrílicas à base de água. Confira sempre o rótulo da lata utilizada."),
            ("Quando um problema de infiltração ou telhado exige profissional?", "Chame um profissional quando houver trabalho em telhado inclinado ou alto sem linha de vida, trincas estruturais profundas na alvenaria ou vazamento vindo de tubulação embutida na laje."),
        ],
    },
    "repair_tools": {
        "direct_tpl": (
            "{topic} fica seguro e bem alinhado quando você verifica o tipo de parede, confere por onde passam canos e fios antes de furar e escolhe exatamente a broca e a bucha feitas para aquele material. "
            "Marque com nível, use óculos de proteção e teste a firmeza antes de apoiar peso."
        ),
        "takeaways": [
            "Confira alinhamento de tomadas, registros e torneiras antes de furar para não acertar fios ou canos.",
            "Cada material pede broca específica: wídea para alvenaria, aço rápido para metal e três pontas para madeira.",
            "Parede de drywall exige bucha própria (borboleta ou expansiva), nunca bucha comum de tijolo maciço.",
            "Para portas emperrando, ajuste dobradiças e parafusos frouxos antes de pensar em lixar a madeira.",
        ],
        "speakable_tpl": (
            "Antes de executar {topic_lower}, verifique o tipo de parede e cheque onde passam canos e fios. "
            "Use a broca e a bucha exatas do material, alinhe com nível e faça um teste de firmeza antes de colocar peso."
        ),
        "h2s": [
            ("Como evitar acertar canos ou fios e escolher a fixação certa em {topic_lower}?", [
                "O maior susto em pequenos reparos com furadeira é furar uma parede de cozinha ou banheiro e acertar um cano de água ou conduíte elétrico. Antes de encostar a broca, olhe vertical e horizontalmente a partir de tomadas, interruptores, registros e torneiras (inclusive do outro lado da parede), pois as tubulações costumam seguir linhas retas a partir desses pontos.",
                "Identifique também de que material a parede é feita dando leves batidas com os nós dos dedos. Som oco uniforme costuma indicar drywall (gesso acartonado) ou tijolo furado; som seco e firme indica alvenaria maciça ou concreto.",
                "Use sempre óculos de proteção ao furar ou lixar, prenda cabelos soltos e mantenha a peça bem apoiada sem forçar o peso do corpo sobre a broca.",
            ]),
            ("Qual combinação de broca, bucha e ajuste funciona melhor na prática?", [
                "Para alvenaria e concreto, use broca de wídea (ponta mais larga soldada) com a função impacto ativada apenas quando necessário e sem exagero em tijolo furado para não esfarelar o buraco. Para madeira, use broca de três pontas; para metal, broca de aço rápido (HSS) sem impacto.",
                "Na hora das buchas, respeite o material: bucha universal com anel funciona bem em tijolo furado, enquanto drywall exige bucha borboleta ou metálica específica (e cargas muito pesadas como TVs grandes devem ancorar nos perfis metálicos internos ou com orientação técnica). Em portas que raspam no chão ou rangem, aperte primeiro os parafusos das dobradiças e lubrifique os pinos antes de desgastar a madeira.",
            ]),
            ("Como conferir alinhamento e capacidade de carga com segurança?", [
                "Use nível de bolha ou trena medindo a partir do teto ou piso apenas como conferência, marcando os furos a lápis com calma. Cole um pequeno envelope de papel dobrado com fita crepe logo abaixo do ponto do furo para recolher o pó sem sujar o cômodo.",
                "Depois de apertar os parafusos, aplique uma força moderada de teste antes de pendurar prateleiras com livros ou eletrônicos caros. Se a bucha girar em falso dentro do furo, pare e corrija a fixação.",
            ]),
        ],
        "steps": [
            ("Checar tubulações e material da parede", "Observe tomadas, registros e o verso da parede; confirme se a base é alvenaria, concreto ou drywall."),
            ("Escolher broca e bucha exatas", "Combine diâmetro da broca com o número da bucha e o parafuso indicado na embalagem."),
            ("Marcar com nível e furar reto", "Use óculos de proteção, marque os pontos nivelados e perfure perpendicularmente sem balançar a furadeira."),
            ("Fixar e testar firmeza", "Insira a bucha rente à parede, aperte o parafuso sem espanar e teste a resistência antes de colocar carga."),
        ],
        "faqs": [
            ("Posso usar a função martelete (impacto) da furadeira em azulejo ou drywall?", "Não. O impacto trinca azulejos e destrói o drywall. Em azulejo, cole fita crepe no ponto, fure sem impacto com broca adequada até atravessar o esmalte e só ative o impacto se encontrar alvenaria dura atrás."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é usar broca maior do que a bucha, deixar a furadeira torta alargando o furo ou instalar prateleira pesada em drywall usando bucha comum de plástico."),
            ("Como corrigir quando a bucha gira em falso dentro do furo?", "Retire o conjunto e troque por uma bucha de modelo próprio para tijolo oco/drywall ou de diâmetro imediatamente superior compatível com a carga. Em furos muito danificados, preencha com massa apropriada e faça novo ponto ao lado."),
            ("Como lubrificar dobradiça que range sem sujar a porta?", "Use spray de silicone ou grafite em pó em pequena quantidade nos pinos da dobradiça, movimentando a porta algumas vezes e limpando o excesso com pano seco. Evite óleo de cozinha, que gruda poeira e engrossa com o tempo."),
        ],
    },
    "bees_start": {
        "direct_tpl": (
            "{topic} começa respeitando a biodiversidade local: escolha apenas espécies de abelhas sem ferrão nativas da sua região, adquira colônias fortes de meliponicultores regularizados e confira a legislação ambiental do seu estado e município antes de instalar a primeira caixa."
        ),
        "takeaways": [
            "Abelhas nativas sem ferrão não ferroam, polinizam plantas locais e convivem bem com casas e quintais.",
            "Crie apenas espécies de ocorrência natural na sua região climática para proteger a fauna nativa.",
            "Adquira o primeiro enxame de criador confiável e verifique as regras ambientais locais vigentes.",
            "Estude a biologia da espécie escolhida nas publicações da Embrapa antes de comprar a caixa.",
        ],
        "speakable_tpl": (
            "Para começar em {topic_lower}, escolha uma espécie nativa da sua região como jataí, mandaçaia ou uruçu conforme o clima local. "
            "Compre a primeira colônia de criador regularizado, respeite as regras ambientais do seu estado e estude o manejo antes de mexer no enxame."
        ),
        "h2s": [
            ("O que torna {topic_lower} possível mesmo em quintais e áreas urbanas?", [
                "As abelhas indígenas sem ferrão (meliponíneos) têm o ferrão atrofiado e não oferecem o risco de acidentes graves associado às abelhas africanizadas (Apis mellifera). Por isso, espécies mansas e adaptáveis como a jataí (Tetragonisca angustula) convivem com tranquilidade em quintais, varandas protegidas e pequenos jardins.",
                "Antes de escolher a espécie pela cor do mel ou por vídeos da internet, respeite uma regra central recomendada pela Embrapa: crie somente espécies que ocorrem naturalmente na sua região. Introduzir uma espécie de outro bioma prejudica a fauna local e costuma gerar colônias fracas que sofrem com frio ou calor fora do seu ambiente.",
                "Na meliponicultura, o ritmo é da natureza, não da pressa. Tempo aqui se mede em estações do ano e floradas, não em dias.",
            ]),
            ("Como avaliar uma colônia saudável e conferir a parte legal?", [
                "Ao adquirir sua primeira colônia, dê preferência a meliponicultores experientes da sua região que ofereçam enxames já estabilizados em caixa racional, com boa movimentação de campeiras na entrada, discos de cria saudáveis e reservas visíveis de mel e pólen.",
                "Verifique sempre as exigências ambientais do órgão estadual do seu estado e das normas do CONAMA/IBAMA aplicáveis ao número de colônias e ao transporte de enxames. As regras variam conforme a unidade da federação e devem ser conferidas na data da aquisição.",
            ]),
            ("Qual preparo mínimo ter em casa antes de a caixa chegar?", [
                "Defina o local definitivo da caixa antes de buscar o enxame: um ponto abrigado de vento forte e chuva direta, com sol suave da manhã e acesso a flores e água limpa por perto. Evite mudar a caixa de lugar toda semana, pois as abelhas memorizam o ponto exato de retorno.",
                "Converse com vizinhos se morar em área densa, explicando que são abelhas nativas sem ferrão, e mantenha a entrada voltada para uma área livre de passagem constante de pessoas.",
            ]),
        ],
        "steps": [
            ("Confirmar espécies nativas da região", "Pesquise na literatura da Embrapa quais espécies ocorrem naturalmente no seu estado e clima."),
            ("Checar regras ambientais locais", "Verifique no órgão ambiental estadual as normas vigentes para criação e transporte."),
            ("Preparar o suporte antes do enxame", "Instale suporte firme com proteção contra formigas, chuva direta e sol forte da tarde."),
            ("Observar por 30 dias sem pressa", "Após instalar a colônia, observe o fluxo de entrada e saída sem abrir a caixa desnecessariamente."),
        ],
        "faqs": [
            ("Abelhas sem ferrão realmente não picam crianças ou animais?", "Elas possuem ferrão atrofiado e não ferroam. Algumas espécies mais defensivas podem beliscar levemente ou enrolar nos cabelos se a caixa for aberta bruscamente, enquanto espécies como a jataí são muito dóceis."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é comprar uma espécie que não pertence ao clima da região, abrir a caixa toda semana por curiosidade ou comprar enxame recém-dividido e fraco demais para sobreviver."),
            ("Posso criar abelhas sem ferrão em apartamento?", "Em varandas abertas com flores por perto e boa proteção contra vento e chuva, algumas pessoas criam espécies pequenas e mansas como a jataí, desde que respeitem as regras do condomínio e o conforto dos vizinhos."),
            ("Preciso de autorização para ter poucas caixas em casa?", "As normas brasileiras distinguem pequenas criações amadoras de empreendimentos comerciais, mas regras de cadastro, transporte e origem das colônias variam por estado. Confira sempre no órgão ambiental do seu estado antes de iniciar."),
        ],
    },
    "bees_hives": {
        "direct_tpl": (
            "{topic} garante conforto térmico e longevidade para o enxame quando você usa medidas internas compatíveis com a espécie, madeira seca sem verniz tóxico por dentro e um local abrigado de vento encanado e sol forte da tarde."
        ),
        "takeaways": [
            "O tamanho interno da caixa racional deve respeitar o volume natural do ninho de cada espécie.",
            "Nunca pinte nem envernize o interior da caixa; use madeira seca, bem vedada e com boa espessura.",
            "Posicione o meliponário com sol brando da manhã, sombra à tarde e proteção contra chuva direta.",
            "Na transferência de isca para caixa definitiva, proteja os discos de cria e reduza frestas contra forídeos.",
        ],
        "speakable_tpl": (
            "Para acertar em {topic_lower}, use madeira seca sem produto químico interno e medidas adequadas à espécie criada. "
            "Instale a caixa em local protegido do sol da tarde e do vento forte, com atenção total à vedação durante transferências."
        ),
        "h2s": [
            ("Como escolher modelo, medidas e madeira em {topic_lower}?", [
                "A caixa racional (como o modelo modular INPA) existe para facilitar o manejo respeitoso sem destruir o ninho a cada inspeção. Porém, uma caixa grande demais obriga um enxame pequeno a gastar energia excessiva para aquecer o ninho, enquanto uma caixa apertada limita o crescimento de espécies maiores como uruçu e mandaçaia.",
                "Prefira madeira seca, resistente e sem cheiro forte de resina tóxica, com paredes de boa espessura (geralmente entre 2 cm e 4 cm conforme a espécie e o frio da região) para isolamento térmico. Deixe o interior totalmente natural; qualquer pintura protetora fica restrita ao lado externo, com tinta à base de água bem seca antes do uso.",
                "Confira sempre as medidas internas recomendadas pela Embrapa para a espécie exata que você cria, pois jataí, mandaçaia e uruçu têm necessidades muito diferentes.",
            ]),
            ("Onde posicionar a caixa para a colônia trabalhar forte?", [
                "O ponto ideal recebe sol suave no começo da manhã (que ajuda a aquecer a colônia para sair cedo ao campo) e fica protegido do sol forte da tarde e da chuva batida. Evite corredores de vento frio encanado e locais muito próximos a lâmpadas acesas à noite, que desorientam as abelhas.",
                "Mantenha distância segura entre caixas da mesma espécie para reduzir brigas por confusão de entrada, e instale o suporte em altura confortável para observação sem esforço.",
            ]),
            ("Quais cuidados salvam a colônia durante a transferência?", [
                "Transfira enxames capturados em iscas apenas quando a colônia estiver forte, em dia quente, seco e sem vento, na época favorável da sua região. Mantenha os discos de cria na mesma posição horizontal original, sem virá-los de cabeça para baixo, e evite romper potes de pólen e mel dentro da caixa nova.",
                "Após fechar a caixa, vede frestas com fita crepe externa para impedir a entrada de forídeos enquanto as próprias abelhas propolisam o novo lar.",
            ]),
        ],
        "steps": [
            ("Conferir medidas para a espécie", "Valide o volume interno do ninho e a espessura da madeira conforme recomendações técnicas da espécie."),
            ("Escolher local abrigado", "Garanta sol da manhã, sombra à tarde, abrigo de chuva e distância de luz noturna."),
            ("Preparar ferramentas limpas", "Separe formão limpo, fita crepe, acetato transparente e suporte firme antes de abrir a isca."),
            ("Vedar e monitorar após transferir", "Preserve a posição da cria, feche frestas externas e acompanhe a entrada nos dias seguintes."),
        ],
        "faqs": [
            ("Posso passar verniz ou óleo queimado por dentro da caixa de abelhas?", "Nunca. Produtos químicos no interior da caixa podem intoxicar o enxame e contaminar mel e própolis. Mantenha a madeira interna crua e seca; proteção externa deve usar tinta atóxica à base de água bem curada."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é fazer transferência em dia frio ou chuvoso, estourar potes de pólen dentro da caixa atraindo forídeos ou deixar a caixa exposta ao sol forte da tarde."),
            ("Quanto tempo depois da captura na isca posso transferir o enxame?", "Aguarde a colônia se fortalecer bem, normalmente entre 45 e 90 dias conforme a espécie e a florada da estação, evitando transferências no inverno rigoroso."),
            ("Como evitar que o calor excessivo derreta a cera dentro da caixa?", "Use paredes de madeira grossas, cobertura com telhado ventilado que crie sombra sobre a tampa e evite exposição direta ao sol entre 11h e 16h."),
        ],
    },
    "bees_management": {
        "direct_tpl": (
            "{topic} protege a saúde do meliponário quando toda intervenção respeita a força da colônia, a estação certa e a higiene rigorosa. "
            "Nunca use veneno perto das caixas, controle forídeos com prevenção e armadilhas simples e só faça divisão ou alimentação de apoio quando houver necessidade real."
        ),
        "takeaways": [
            "Só multiplique colônias muito fortes, na época de boa florada e temperatura favorável na sua região.",
            "Higiene rigorosa ao abrir a caixa e não romper potes de pólen são as melhores defesas contra forídeos.",
            "Nunca aplique inseticida ou veneno de formiga perto do meliponário; use barreiras físicas nos suportes.",
            "Alimentação de apoio é socorro pontual na entressafra, nunca substituta de flores nativas.",
        ],
        "speakable_tpl": (
            "Em {topic_lower}, prevenção vale muito mais do que remédio. "
            "Respeite a estação para fazer divisões, mantenha higiene total para evitar forídeos e proteja os suportes contra formigas usando barreiras físicas sem veneno."
        ),
        "h2s": [
            ("Quando intervir e quando deixar a colônia trabalhar em paz em {topic_lower}?", [
                "Um dos maiores aprendizados na meliponicultura é saber que abrir a caixa toda semana enfraquece o enxame. Cada abertura quebra a vedação de própolis, derruba a temperatura interna do ninho e libera o cheiro do pólen que atrai a mosquinha forídeo.",
                "Divisões de colônias (como jataí, mandaçaia ou uruçu) só devem acontecer na estação quente com oferta abundante de flores, usando colônias-mãe realmente populosas, com discos de cria maduros (claros e prontos para nascer) e boas reservas de alimento. Cada espécie tem particularidades na presença de células reais que precisam ser conferidas antes de separar os módulos.",
                "Já a alimentação de apoio com xarope apropriado entra apenas em períodos de escassez severa, pós-divisão ou recuperação de enxames debilitados, sempre em pequenas quantidades consumidas rapidamente para não fermentar.",
            ]),
            ("Como prevenir forídeos, formigas e predadores sem usar veneno?", [
                "O forídeo é o inimigo que mais derruba colônias recém-manejadas. A prevenção começa na bancada: manipule com delicadeza para não esmagar potes de pólen, limpe sobras imediatamente e vede frestas externas com fita após o manejo. Se notar presença de forídeos dentro da caixa, use armadilhas internas com vinagre de maçã conforme a técnica recomendada pela Embrapa.",
                "Contra formigas, lagartixas e aranhas, jamais pulverize inseticida perto do meliponário, pois o veneno mata as próprias abelhas. Use barreiras físicas nos pés do suporte (como copos com óleo mineral ou graxa protegida do contato das abelhas) e mantenha a vegetação encostada nos suportes aparada.",
            ]),
            ("Como registrar o histórico de cada caixa para tomar decisões melhores?", [
                "Numere cada caixa e anote em um caderno simples a data de aquisição ou divisão, a espécie, as revisões feitas e a resposta do enxame em cada estação. Esse histórico mostra quais colônias são mais fortes e evita repetir erros de calendário no ano seguinte.",
            ]),
        ],
        "steps": [
            ("Avaliar estação e força do enxame", "Observe movimentação externa e clima antes de decidir abrir a caixa para divisão ou manejo."),
            ("Aplicar higiene e vedação total", "Evite romper potes de pólen, faça o procedimento rápido e vede frestas externas imediatamente."),
            ("Instalar barreiras físicas sem veneno", "Proteja os suportes contra formigas e use armadilha de vinagre se houver sinal de forídeos."),
            ("Anotar o manejo no caderno", "Registre data, condição observada e evolução da colônia nas semanas seguintes."),
        ],
        "faqs": [
            ("O que nunca dar na alimentação de apoio das abelhas sem ferrão?", "Nunca ofereça mel de origem desconhecida (pode transmitir doenças ou fermentar), açúcar mascavo escuro em excesso ou xarope fermentado/azedo deixado dias no alimentador."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é dividir colônias fracas ou fora da estação de florada, ou deixar pólen exposto após a abertura atraindo infestação de forídeos."),
            ("Como saber se uma colônia está pronta para divisão?", "A colônia está pronta quando apresenta grande fluxo de campeiras, ninho cheio com discos maduros bem formados, reservas fartas de alimento e clima quente com florada ativa na região."),
            ("Como proteger as caixas de formigas sem usar veneno?", "Apoie as caixas em suportes individuais isolados de muros e galhos, usando barreiras físicas nos pés (como protetor com óleo ou graxa fora do alcance das abelhas) e revisando a limpeza periodicamente."),
        ],
    },
    "bees_harvest": {
        "direct_tpl": (
            "{topic} exige respeito às reservas da colônia e higiene de alimento: colha apenas da melgueira cheia no auge da florada, deixe mel e pólen suficientes para o enxame atravessar a entressafra e refrigere o mel de abelhas nativas para evitar fermentação indesejada."
        ),
        "takeaways": [
            "O mel de abelhas sem ferrão tem maior teor de umidade e precisa de higiene rigorosa e refrigeração após a colheita.",
            "Colha apenas de melgueiras maduras, deixando reserva alimentar intacta no ninho para a entressafra.",
            "Use seringas ou bombas higienizadas dedicadas exclusivamente à colheita, sem espremer os potes com as mãos.",
            "Plantar espécies floríferas nativas garante alimento contínuo ao longo do ano inteiro.",
        ],
        "speakable_tpl": (
            "Para acertar em {topic_lower}, colha apenas de melgueiras cheias deixando reserva para a colônia. "
            "Use utensílios higienizados sem espremer potes de pólen, mantenha o mel refrigerado e invista em flores nativas para o ano todo."
        ),
        "h2s": [
            ("Como funciona a organização dos potes e o momento certo de {topic_lower}?", [
                "Diferente das abelhas com ferrão que usam favos hexagonais, as abelhas nativas armazenam mel e pólen (samburá) em potes arredondados de cerume. Na caixa racional bem estruturada, o ninho fica na parte inferior e o excedente de mel se acumula na melgueira superior.",
                "A regra ética e técnica da colheita é simples: nunca retire alimento do ninho e nunca colha às vésperas do inverno ou de períodos secos prolongados. Só faça a coleta quando a melgueira estiver bem cheia de potes fechados (maduros) e a florada da região estiver forte.",
                "Planejar a pastagem meliponícola com plantas que florescem em meses diferentes do ano reduz a dependência de alimentação artificial e aumenta naturalmente a saúde das colônias.",
            ]),
            ("Quais cuidados de higiene e conservação protegem o mel e o geoprópolis?", [
                "O mel de abelhas sem ferrão possui teor de água naturalmente mais alto do que o mel de Apis. Por isso, qualquer contaminação por poeira, mãos ou potes de pólen rompidos acelera a fermentação. Colha em ambiente limpo, usando seringa limpa ou sugador específico, furando cuidadosamente apenas os potes de mel fechados.",
                "Envase em vidros esterilizados bem vedados e conserve na geladeira, salvo quando adotar técnicas específicas de maturação ou desumidificação documentadas em literatura técnica da Embrapa. Na coleta de própolis ou geoprópolis, retire apenas pequenos excessos sem comprometer a vedação protetora da caixa.",
            ]),
            ("Como montar um calendário simples de floradas na sua região?", [
                "Observe mensalmente quais árvores, arbustos e ervas do seu quintal e bairro recebem mais visitas das suas abelhas (como manjericão, cosmos, amor-agarradinho, ipês e frutíferas nativas). Anote os meses de pico e os meses de vazio para plantar novas espécies que cubram justamente os períodos de escassez.",
            ]),
        ],
        "steps": [
            ("Avaliar reservas da colônia", "Confirme que a melgueira está cheia de potes fechados e que a estação oferece boa florada."),
            ("Higienizar utensílios e vidros", "Lave e seque bem seringas, sugadores e frascos de vidro antes de abrir a melgueira."),
            ("Coletar sem romper pólen", "Perfure apenas potes de mel fechados na melgueira, preservando o ninho e os potes de pólen."),
            ("Vedar, rotular e refrigerar", "Identifique o vidro com espécie e data da colheita e armazene sob refrigeração."),
        ],
        "faqs": [
            ("Por que o mel de abelhas sem ferrão precisa ficar na geladeira?", "Porque ele contém mais água naturalmente (muitas vezes acima de 25%, variando por espécie) e fermenta com facilidade em temperatura ambiente se não passar por conservação refrigerada ou processo controlado."),
            ("Qual é o erro mais comum em {topic_lower}?", "O erro mais comum é colher cedo demais em colônias jovens, furar potes de pólen misturando tudo ao mel ou deixar a colônia sem reservas antes de uma seca ou inverno."),
            ("Quanto de mel devo deixar para as abelhas na colheita?", "Deixe sempre todos os potes do ninho intactos e colha apenas parte do excedente da melgueira. Na dúvida, deixe mais alimento para a colônia do que você imagina ser necessário."),
            ("Quais plantas ajudam a alimentar abelhas nativas em espaços pequenos?", "Vasos e canteiros com manjericão, alecrim, lavanda, cosmos, margaridão e amor-agarradinho oferecem pólen e néctar constantes mesmo em quintais pequenos ou varandas ensolaradas."),
        ],
    },
}


def classify_subtopic(niche: str, slug: str, title: str) -> str:
    h = norm(f"{slug} {title}")
    if niche == "Homelab / Self-hosting / NAS":
        if any(k in h for k in ["immich", "jellyfin", "plex", "midia", "foto", "nextcloud", "calibre", "audiobook", "musica", "paperless"]):
            return "homelab_media"
        if any(k in h for k in ["nas", "raid", "truenas", "zfs", "disco", "hd", "ssd", "backup", "armazenamento", "baia", "smart"]):
            return "homelab_nas"
        if any(k in h for k in ["docker", "proxmox", "container", "vm", "virtualiz", "vaultwarden", "pi-hole", "adguard", "self-hosting", "servico", "wiki", "homebox", "portainer"]):
            return "homelab_containers"
        return "homelab_infra"
    if niche == "Automação Residencial Local (sem nuvem)":
        if any(k in h for k in ["zigbee", "z-wave", "thread", "matter", "coordenador", "protocolo", "mesh", "mqtt", "esphome"]):
            return "smarthome_protocols"
        if any(k in h for k in ["lampada", "interruptor", "rele", "luz", "iluminacao", "presenca", "movimento", "cena", "botao"]):
            return "smarthome_lighting"
        if any(k in h for k in ["tomada", "energia", "ar-condicionado", "infravermelho", "cortina", "persiana", "irrigacao", "aquario", "clima", "temperatura", "umidade", "solar"]):
            return "smarthome_climate"
        return "smarthome_security"
    if niche == "Segurança Digital Prática":
        if any(k in h for k in ["senha", "2fa", "duas-etapas", "passkey", "cofre", "vazadas", "autenticacao", "chave"]):
            return "security_auth"
        if any(k in h for k in ["pix", "phishing", "golpe", "fraude", "whatsapp", "idoso", "crianca", "compra", "falso", "engenharia"]):
            return "security_scams"
        if any(k in h for k in ["celular", "roubado", "android", "iphone", "wi-fi-publico", "viagem", "sim", "backup-do-celular"]):
            return "security_mobile"
        return "security_network"
    if niche == "Genealogia / História da Família":
        if any(k in h for k in ["igreja", "paroqu", "batismo", "curia", "paleografia", "religios", "casamento-e-obito-paroquial"]):
            return "genealogy_church"
        if any(k in h for k in ["imigracao", "navio", "hospedaria", "certid", "cartorio", "arquivo-nacional", "passaporte", "estrangeiro", "italiana", "portuguesa", "japonesa", "alema", "sobrenome"]):
            return "genealogy_civil"
        if any(k in h for k in ["entrevist", "avos", "foto", "digitalizar", "organizar-o-arquivo", "cemiterio", "lapide", "carta", "diario"]):
            return "genealogy_oral"
        return "genealogy_method"
    if niche == "Reparo Doméstico / Manutenção da Casa":
        if any(k in h for k in ["torneira", "vaso", "sifao", "ralo", "caixa-d-agua", "vazamento", "silicone", "rejunte", "hidraul", "registro", "cano", "pia", "chuveiro-pingando"]):
            return "repair_plumbing"
        if any(k in h for k in ["chuveiro", "tomada", "disjuntor", "eletric", "fio", "fiacao", "dr", "luminaria", "interruptor"]):
            return "repair_electrical"
        if any(k in h for k in ["pintura", "mofo", "infiltracao", "goteira", "telhado", "parede", "umidade", "massa", "trinca", "calha"]):
            return "repair_walls"
        return "repair_tools"
    # Meliponicultura
    if any(k in h for k in ["iniciante", "especie", "jatai", "mandacaia", "urucu", "comprar", "legal", "legislacao", "ibama", "associac"]):
        return "bees_start"
    if any(k in h for k in ["caixa", "meliponario", "onde-instalar", "transferencia", "isca", "madeira", "inpa", "suporte", "abrigo"]):
        return "bees_hives"
    if any(k in h for k in ["divisao", "alimentacao", "forideo", "formiga", "lagartixa", "aranha", "inimigo", "praga", "manejo", "rainha", "revisao", "inverno"]):
        return "bees_management"
    return "bees_harvest"


def fit_meta_title(topic: str) -> str:
    topic = no_emdash(topic)
    candidates = [
        f"{topic}: guia prático | PratiGuide",
        f"{topic}: passo a passo | PratiGuide",
        f"{topic} | PratiGuide",
        f"{topic}: como fazer sem erro",
        f"{topic}: guia prático e seguro",
    ]
    for c in candidates:
        if 50 <= len(c) <= 60:
            return c
    suffix = " | PratiGuide"
    room = 60 - len(suffix)
    if len(topic) <= room:
        base = f"{topic}: guia prático"
        if len(base) + len(suffix) <= 60:
            return (base + suffix)[:60]
        return (topic + suffix)[:60]
    cut = topic[:room].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return f"{cut}{suffix}"[:60]


def fit_meta_desc(topic: str, direct: str) -> str:
    base = no_emdash(direct)
    if 120 <= len(base) <= 160:
        return base
    if len(base) > 160:
        cut = base[:159].rsplit(" ", 1)[0].rstrip(" ,;:-")
        if not cut.endswith("."):
            cut += "."
        return cut
    extra = f" Veja o guia completo de {topic.lower()} com fontes oficiais."
    combined = (base + extra)[:160]
    return combined


def text_node(text: str, fmt: int = 0) -> dict[str, Any]:
    return {"mode": "normal", "text": clean_inline(text), "type": "text", "style": "", "detail": 0, "format": fmt, "version": 1}


def link_node(label: str, url: str) -> dict[str, Any]:
    return {
        "type": "link",
        "version": 3,
        "fields": {"url": url, "newTab": False, "linkType": "custom"},
        "format": "",
        "indent": 0,
        "direction": None,
        "children": [text_node(no_emdash(label))],
    }


def paragraph(*children: str | dict[str, Any]) -> dict[str, Any]:
    nodes = [text_node(c) if isinstance(c, str) else c for c in children]
    return {
        "type": "paragraph",
        "format": "",
        "indent": 0,
        "version": 1,
        "children": nodes,
        "direction": None,
        "textFormat": 0,
        "textStyle": "",
    }


def heading(text: str, tag: str = "h2") -> dict[str, Any]:
    return {
        "tag": tag,
        "type": "heading",
        "format": "",
        "indent": 0,
        "version": 1,
        "children": [text_node(text)],
        "direction": None,
    }


def rich_text(children: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "root": {
            "type": "root",
            "format": "",
            "indent": 0,
            "version": 1,
            "children": children,
            "direction": None,
        }
    }


# Flagship custom overrides for exact posts highlighted by user (Immich #67 and Registros de igreja #64)
CUSTOM_OVERRIDES: dict[int, dict[str, Any]] = {
    67: {
        "title": "Immich em casa: alternativa ao Google Fotos com busca rápida",
        "direct": (
            "Immich é um servidor open source de fotos e vídeos que substitui o Google Fotos no seu próprio hardware, mantendo upload automático do celular, linha do tempo e busca por objetos e rostos na rede local. "
            "Instale via Docker Compose com volumes separados, teste a restauração do banco Postgres e valide o backup antes de migrar seu acervo."
        ),
        "takeaways": [
            "Immich roda localmente via Docker Compose com aplicativo nativo para Android e iPhone.",
            "Separar o volume de biblioteca de fotos do banco PostgreSQL simplifica backups e migrações.",
            "Fixar versões no compose.yml evita surpresas em atualizações de um projeto com evolução rápida.",
            "Teste restaurar o dump do banco e uma pasta de fotos antes de cancelar a nuvem atual.",
        ],
        "speakable": (
            "O Immich permite guardar fotos e vídeos no seu próprio servidor em casa com backup automático do celular e busca inteligente local. "
            "Suba com Docker Compose, separe os volumes de mídia e banco de dados e teste a restauração antes de abandonar a nuvem."
        ),
    },
    64: {
        "title": "Registros de igreja antes do cartório: batismo, casamento e óbito",
        "direct": (
            "No Brasil anterior a 1889, nascimentos, casamentos e óbitos eram lavrados em livros paroquiais da Igreja Católica, não em cartórios civis. "
            "Para encontrar seus antepassados nesse período, consulte os livros digitalizados no FamilySearch, identifique a freguesia histórica pela certidão civil mais antiga e anote livro, folha e padrinhos."
        ),
        "takeaways": [
            "O registro civil brasileiro começou em 1889; antes disso, a Igreja era a fonte oficial dos atos.",
            "Assentos de batismo costumam trazer pais, quatro avós, freguesia de origem e nomes dos padrinhos.",
            "Pesquise primeiro os microfilmes gratuitos do FamilySearch antes de solicitar buscas em cúrias diocesanas.",
            "Transcreva a grafia original do livro e cite sempre paróquia, número do livro e folha consultada.",
        ],
        "speakable": (
            "Antes de 1889 no Brasil, batismos, casamentos e óbitos ficavam nos livros das paróquias. "
            "Comece pela certidão civil mais antiga da família para descobrir a freguesia certa, busque os livros digitalizados no FamilySearch e registre livro e folha de cada achado."
        ),
    },
}


def build_article_payload(row: dict[str, Any]) -> dict[str, Any]:
    num = row["number"]
    niche = row["niche"]
    title = no_emdash(row["title"])
    topic = clean_topic(row["keyword"], title)
    topic_lower = topic[0].lower() + topic[1:] if not re.match(r"^(NAS|RAID|VPN|DNS|SSH|Wi-Fi|Home Assistant|Docker|Immich|Jellyfin|Nextcloud|Proxmox|TrueNAS|Pi-hole|Vaultwarden|Zigbee|Thread|Matter|Z-Wave|Pix|Passkeys|FamilySearch)", topic) else topic

    subtopic = classify_subtopic(niche, row["slug"], title)
    prof = SUBTOPIC_PROFILES[subtopic]
    override = CUSTOM_OVERRIDES.get(num, {})

    final_title = override.get("title", title)
    if len(final_title) > 70:
        final_title = final_title[:69].rsplit(" ", 1)[0].rstrip(" ,;:-")

    direct = no_emdash(override.get("direct", prof["direct_tpl"].format(topic=topic, topic_lower=topic_lower)))
    takeaways = [no_emdash(t) for t in override.get("takeaways", prof["takeaways"])]
    speakable = no_emdash(override.get("speakable", prof["speakable_tpl"].format(topic=topic, topic_lower=topic_lower)))
    meta_title = fit_meta_title(topic)
    meta_desc = fit_meta_desc(topic, direct)

    link1 = parse_internal_link(row["link1"])
    link2 = parse_internal_link(row["link2"])
    link3 = parse_internal_link(row["link3"])
    sources = SOURCES[niche]

    # Build topic-specific Lexical body
    nodes: list[dict[str, Any]] = []
    for sec_idx, (h2_tpl, paras) in enumerate(prof["h2s"]):
        nodes.append(heading(no_emdash(h2_tpl.format(topic=topic, topic_lower=topic_lower)), "h2"))
        for p_idx, p_tpl in enumerate(paras):
            p_text = no_emdash(p_tpl.format(topic=topic, topic_lower=topic_lower))
            if sec_idx == 0 and p_idx == len(paras) - 1:
                nodes.append(
                    paragraph(
                        p_text + " Para ver o panorama completo deste tema no portal, consulte ",
                        link_node(link1[0], link1[1]),
                        " e a página da categoria ",
                        link_node(link3[0], link3[1]),
                        ".",
                    )
                )
            elif sec_idx == len(prof["h2s"]) - 1 and p_idx == len(paras) - 1:
                nodes.append(
                    paragraph(
                        p_text + " Quando terminar esta etapa, avance para o guia relacionado ",
                        link_node(link2[0], link2[1]),
                        " para continuar na sequência certa sem abrir projetos paralelos.",
                    )
                )
            else:
                nodes.append(paragraph(p_text))

    # Contextual entities & sources section
    terms = [no_emdash(t.strip()) for t in row["entities"].split(";") if t.strip()][:6]
    terms_str = ", ".join(terms)
    nodes.append(heading(no_emdash(f"Fontes oficiais e termos essenciais de {topic_lower}"), "h2"))
    nodes.append(
        paragraph(
            f"Ao pesquisar documentação complementar sobre {topic_lower}, use os termos exatos do glossário ({terms_str}) para encontrar guias oficiais sem ruído. "
            "Para conferir procedimentos e limites atualizados, consulte ",
            link_node(sources[0]["title"], sources[0]["url"]),
            ", ",
            link_node(sources[1]["title"], sources[1]["url"]),
            " e ",
            link_node(sources[2]["title"], sources[2]["url"]),
            f" (referências verificadas em {row['date']}).",
        )
    )
    nodes.append(
        paragraph(
            "Preços, versões de software, disponibilidade de modelos e regras estaduais ou municipais mudam ao longo do tempo. "
            "Sempre confira a versão vigente no manual oficial do fabricante ou no órgão competente na data em que você for executar o procedimento."
        )
    )

    steps_items = [
        {"title": no_emdash(s_title), "description": no_emdash(s_desc)}
        for s_title, s_desc in prof["steps"]
    ]
    faq_items = [
        {
            "question": no_emdash(q_tpl.format(topic=topic, topic_lower=topic_lower)),
            "answer": no_emdash(a_tpl.format(topic=topic, topic_lower=topic_lower)),
        }
        for q_tpl, a_tpl in prof["faqs"]
    ]

    next_step_text = no_emdash(
        f"Aplique o primeiro passo prático de {topic_lower} e valide o resultado antes de expandir. "
        f"Em seguida, avance para {link2[0]} ou explore todos os guias em {link3[0]}."
    )

    content_blocks = [
        {"blockType": "richText", "body": rich_text(nodes)},
        {"blockType": "steps", "title": no_emdash(f"Passo a passo prático: {topic}"), "items": steps_items},
        {"blockType": "faq", "items": faq_items},
        {"blockType": "sources", "items": sources},
        {
            "blockType": "richText",
            "body": rich_text([
                heading("Próximo passo", "h2"),
                paragraph(
                    f"Execute o primeiro passo de {topic_lower} e confirme o resultado antes de mudar outra variável. "
                    "Para seguir a trilha completa, leia ",
                    link_node(link2[0], link2[1]),
                    " e consulte ",
                    link_node(link3[0], link3[1]),
                    ".",
                ),
            ]),
        },
    ]

    return {
        "number": num,
        "slug": row["slug"],
        "publishedAt": f"{row['date']}T12:00:00.000Z",
        "lastFactCheckedAt": f"{row['date']}T12:00:00.000Z",
        "title": final_title,
        "excerpt": meta_desc,
        "seo": {
            "metaTitle": meta_title,
            "metaDescription": meta_desc,
            "noIndex": False,
        },
        "answer": {
            "targetQuestion": no_emdash(row["question"]),
            "directAnswer": direct,
            "keyTakeaways": [{"text": t} for t in takeaways],
            "speakableSummary": speakable,
        },
        "content": content_blocks,
    }


def main() -> None:
    wb = load_workbook(WORKBOOK_PATH, read_only=True, data_only=True)
    ws = wb["Calendário"]
    rows_iter = ws.iter_rows(min_row=3, values_only=True)
    bundle = []
    for raw in rows_iter:
        if not raw[0]:
            continue
        dt = raw[1]
        iso_date = dt.date().isoformat() if isinstance(dt, datetime) else (dt.isoformat() if isinstance(dt, date) else str(dt)[:10])
        row = {
            "number": int(raw[0]),
            "date": iso_date,
            "niche": str(raw[6]),
            "title": str(raw[7]),
            "intent": str(raw[8]),
            "format": str(raw[9]),
            "keyword": str(raw[11]),
            "slug": str(raw[12]),
            "entities": str(raw[15] or ""),
            "question": str(raw[18] or ""),
            "link1": str(raw[26] or ""),
            "link2": str(raw[27] or ""),
            "link3": str(raw[28] or ""),
        }
        bundle.append(build_article_payload(row))

    # Strict zero em-dash assertion across all 300 items
    serialized = json.dumps(bundle, ensure_ascii=False)
    if "—" in serialized:
        raise RuntimeError("Em-dash detected in generated bundle!")
    print(serialized)


if __name__ == "__main__":
    main()
