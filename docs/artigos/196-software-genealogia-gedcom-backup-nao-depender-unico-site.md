# Software de genealogia: GEDCOM, backup e por que não depender de um único site

**Resposta direta:** Montar sua árvore genealógica exclusivamente dentro de um único site comercial (como MyHeritage, Ancestry ou Geni) ou até mesmo apenas na árvore colaborativa do FamilySearch coloca anos de pesquisa em risco: sites pagos bloqueiam recursos quando você cancela a assinatura, contas podem ser encerradas e na árvore colaborativa qualquer desconhecido pode sobrescrever seus antepassados por engano. A estratégia definitiva de quem preserva a história da família para as próximas décadas é manter sua árvore-mestre offline no seu computador (usando software gratuito e aberto como o Gramps, ou alternativas locais como RootsMagic Essentials), exportar backups periódicos em padrão GEDCOM (.ged / .gdz) junto com a pasta de mídias originais e usar os sites online apenas como vitrine e motor de busca.

## Pontos-chave

1. **Árvore online NÃO é backup pessoal:** no FamilySearch a árvore é pública e editável por qualquer pessoa (alguém pode mesclar seu bisavô com um homônimo errado!); em sites pagos, cancelar a assinatura pode travar recursos avançados e visualização de registros anexados.
2. **GEDCOM é o "PDF universal" das árvores genealógicas, mas tem uma pegadinha crucial:** o arquivo `.ged` clássico (GEDCOM 5.5.1) salva nomes, datas, parentescos, notas e citações em texto puro, **mas NÃO embute as imagens das certidões e fotos dentro dele** (apenas guarda o caminho/link delas!).
3. **GEDCOM 7.0 (`.gdz`) e pacotes nativos com mídia resolvem essa lacuna:** sempre faça backup da dupla inseparável (arquivo `.ged` + pasta `Midias/` com todas as certidões e fotos nomeadas de forma padronizada) ou exporte no formato completo com mídia do seu software (como `.gpkg` no Gramps).
4. **Você não precisa pagar assinatura para ter um software excelente no computador:** o **Gramps** é 100% gratuito, open source, traduzido para português, roda em Windows, Mac e Linux, não limita número de pessoas e gera gráficos, livros e relatórios completos sem mensalidade.
5. **Aplique a regra 3-2-1 no acervo da família:** mantenha a árvore-mestre no computador, uma cópia em HD externo offline na gaveta e uma cópia externa (nuvem ou HD na casa de um parente), testando a importação do seu `.ged` pelo menos uma vez por ano.

## Os 4 riscos reais de deixar toda a árvore em um único site

Muitos pesquisadores passam três anos levantando certidões de cartório, entrevistando avós e anexando fotos antigas direto no navegador de uma única plataforma. O susto quase sempre chega por um destes quatro caminhos:

* **Edição indesejada na árvore colaborativa:** o [FamilySearch gratuito](/pt/familysearch-gratuito-busca-de-registros-sem-cair-em-homonimos) é maravilhoso para pesquisar livros de cartório e igreja, mas a árvore dele é **compartilhada como a Wikipédia**. Não é raro abrir sua conta seis meses depois e descobrir que um primo distante bem-intencionado fundiu seu trisavô com outra pessoa de nome parecido, trocou a esposa e apagou suas datas corretas.
* **Custo recorrente para acessar o próprio trabalho:** como detalhamos em [quanto custa pesquisar genealogia](/pt/quanto-custa-pesquisar-genealogia-o-que-e-gratis-e-o-que-vale-pagar), plataformas comerciais cobram renovações anuais caras; se você parar de pagar, pode perder acesso a Smart Matches, anexos pagos ou ferramentas de exportação avançadas.
* **Fechamento, mudança de termos ou perda de conta:** serviços mudam de dono, alteram preços ou bloqueiam contas por falha de verificação. Se sua única cópia estava lá, você fica sem nada.
* **Dependência de internet e formato proprietário:** para mostrar a árvore na reunião de família na fazenda ou imprimir um caderno de memórias para os avós, depender de login em nuvem atrapalha.

