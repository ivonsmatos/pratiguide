# Documentos no celular: RG, CNH e exames com cópia segura e criptografada

**Resposta direta:** Guardar fotos soltas do **RG, CNH, CPF, passaporte, cartão do plano de saúde e exames médicos** na galeria comum do celular (ou em uma conversa "Comigo Mesmo" no WhatsApp) é um risco enorme em caso de roubo com tela desbloqueada, porque golpistas usam esses documentos em minutos para abrir contas digitais e contratar empréstimos no seu nome. O jeito prático e seguro é usar os **aplicativos oficiais do governo** (**Carteira Digital de Trânsito, CDT** e **Gov.br** com conta Ouro/Prata) para documentos com validade legal, somados a um **cofre criptografado protegido por senha extra/biometria** (como a pasta **Anexos Seguros do seu gerenciador de senhas Bitwarden/1Password** ou a **Pasta Trancada / Cryptomator**) para PDFs de exames, passaporte, vacinas e certidões, mantendo uma cópia sincronizada fora do aparelho.

## O essencial em quatro pontos

1. **Galeria comum e WhatsApp "Eu Mesmo" são o primeiro lugar que ladrões vasculham:** fotos de RG, CNH e comprovante de residência soltas no Rolo da Câmera ou no Google Fotos aberto permitem fraudes bancárias e abertura de contas em minutos após um furto.
2. **Para validade jurídica na rua, use os apps oficiais (que funcionam offline!):** a **Carteira Digital de Trânsito (CDT)** e o **Gov.br / CIN (Carteira de Identidade Nacional)** têm validade legal idêntica ao documento impresso e exigem biometria/PIN próprio para abrir.
3. **Para exames, passaporte, plano de saúde e certidões, use cofre criptografado:** anexar PDFs no seu **gerenciador de senhas** (Bitwarden, Vaultwarden, 1Password, Proton Pass) ou dentro de um cofre **Cryptomator** sincronizado na nuvem (ou no seu [Nextcloud/NAS](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario)) protege os arquivos mesmo se alguém invadir sua nuvem ou levar seu celular desbloqueado.
4. **Cuidado com a Pasta Trancada do Google Fotos:** se você ativar a Pasta Trancada **sem backup na nuvem**, perde tudo se o celular quebrar ou for roubado; sempre garanta que exista uma segunda cópia criptografada fora do celular!

## O perigo silencioso de ter RG e CNH soltos na galeria do celular

Quem já leu [Celular roubado: roteiro das primeiras 2 horas na ordem certa](/pt/celular-roubado-roteiro-das-primeiras-2-horas-na-ordem-certa) sabe que o cenário mais perigoso no Brasil hoje é o **furto com a tela desbloqueada** (no trânsito, na rua ou no transporte). Em menos de 5 minutos, o criminoso abre a galeria de fotos, digita "RG", "CNH", "CPF" ou "comprovante" na busca inteligente do Google Fotos/iPhone e encontra um kit completo de identidade pronto para:

- Validar reconhecimento facial/documental em bancos digitais e empréstimos fraudulentos.
- Habilitar novo chip (SIM swap) ou recuperar contas em serviços que pedem foto do documento.
- Aplicar golpes em familiares usando seus dados reais e comprovante de endereço.

## Comparativo: onde guardar cada tipo de documento pessoal com segurança

| Onde guardar | Tem validade legal oficial? | Protegido se roubarem o celular desbloqueado? | Sobrevive se o celular quebrar ou sumir? | Melhor uso prático |
| :--- | :--- | :--- | :--- | :--- |
| **Apps oficiais (CDT, Gov.br, Conecte SUS / Meu SUS Digital)** | **Sim** (CNH Digital, CRLV, CIN, Vacinas) | **Sim** (exige biometria/PIN do app e conta Gov.br) | **Sim** (reinstala no aparelho novo com sua conta) | **Padrão obrigatório** para CNH, documento do carro, identidade digital e carteira de vacinação |
| **Gerenciador de senhas (Anexos / Notas Seguras: Bitwarden, Vaultwarden, 1Password)** | Cópia de consulta | **Sim** (criptografia ponta a ponta + bloqueio próprio em poucos minutos) | **Sim** (sincronizado criptografado na nuvem ou no seu [Vaultwarden local](/pt/vaultwarden-cofre-de-senhas-familiar-hospedado-por-voce)) | **Excelente** para foto do passaporte, RG, CPF, número do plano de saúde, alergias, tipo sanguíneo e apólices |
| **Cryptomator + Google Drive / iCloud / OneDrive** | Cópia de consulta | **Sim** (exige senha/biometria separada para destravar o cofre) | **Sim** (os arquivos sobem **já criptografados** antes de tocar na nuvem!) | **Melhor escolha para acervos grandes** (pastas com dezenas de exames PDF, laudos, escrituras e certidões da família) |
| **Pasta Segura (Samsung Knox) / Pasta Trancada (Google Fotos)** | Cópia de consulta | **Sim** (PIN/biometria separados) | **Atenção:** só sobrevive se o backup criptografado estiver ligado (caso contrário, some com o celular!) | Bom para acesso rápido no aparelho, mas sempre combinado com cópia externa criptografada |
| **Galeria comum / WhatsApp / Pasta Downloads** | Não | **NÃO (risco altíssimo!)** | Depende | **Evite sempre** para documentos civis, cartões de banco e exames sensíveis |

