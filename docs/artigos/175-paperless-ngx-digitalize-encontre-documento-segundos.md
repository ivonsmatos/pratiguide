# Paperless-ngx: digitalize e encontre qualquer documento em segundos

**Resposta direta:** O Paperless-ngx é um gerenciador de documentos self-hosted de código aberto que transforma pilhas de contas, notas fiscais, exames médicos, contratos, recibos de Imposto de Renda e manuais em um arquivo pesquisável no seu próprio servidor em casa. Ao jogar um PDF ou foto do celular na pasta de entrada (consume), ele executa OCR automático em português (via Tesseract), converte o documento para PDF/A de longa duração, classifica automaticamente por remetente, tipo e tags e permite encontrar qualquer palavra dentro de milhares de páginas em menos de um segundo sem depender da nuvem de terceiros.

## Pontos-chave

1. O grande diferencial do Paperless-ngx não é apenas guardar PDFs em pastas, mas **ler o texto dentro de fotos e PDFs escaneados (OCR em português)** para que você busque "geladeira Electrolux" ou "exame colesterol 2024" e ache o papel na hora.
2. Ele roda leve em Docker Compose (consome cerca de 400 MB a 1 GB de RAM em repouso, com picos breves durante OCR), funcionando muito bem em um mini PC usado ou Raspberry Pi 4/5 com SSD.
3. Os documentos originais ficam guardados intactos como arquivos PDF comuns no disco (não presos em um formato proprietário fechado), o que facilita backup 3-2-1 e exportação futura caso você mude de sistema.
4. O truque que mantém a casa usando o sistema por anos é o **fluxo de entrada em 10 segundos**: fotografar no celular com um app compatível (como Paperless Mobile ou SwiftScan enviando direto para o servidor) ou jogar o PDF recebido no WhatsApp direto na pasta compartilhada `consume`.
5. Configure o idioma de OCR para português (`PAPERLESS_OCR_LANGUAGE=por` ou `por+eng`) logo no primeiro deploy para reconhecer acentos, cedilhas e termos médicos/fiscais brasileiros com precisão.

## Por que pastas comuns no computador falham para documentos da casa

Quase toda família tenta resolver a papelada criando uma pasta "Documentos" no computador ou no Google Drive com nomes como `conta_luz_03.pdf`, `IMG_4821.jpg` e `exame_sangue_novo_final.pdf`. Dois anos depois, quando a geladeira estraga na garantia ou chega a hora de declarar o Imposto de Renda, ninguém lembra em qual subpasta ficou a nota fiscal ou o recibo médico.

O **Paperless-ngx** resolve essa bagunça com três engrenagens trabalhando juntas:

* **OCR automático (`OCRmyPDF` + `Tesseract`):** pega até uma foto torta tirada do celular de um cupom fiscal e adiciona uma camada de texto pesquisável invisível sobre a imagem, gerando um arquivo padrão arquivístico **PDF/A**.
* **Classificação automática por aprendizado local:** depois que você etiqueta 3 ou 4 contas de luz com o correspondente "Enel" e o tipo "Conta de Energia", o classificador interno (100% local, sem mandar seus documentos para nenhuma IA na nuvem!) passa a sugerir e preencher automaticamente correspondente, tipo e tags nos meses seguintes.
* **Armazenamento organizado no disco (`Storage Paths`):** ele pode renomear e arquivar fisicamente os PDFs em uma árvore limpa (por exemplo, `2025/Imposto_de_Renda/2025-04-12_Recibo_Dentista.pdf`), deixando seu [servidor de arquivos para a família](/pt/servidor-de-arquivos-para-a-familia-pastas-permissoes-e-cotas-simples) impecável.

## Quanto hardware o Paperless-ngx precisa no homelab

Ele é muito mais leve do que o Immich ou o Nextcloud, rodando confortavelmente junto com outros serviços no mesmo mini PC:

| Componente | Mínimo funcional | Recomendado para família | Observação |
| --- | --- | --- | --- |
| **CPU** | 2 núcleos (Raspberry Pi 4 / Celeron) | 4 núcleos x86-64 (Intel N100 / i5 usado) | O OCR usa bastante CPU por 3 a 10 segundos por arquivo; no restante do dia fica perto de 0% |
| **Memória RAM** | 1,5 GB a 2 GB livres | 2 GB a 4 GB livres | Inclui PostgreSQL + Redis + worker do Paperless |
| **Armazenamento** | 20 GB SSD | 50 GB a 200 GB SSD/NAS | 1.000 documentos PDF escaneados ocupam em média apenas 1,5 GB a 3 GB! |