## O que é GEDCOM (e o que ele NÃO salva sozinho!)

**GEDCOM** (*GEnealogical Data COMmunication*) é um padrão aberto criado originalmente em 1984 e hoje mantido pela FamilySearch / comunidade técnica internacional para permitir que qualquer software ou site de genealogia troque árvores entre si.

Um arquivo **`.ged`** (versão clássica 5.5.1, universalmente aceita) é literalmente um arquivo de **texto puro** legível até no Bloco de Notas! Veja como ele se parece por dentro:

```text
0 @I1@ INDI
1 NAME João /Silva/
1 SEX M
1 BIRT
2 DATE 14 MAY 1898
2 PLAC Campinas, São Paulo, Brasil
1 FAMS @F1@
```

Isso é uma bênção para preservação de longo prazo: mesmo daqui a 50 anos, quando os programas atuais não existirem mais, qualquer computador conseguirá ler um arquivo de texto `.ged` em UTF-8!

### A pegadinha que pega 9 em cada 10 pessoas

Quando você clica em **"Exportar GEDCOM"** no MyHeritage, Ancestry, Geni ou no seu software desktop:

* **O que VAI dentro do `.ged`:** pessoas, sobrenomes, datas e locais de nascimento/casamento/óbito, vínculos familiares (pais, filhos, cônjuges), notas de texto e referências de fontes.
* **O que geralmente NÃO VAI dentro do `.ged` (ou vai apenas como link quebrável):** **os arquivos JPG/PDF das suas fotos e certidões!** No GEDCOM 5.5.1, o arquivo salva apenas um endereço de texto (como `C:\Users\Joao\Fotos\certidao_1898.jpg` ou uma URL temporária do site pago). Se você apagar o site ou trocar de computador sem copiar a pasta de imagens junto, todas as fotos somem!
* **Perda de campos proprietários:** etiquetas personalizadas, níveis de certeza próprios de um software ou recortes de rosto às vezes são convertidos em notas genéricas ao migrar entre programas diferentes.

**Novidade importante (GEDCOM 7.0 e `.gdz`):** o padrão moderno **GEDCOM 7.0** introduziu o formato de pacote **`.gdz`** (um arquivo ZIP padronizado que empacota o `gedcom.ged` em UTF-8 **junto com todas as fotos e documentos**!). Enquanto nem todos os sites suportam `.gdz` completamente, a regra de ouro continua valendo: guarde **sempre** o `.ged` + a pasta de documentos organizada manualmente seguindo [organizar o arquivo da família](/pt/organizar-o-arquivo-da-familia-nomes-de-arquivo-pastas-e-backup).

## Comparativo honesto dos principais softwares de genealogia (local vs. online)

Você não precisa testar dez programas. Veja os perfis reais de quem pesquisa no Brasil:

| Software / Plataforma | Onde rodam os dados | Custo | Pontos fortes | Principal limite |
| :--- | :--- | :--- | :--- | :--- |
| **Gramps** | 100% local (Windows, Mac, Linux) | **100% Gratuito (Open Source)** | Sem limite de pessoas, excelente em citações de fontes, exporta GEDCOM e pacote completo `.gpkg` com mídia, em português | Visual mais técnico; pequena curva de aprendizado na primeira semana |
| **RootsMagic Essentials** | Local (Windows, Mac) | Gratuito (versão paga única opcional) | Sincroniza bidirecionalmente com FamilySearch e Ancestry, interface amigável | Alguns relatórios avançados ficam na versão paga (licença única, sem mensalidade) |
| **Family Tree Builder (MyHeritage)** | Local sincronizado com nuvem | Gratuito até 250 pessoas (depois exige plano pago na nuvem) | Fácil de usar para iniciantes, integra Smart Matches | Empurra forte para assinatura anual paga acima de 250 pessoas |
| **Ancestris** | 100% local (Windows, Mac, Linux) | **100% Gratuito (Open Source)** | Trabalha nativamente em cima do arquivo GEDCOM puro (zero conversão!) | Requer Java instalado; interface tradicional |
| **Webtrees / Gramps Web** | Self-hosted (no seu homelab/NAS!) | **100% Gratuito (Open Source)** | Permite compartilhar a árvore privada via navegador com tios e primos sem entregar dados a empresas! | Requer servidor Docker/homelab configurado |
| **FamilySearch (site)** | Nuvem pública colaborativa | **100% Gratuito** | Maior acervo de registros do mundo; ótimo para pesquisar e encontrar primos | Árvore pública editável por terceiros; não serve como único backup pessoal |