## Passo a passo: organizando seus documentos no celular com segurança em 20 minutos

### Passo 1: Instale e valide os aplicativos oficiais essenciais

Baixe somente nas lojas oficiais (Google Play / App Store) verificando o desenvolvedor **Serviços e Informações do Brasil (Gov.br)**:

- **Carteira Digital de Trânsito (CDT):** baixa sua **CNH Digital** e o **CRLV-e** do carro (funciona mesmo sem internet na estrada!) protegido por PIN/biometria.
- **Gov.br:** ative conta **Prata ou Ouro** e habilite **Verificação em duas etapas (2FA)** dentro do próprio app Gov.br (impede que alguém clone seu acesso em outro celular!).
- **Meu SUS Digital (antigo Conecte SUS):** centraliza vacinas, histórico de medicamentos e exames do SUS.
- **App do seu plano de saúde:** traz a carteirinha digital atualizada com QR Code/token sem precisar deixar foto solta na galeria.

### Passo 2: Monte seu cofre criptografado de PDFs e cópias de emergência

Escolha **uma** destas duas ferramentas confiáveis e gratuitas/acessíveis:

- **Opção A (praticidade máxima para documentos-chave):** use o próprio [gerenciador de senhas da família](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) (como **Bitwarden**, **Vaultwarden** auto-hospedado ou **1Password**). Crie um item do tipo **Identidade** ou **Nota Segura** com os dados digitados (números de RG, CPF, passaporte, título, plano de saúde, contato de emergência e alergias) e anexe os PDFs/scans de frente e verso dentro do cofre criptografado.
- **Opção B (ideal para dezenas de exames médicos e PDFs pesados):** instale o **Cryptomator** (open source, auditado, criptografia AES-256). Você cria um cofre chamado `Documentos_Familia` dentro do seu Google Drive, OneDrive ou iCloud: o Cryptomator criptografa cada arquivo **antes** de subir para a nuvem. No celular ou no computador, você abre o app Cryptomator, coloca sua senha/biometria e acessa todos os exames organizados em pastas (`01_Identidade`, `02_Saude_Exames`, `03_Imovel_Carro`, `04_Viagens`).

### Passo 3: Digitalize limpo e APAGUE os vestígios da galeria e da lixeira!

Este é o passo que quase todo mundo esquece:

1. Escaneie os documentos em PDF limpo (usando o scanner nativo do app de Notas/Arquivos ou Adobe Scan/Microsoft Lens sem salvar cópia na galeria).
2. Suba os arquivos para o seu **cofre criptografado** (e confirme que abrem direitinho lá dentro!).
3. **Volte à galeria de fotos, à pasta `Downloads` e às conversas do WhatsApp**, apague todas as fotos soltas de RG, CNH, cartão de crédito e exames, e **esvazie imediatamente a Lixeira (Excluídos Recentemente)** do celular e do Google Fotos/iCloud!

### Passo 4: Proteja o acesso com bloqueio rápido e pasta fora da tela inicial

- Configure o bloqueio automático do cofre (Bitwarden / Cryptomator / Pasta Segura) para travar **imediatamente ao sair do app** (ou em no máximo 1 minuto), exigindo biometria ou uma **senha diferente do PIN da tela de bloqueio do celular**!
- Use um **e-mail de recuperação blindado** (veja [E-mail principal é a chave de tudo](/pt/e-mail-principal-e-a-chave-de-tudo-como-blindar-a-conta-de-recuperacao)) para que ninguém consiga resetar seu acesso à nuvem.

### Passo 5: Crie o "Kit de Emergência Médica" acessível na tela bloqueada (só o essencial!)