Se você ainda está montando seu primeiro ambiente Docker, siga antes [Docker para iniciantes](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) e [mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa).

## Instalação enxuta com Docker Compose (pronta para português!)

O Paperless-ngx funciona com três containers simples: o broker **Redis**, o banco **PostgreSQL** e o próprio **webserver** do Paperless-ngx. Crie uma pasta `/opt/paperless` no seu servidor e salve um `compose.yaml` fixando versões estáveis (seguindo a boa prática de [atualizar o homelab sem quebrar tudo](/pt/atualizar-o-homelab-sem-quebrar-tudo-rotina-snapshot-e-rollback)):

```yaml
services:
  broker:
    image: docker.io/library/redis:7-alpine
    restart: unless-stopped
    volumes:
      - redisdata:/data

  db:
    image: docker.io/library/postgres:16-alpine
    restart: unless-stopped
    volumes:
      - pgdata:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: paperless
      POSTGRES_USER: paperless
      POSTGRES_PASSWORD: TROQUE_ESTA_SENHA_FORTE

  webserver:
    image: ghcr.io/paperless-ngx/paperless-ngx:2.14.7
    restart: unless-stopped
    depends_on:
      - db
      - broker
    ports:
      - "8000:8000"
    volumes:
      - data:/usr/src/paperless/data
      - media:/usr/src/paperless/media
      - ./export:/usr/src/paperless/export
      - ./consume:/usr/src/paperless/consume
    environment:
      PAPERLESS_REDIS: redis://broker:6379
      PAPERLESS_DBHOST: db
      PAPERLESS_DBNAME: paperless
      PAPERLESS_DBUSER: paperless
      PAPERLESS_DBPASS: TROQUE_ESTA_SENHA_FORTE
      PAPERLESS_TIME_ZONE: America/Sao_Paulo
      PAPERLESS_OCR_LANGUAGE: por+eng
      PAPERLESS_OCR_LANGUAGES: por
      PAPERLESS_SECRET_KEY: GERE_UMA_CHAVE_ALEATORIA_DE_50_CARACTERES
      PAPERLESS_URL: https://docs.seu-dominio-ou-tailscale

volumes:
  pgdata:
  redisdata:
  data:
  media:
```

Depois de subir com `docker compose up -d`, crie seu usuário administrador com um único comando:

```bash
docker compose exec webserver python3 manage.py createsuperuser
```

Acesse `http://IP_DO_SERVIDOR:8000` (e para acesso fora de casa, use VPN privada em vez de expor a porta 8000 aberta na internet; veja [acesso remoto seguro ao homelab com Tailscale](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor)).

## Como organizar Correspondentes, Tipos e Tags sem criar burocracia

O erro clássico de quem instala o Paperless-ngx é tentar criar 90 tags na primeira noite e desistir na semana seguinte. Comece com uma taxonomia mínima e poderosa:

* **Correspondente (Quem emitiu o documento):** o nome da empresa, clínica, escola, banco ou órgão (ex.: `Enel`, `Sabesp`, `Fleury`, `Receita Federal`, `Detran`, `Mercado Livre`).
* **Tipo de Documento (O que é o papel):** mantenha no máximo 10 a 12 tipos fixos (`Nota Fiscal / Garantia`, `Exame Médico`, `Fatura / Conta`, `Contrato`, `Recibo IRPF`, `Imposto / IPTU / IPVA`, `Documento Pessoal`, `Manual`, `Certidão`).
* **Tags (Estado ou contexto cruzado):** use poucas tags realmente úteis no dia a dia:
  * **`inbox`** (tag automática em todo documento novo para você revisar em 1 minuto no domingo e depois remover a tag).
  * **`irpf-2026`** (quando chegar abril, você filtra essa tag e todos os recibos médicos e escolares do ano aparecem em 1 clique!).
  * **`garantia-ativa`** (para notas fiscais de eletrodomésticos e eletrônicos).
  * **`original-fisico`** (avisa que o papel original está guardado na pasta física da casa, por exemplo escritura ou diploma).

## Os 4 jeitos mais fáceis de alimentar o Paperless-ngx no dia a dia