## A arquitetura ideal em 3 camadas (nunca mais perca 1 minuto de pesquisa)

Para combinar o melhor dos dois mundos (poder de busca online + controle 100% seu para a vida toda), use este fluxo simples:

### Camada 1: Sua "Árvore-Mestre" offline no computador
Instale o **Gramps** (ou **RootsMagic Essentials**) no seu computador. **Todo documento comprovado**, toda transcrição de certidão e toda [citação de fonte conferível](/pt/como-citar-fontes-na-genealogia-para-outra-pessoa-conseguir-conferir) entram primeiro aqui, apontando para sua pasta local de arquivos (`Genealogia/Documentos/` e `Genealogia/Fotos/`).

### Camada 2: Sites online apenas como "estação de pesquisa e vitrine"
Use o **FamilySearch** para consultar livros civis e paroquiais (e contribua com correções na árvore compartilhada quando quiser ajudar outros parentes), e use eventuais sites pagos apenas para busca de registros ou cruzamento de DNA. Se alguém estragar um ramo no FamilySearch, sua árvore-mestre offline permanece intocada!

### Camada 3: Pasta portátil de backup + exportação GEDCOM trimestral
A cada 3 meses (ou após um fim de semana produtivo de descobertas), execute um ritual de 5 minutos:

1. Exporte o **backup nativo com mídia** do seu software (no Gramps: **Árvores Genealógicas > Fazer Backup > Incluir mídia**, gerando um arquivo `.gpkg`).
2. Exporte também um **GEDCOM UTF-8 (`.ged`)** limpo na mesma pasta datada (ex.: `2026-04_Arvore_Familia_Silva.ged`), garantindo independência total até do próprio Gramps!
3. Salve a pasta inteira (`GEDCOM + backup nativo + pasta Documentos + pasta Fotos`) em **3 cópias** seguindo o mesmo princípio do nosso [backup de fotos da família à prova de ransomware](/pt/backup-de-fotos-da-familia-a-prova-de-ransomware-e-de-celular-quebrado):
   * Cópia 1: no seu computador.
   * Cópia 2: em um HD externo guardado desconectado na gaveta (ou NAS local com snapshots).
   * Cópia 3: fora de casa (nuvem criptografada ou pen drive/HD na casa de um irmão ou filho).

## Como migrar sua árvore de um site online para o computador hoje (sem perder dados)

Se você já montou tudo no MyHeritage, Ancestry ou Geni e quer trazer para sua posse hoje:

1. **Baixe o arquivo GEDCOM do site:**
   * **MyHeritage:** menu `Árvore > Gerenciar árvores > Exportar para GEDCOM`.
   * **Ancestry:** `Configurações da árvore > Exportar árvore` (gera download do `.ged`).
   * **FamilySearch:** o site oficial não tem botão nativo direto de "Exportar GEDCOM", mas softwares gratuitos como **RootsMagic Essentials** conectam na sua conta FamilySearch e baixam o seu ramo (por exemplo, 4 a 6 gerações de ancestrais + descendentes) direto para o computador, de onde você exporta o `.ged`!