Em uma emergência de saúde na rua, socorristas não vão saber a senha do seu cofre. Tanto o **Android** (*Configurações > Segurança e emergência > Informações médicas*) quanto o **iPhone** (*App Saúde > Ficha Médica*) permitem cadastrar **apenas informações vitais** visíveis na tela bloqueada: **tipo sanguíneo, alergias graves, medicações contínuas e 2 contatos de emergência** (sem colocar CPF, endereço nem número de documentos!).

## Dica prática para viagens (nacionais e internacionais)

Antes de viajar, guarde dentro do seu cofre criptografado (com opção **Disponível Offline** marcada no app do cofre!):

- Cópia colorida da página principal do **Passaporte** e vistos válidos.
- Apólice do **Seguro Viagem** com telefone de emergência 24h.
- **Certificado Internacional de Vacinação (CIVP)** e receitas médicas de remédios controlados.
- Comprovantes de hospedagem e voos.

Assim, mesmo sem internet no aeroporto estrangeiro (ou se perder o passaporte físico), você abre o cofre em 10 segundos no modo avião para resolver na embaixada ou no atendimento médico!

## Perguntas frequentes

### Se eu mostrar uma foto da minha CNH ou RG na tela do celular para a polícia ou no aeroporto, ela tem validade legal?

**Não!** Uma foto comum (JPEG ou PDF escaneado) do RG ou da CNH **não tem validade como documento oficial de identificação** em embarques aéreos, cartórios ou fiscalização de trânsito (serve apenas para conferência informal de números). Para validade legal digital, use sempre os aplicativos oficiais **CDT (CNH Digital)** ou **Gov.br / CIN**, que possuem QR Code verificável offline pelo aplicativo Vio.

### O Google Drive ou iCloud padrão já não são seguros para guardar meus documentos?

Eles têm boa segurança de transporte, mas **se alguém roubar seu celular desbloqueado**, o app do Google Drive ou Arquivos/iCloud abre **direto sem pedir senha nenhuma**, expondo todos os seus documentos e exames em 2 segundos! Colocar os arquivos dentro do **Cryptomator** ou do **gerenciador de senhas** adiciona criptografia real ponta a ponta (zero-knowledge) e exige uma segunda barreira de biometria/senha própria.

### Posso guardar a senha do meu cofre de documentos no mesmo celular?

Nunca salve a senha mestra em um bloco de notas solto no celular! Memorize uma frase-senha forte (4 ou 5 palavras aleatórias que só você conhece) e guarde uma cópia física de emergência em casa em local seguro (para o caso de esquecimento ou para sua família em emergências).

### A Pasta Segura da Samsung (Samsung Knox) é segura para documentos?

Sim, a **Pasta Segura da Samsung** usa criptografia em nível de hardware (Knox) e pede PIN/biometria separados (configure um PIN diferente da tela de bloqueio!). O único cuidado é **não depender só dela como cópia única**: mantenha também uma cópia sincronizada fora do celular (como no Cryptomator ou no seu [backup do celular](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o)) para não perder os exames se o aparelho cair na água ou for roubado.

### Como enviar um exame médico ou cópia de documento com segurança para um médico ou banco?

Evite mandar documentos por canais públicos ou grupos. Envie apenas pelo portal oficial do laboratório/banco ou por canal direto criptografado (e, quando mandar uma cópia de RG/CNH para um cadastro imobiliário ou comercial, adicione uma **marca d'água discreta atravessada no texto** dizendo *"Cópia exclusiva para contrato X em 08/12/2026"*, pois isso dificulta muito o reaproveitamento fraudulento daquela imagem!).

## Fontes consultadas

- [Gov.br / Senatran: Carteira Digital de Trânsito (CDT) e Validade Legal da CNH-e](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/carteira-digital-de-transito)
- [Gov.br: Segurança da Conta Gov.br e Verificação em Duas Etapas](https://www.gov.br/governodigital/)
- [Cryptomator Official Documentation: Client-Side Encryption for Cloud Storage](https://docs.cryptomator.org/)
- [CERT.br / NIC.br: Cartilha de Segurança para Dispositivos Móveis](https://cartilha.cert.br/)

## Próximo passo

Garanta que todo o seu aparelho esteja protegido contra roubo e perda de dados conferindo [Backup do celular: fotos, conversas e contatos antes de perder o aparelho](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o) e [Celular roubado: roteiro das primeiras 2 horas na ordem certa](/pt/celular-roubado-roteiro-das-primeiras-2-horas-na-ordem-certa).