1. **Pelo celular (o mais prático):** instale o aplicativo gratuito **Paperless Mobile** (Android/iOS), conecte via Tailscale ou rede local, fotografe o recibo ou nota fiscal com recorte automático de bordas e envie direto. Em 15 segundos o OCR já leu o CNPJ, o valor e a data!
2. **Por pasta compartilhada (`consume`) no NAS:** compartilhe a pasta `./consume` via SMB na rede doméstica; qualquer PDF que você ou sua família arrastar ali dentro é ingerido, indexado e apagado da pasta de entrada automaticamente.
3. **Por e-mail dedicado (consumo IMAP):** o Paperless-ngx consegue vigiar uma pasta específica do seu e-mail (por exemplo, uma etiqueta `Paperless` no Gmail/Fastmail) e importar automaticamente todos os PDFs anexos de boletos, passagens e notas fiscais eletrônicas!
4. **Scanner de mesa com alimentador (ADF):** se você tem pilhas de papéis atrasados, um scanner duplex usado (ou multifuncional que salva direto em pasta SMB) digitaliza 30 folhas por minuto direto na pasta `consume`.

## Segurança e backup dos seus documentos sensíveis

Como o Paperless-ngx vai guardar documentos críticos (RG, CNH, exames, declaração de IRPF, escrituras), trate o servidor com respeito:

* **Nunca exponha o Paperless-ngx sem HTTPS e proteção forte** (e ative autenticação em duas etapas no perfil ou proteja o acesso exclusivamente via Tailscale/WireGuard).
* **Use o comando nativo `document_exporter` para backup legível:** além do backup regular do banco e dos volumes seguindo [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez), o Paperless tem um exportador próprio (`docker compose exec webserver document_exporter ../export`) que salva todos os arquivos originais + metadados em JSON, permitindo restaurar tudo facilmente em outro servidor no futuro.
* **E os papéis físicos, posso jogar tudo fora?** Notas fiscais comuns de supermercado, faturas pagas antigas e manuais de aparelhos podem ir para a reciclagem após a conferência do PDF no backup. Já **documentos oficiais originais insubstituíveis** (escrituras, diplomas, certidões antigas da família, passaporte, contratos assinados em cartório) devem continuar guardados fisicamente em pasta segura! Para carregar cópias no celular com proteção, combine com [documentos no celular com cópia criptografada](/pt/documentos-no-celular-rg-cnh-e-exames-com-copia-segura-e-criptografada).

## Perguntas frequentes (FAQ)

### O OCR do Paperless-ngx consegue ler letra manuscrita (escrita à mão)?

O Tesseract (motor padrão local do Paperless-ngx) é excelente para **texto impresso, PDFs digitais, notas fiscais e exames laboratoriais**, mas tem baixa precisão em letra cursiva manuscrita (como receitas médicas escritas à mão ou cartas antigas). Nesses casos, o documento continua salvo e visualizável perfeitamente, e basta digitar 5 palavras-chave no título ou no campo de **Notas** do documento para achá-lo na busca.

### Se eu desistir do Paperless-ngx daqui a 5 anos, perco meus arquivos?

De jeito nenhum! Todos os seus arquivos originais ficam armazenados intactos em `/usr/src/paperless/media/documents/originals` como arquivos PDF comuns, sem criptografia proprietária fechada. Você pode copiar a pasta inteira para qualquer HD externo e abrir tudo normalmente no Windows, Mac ou Linux.

### Posso guardar os documentos da família inteira com privacidade entre pessoas?

Sim. O Paperless-ngx possui suporte nativo a **múltiplos usuários e grupos com permissões por documento**, permitindo que documentos médicos pessoais de um adulto fiquem visíveis apenas para ele, enquanto contas da casa e notas fiscais de eletrodomésticos fiquem compartilhados com o grupo da família.

### Quanto tempo demora para indexar 500 documentos antigos de uma vez?

Em um mini PC Intel N100 ou Core i5 de 8ª geração, cada PDF de 1 a 3 páginas leva cerca de 2 a 5 segundos no OCR. Uma carga inicial de 500 documentos termina em torno de 20 a 35 minutos rodando em segundo plano enquanto você faz outras coisas.

## Fontes

* [Paperless-ngx Official Documentation: Setup, Docker Compose and Configuration](https://docs.paperless-ngx.com/) (Paperless-ngx Project)
* [Paperless-ngx Official Documentation: Document Exporter and Backup Strategy](https://docs.paperless-ngx.com/administration/#exporter) (Paperless-ngx Project)
* [OCRmyPDF Documentation: PDF/A Generation and Tesseract Language Packs](https://ocrmypdf.readthedocs.io/) (OCRmyPDF)
* [Receita Federal do Brasil: Prazo de Guarda de Comprovantes do Imposto de Renda](https://www.gov.br/receitafederal/pt-br) (Receita Federal)