2. **Baixe manualmente as certidões e fotos mais importantes:** não confie que o `.ged` trouxe as imagens. Salve os JPGs/PDFs na sua pasta `Genealogia/Documentos/` com nomes padronizados (`1898-05-14_Nascimento_Joao-Silva_Campinas-SP.jpg`).
3. **Importe o `.ged` no Gramps (em uma árvore nova de teste):** confira acentuação (`ç`, `ã`, `é`; sempre escolha codificação **UTF-8** ao exportar/importar para não virar `JoÃ£o`!), revise 5 pessoas-chave para confirmar datas e fontes e vincule suas mídias locais.

## Checklist de independência genealógica

* [ ] Tenho uma cópia offline da minha árvore em software local (Gramps, RootsMagic ou Ancestris).
* [ ] Exporto um arquivo `.ged` em **UTF-8** pelo menos a cada 3 meses.
* [ ] Minhas fotos e certidões digitalizadas estão salvas em pasta própria fora dos sites (com nomes claros por data e pessoa).
* [ ] Já testei abrir meu arquivo `.ged` em outro programa pelo menos uma vez para ter certeza de que o backup funciona de verdade.
* [ ] Pelo menos um familiar de confiança sabe onde está o arquivo da família (ou já recebeu uma cópia em PDF/impresso e o `.ged`).

## Perguntas frequentes (FAQ)

### Se eu usar o Gramps no computador, consigo mostrar a árvore para meus tios no celular?

Sim! Você tem três jeitos super práticos: (1) gerar relatórios em **PDF** (leque de ancestrais, gráfico de descendência ou livro da família) e mandar no grupo de WhatsApp da família; (2) exportar um **site HTML estático** (recurso nativo *Narrated Web Site* do Gramps) ou subir em um servidor doméstico com **Gramps Web / Webtrees**; ou (3) subir apenas uma cópia de visualização (sem pessoas vivas!) em um site online enquanto mantém a versão original segura no computador.

### Posso perder os acentos em português ao exportar GEDCOM?

Só se o programa exportar usando codificação antiga **ANSEL** ou **ANSI (Windows-1252)** em vez de **UTF-8**. Sempre selecione **UTF-8** na tela de exportação do GEDCOM. Se um arquivo antigo abrir com `JoÃ£o` ou `JosÃ©`, basta abrir o `.ged` no Notepad++ ou VS Code, conferir a linha `1 CHAR UTF-8` no cabeçalho e salvar como UTF-8 sem BOM.

### O que acontece com pessoas vivas quando exporto ou compartilho um GEDCOM?

Boa prática de privacidade e LGPD: **nunca publique dados completos (data de nascimento, CPF, endereço, fotos) de parentes vivos** em sites públicos! Tanto o Gramps quanto o RootsMagic têm a opção **"Omitir ou privatizar pessoas vivas"** na tela de exportação de GEDCOM e relatórios web. Guarde a versão completa apenas nos seus backups privados e use a versão privatizada ao compartilhar fora da família próxima.

### Vale a pena testar o Gramps Web ou Webtrees em um homelab?

Para quem já tem um [mini PC ou servidor doméstico](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa), rodar **Gramps Web** ou **Webtrees** em Docker é sensacional: a família inteira consulta fotos, mapas e árvore com login próprio pelo navegador, zero assinatura mensal e 100% dos dados sob seu controle.

## Fontes

* [FamilySearch GEDCOM Specifications: Official GEDCOM 5.5.1 and GEDCOM 7.0 Standard](https://gedcom.io/) (FamilySearch / GEDCOM Specification)
* [Gramps Project: Official User Manual (Backups, GEDCOM Import/Export and Media Packages)](https://gramps-project.org/wiki/) (Gramps Project)
* [RootsMagic Documentation: Essentials, FamilySearch TreeShare and GEDCOM Exchange](https://help.rootsmagic.com/) (RootsMagic)
* [Library of Congress: Digital Preservation Guidance for Personal Family Archives](https://www.loc.gov/preservation/digital/) (Library of Congress)
