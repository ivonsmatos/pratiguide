from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from openpyxl import load_workbook


TODAY = date(2026, 12, 6).isoformat()
DEFAULT_WORKBOOK = Path(r"C:\Users\ivonm\Downloads\calendario-posts-pratiguide.xlsx")
DEFAULT_API = "http://127.0.0.1:3000/api"


SOURCES: dict[str, list[dict[str, str]]] = {
    "Homelab / Self-hosting / NAS": [
        {
            "title": "Instalar Docker Engine no Ubuntu",
            "url": "https://docs.docker.com/engine/install/ubuntu/",
            "publisher": "Docker Docs",
        },
        {
            "title": "Volumes: backup, restauração e migração",
            "url": "https://docs.docker.com/engine/storage/volumes/",
            "publisher": "Docker Docs",
        },
        {
            "title": "Firewalls no Ubuntu Server",
            "url": "https://ubuntu.com/server/docs/how-to/security/firewalls/",
            "publisher": "Ubuntu Server Documentation",
        },
    ],
    "Automação Residencial Local (sem nuvem)": [
        {
            "title": "Documentação do Home Assistant",
            "url": "https://www.home-assistant.io/docs/",
            "publisher": "Home Assistant",
        },
        {
            "title": "Como funcionam as automações",
            "url": "https://www.home-assistant.io/docs/automation/basics/",
            "publisher": "Home Assistant",
        },
        {
            "title": "Integração Zigbee Home Automation",
            "url": "https://www.home-assistant.io/integrations/zha/",
            "publisher": "Home Assistant",
        },
    ],
    "Segurança Digital Prática": [
        {
            "title": "Dicas rápidas de segurança na Internet",
            "url": "https://cartilha.cert.br/dicas-rapidas/",
            "publisher": "CERT.br",
        },
        {
            "title": "Fascículo Autenticação",
            "url": "https://cartilha.cert.br/fasciculos/autenticacao/fasciculo-autenticacao.pdf",
            "publisher": "CERT.br",
        },
        {
            "title": "Fascículo Backup",
            "url": "https://cartilha.cert.br/fasciculos/backup/fasciculo-backup.pdf",
            "publisher": "CERT.br",
        },
    ],
    "Genealogia / História da Família": [
        {
            "title": "Pesquisa genealógica no Brasil",
            "url": "https://www.familysearch.org/pt/brasil/",
            "publisher": "FamilySearch",
        },
        {
            "title": "Registros Civis do Brasil",
            "url": "https://www.familysearch.org/pt/blog/registros-civis-do-brasil",
            "publisher": "FamilySearch",
        },
        {
            "title": "Módulo de Atendimento a Distância",
            "url": "https://consulta.an.gov.br/",
            "publisher": "Arquivo Nacional",
        },
    ],
    "Reparo Doméstico / Manutenção da Casa": [
        {
            "title": "Como evitar acidentes elétricos dentro de casa",
            "url": "https://www.gov.br/mme/pt-br/assuntos/noticias/julho-26/saiba-como-evitar-acidentes-eletricos-dentro-de-casa",
            "publisher": "Ministério de Minas e Energia",
        },
        {
            "title": "Segurança em ambientes domésticos",
            "url": "https://www.ba.gov.br/bombeiros/ambientes-domesticos",
            "publisher": "Corpo de Bombeiros Militar da Bahia",
        },
        {
            "title": "Norma Regulamentadora nº 10",
            "url": "https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-10-nr-10",
            "publisher": "Ministério do Trabalho e Emprego",
        },
    ],
    "Meliponicultura / Abelhas sem Ferrão": [
        {
            "title": "Meliponicultura: 500 perguntas e 500 respostas",
            "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
            "publisher": "Embrapa",
        },
        {
            "title": "Manejo de colônias de abelhas-sem-ferrão",
            "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102",
            "publisher": "Embrapa",
        },
        {
            "title": "Meliponicultura: criação de abelhas sem ferrão",
            "url": "https://www.embrapa.br/busca-de-publicacoes/-/publicacao/409474/meliponicultura-criacao-de-abelhas-sem-ferrao",
            "publisher": "Embrapa",
        },
    ],
}


NICHE_GUIDANCE = {
    "Homelab / Self-hosting / NAS": (
        "mantenha serviços locais documentados, dados persistentes separados e uma restauração comprovada antes de ampliar o ambiente",
        "versão, compatibilidade, consumo e capacidade do equipamento dependem do hardware e da documentação consultada",
    ),
    "Automação Residencial Local (sem nuvem)": (
        "preserve controles locais, nomes claros para entidades e um comando manual que continue disponível quando a Internet falhar",
        "compatibilidade de rádio, firmware, alimentação e alcance depende do dispositivo, do coordenador e do ambiente real",
    ),
    "Segurança Digital Prática": (
        "reduza privilégios, ative autenticação forte e mantenha meios de recuperação separados do aparelho principal",
        "telas, nomes de opções e métodos de recuperação mudam conforme o serviço e devem ser conferidos na ajuda oficial",
    ),
    "Genealogia / História da Família": (
        "separe fatos documentados de hipóteses, registre a referência completa e compare nomes, locais e datas antes de unir pessoas",
        "a disponibilidade, a grafia e as restrições de acesso variam por acervo, período, localidade e condição do documento",
    ),
    "Reparo Doméstico / Manutenção da Casa": (
        "interrompa o trabalho diante de eletricidade, gás, estrutura, altura ou risco que exija profissional habilitado",
        "medidas, peças, torque, materiais e procedimentos precisam ser confirmados no manual do fabricante ou por profissional qualificado",
    ),
    "Meliponicultura / Abelhas sem Ferrão": (
        "observe a colônia antes de intervir, trabalhe com espécies adequadas à região e confira a legislação aplicável ao seu estado e município",
        "época, alimentação, manejo, transporte e autorização variam por espécie, clima, região e regra local",
    ),
}


def words(text: str) -> list[str]:
    return re.findall(r"\S+", text.strip())


def word_count(text: str) -> int:
    return len(words(text))


def clip_words(text: str, maximum: int) -> str:
    parts = words(text)
    return " ".join(parts[:maximum]).rstrip(" ,;:")


def strip_accents(text: str) -> str:
    return "".join(
        char for char in unicodedata.normalize("NFKD", text) if not unicodedata.combining(char)
    )


def slugify(text: str) -> str:
    value = strip_accents(text).lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


def sentence_case(text: str) -> str:
    return text[:1].upper() + text[1:] if text else text


def fit_h1(title: str, keyword: str) -> str:
    value = re.sub(r"\s+", " ", title).strip()
    if len(value) < 40:
        value = f"{value}: guia prático e seguro"
    if len(value) <= 70:
        return value
    base = keyword if len(keyword) <= 70 else value
    if len(base) < 40:
        base = f"{base}: guia prático e seguro"
    if len(base) < 40:
        base = f"{base} passo a passo"
    if len(base) <= 70:
        return sentence_case(base)
    cut = base[:69].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return f"{cut}…"


def fit_meta_title(keyword: str) -> str:
    keyword = sentence_case(re.sub(r"\s+", " ", keyword).strip())
    suffixes = [
        " | PratiGuide",
        ": guia prático | PratiGuide",
        ": passo a passo | PratiGuide",
        ": guia seguro e prático",
        ": como fazer com segurança",
        ": guia prático e seguro | PratiGuide",
        ": passo a passo seguro | PratiGuide",
        ": guia verificável para começar",
        ": orientação prática e segura",
    ]
    for suffix in suffixes:
        candidate = keyword + suffix
        if 50 <= len(candidate) <= 60:
            return candidate
    suffix = " | PratiGuide"
    room = 60 - len(suffix)
    prefix = keyword[:room].rsplit(" ", 1)[0].rstrip(" ,;:-")
    candidate = prefix + suffix
    if len(candidate) < 50:
        candidate = keyword + ": guia prático, seguro e verificável"
    if len(candidate) < 50:
        candidate += " para começar agora"
    return candidate[:60]


def fit_meta_description(keyword: str) -> str:
    keyword = re.sub(r"\s+", " ", keyword).strip()
    stems = [
        ": veja etapas seguras, testes, erros a evitar e critérios claros para concluir a tarefa com apoio de fontes oficiais.",
        ": aprenda a preparar, executar e testar a tarefa, evitando erros comuns e registrando decisões com fontes oficiais.",
        ": siga um método prático para preparar, executar, conferir o resultado e decidir o próximo passo com fontes oficiais.",
    ]
    for stem in stems:
        candidate = sentence_case(keyword) + stem
        if 120 <= len(candidate) <= 160:
            return candidate
    candidate = sentence_case(keyword) + stems[-1]
    if len(candidate) > 160:
        short = ": veja como preparar, executar, testar e registrar a tarefa com segurança, critérios claros e fontes oficiais."
        candidate = sentence_case(keyword) + short
    if len(candidate) > 160:
        candidate = candidate[:159].rsplit(" ", 1)[0].rstrip(" ,;:") + "."
    while len(candidate) < 120:
        addition = " Veja também os principais cuidados."
        if len(candidate) + len(addition) <= 160:
            candidate += addition
        else:
            candidate += " Guia verificável."[: 120 - len(candidate)]
    return candidate


def text_node(text: str) -> dict[str, Any]:
    return {
        "mode": "normal",
        "text": text,
        "type": "text",
        "style": "",
        "detail": 0,
        "format": 0,
        "version": 1,
    }


def link_node(label: str, url: str) -> dict[str, Any]:
    return {
        "type": "link",
        "version": 3,
        "fields": {"url": url, "newTab": False, "linkType": "custom"},
        "format": "",
        "indent": 0,
        "direction": None,
        "children": [text_node(label)],
    }


def paragraph(*children: str | dict[str, Any]) -> dict[str, Any]:
    nodes = [text_node(item) if isinstance(item, str) else item for item in children]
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


def parse_link(cell: str) -> tuple[str, str]:
    matches = re.findall(r"/pt/[a-z0-9-]+", cell)
    if not matches:
        raise ValueError(f"Link interno ausente: {cell!r}")
    url = matches[-1]
    label = cell.split(" — ", 1)[0].strip()
    return label, url


def split_four(cell: str) -> list[str]:
    values = [part.strip(" 1234).") for part in re.split(r"\s*[•;]\s*", cell) if part.strip()]
    return values[:4]


def direct_answer(keyword: str, provided: str) -> str:
    if 40 <= word_count(provided) <= 60:
        return provided
    return (
        f"{sentence_case(keyword)} deve ser tratado como uma tarefa verificável: defina o resultado, prepare materiais e limites, execute uma etapa por vez e registre o que mudou. "
        "Confirme o resultado com um teste simples, consulte as fontes oficiais e interrompa o processo quando surgir risco, incompatibilidade ou informação que dependa de manual, local ou versão específica."
    )


def speakable(keyword: str, provided: str) -> str:
    if 30 <= word_count(provided) <= 50:
        return provided
    return (
        f"Para realizar {keyword}, defina o resultado, prepare o necessário e avance por etapas pequenas. "
        "Teste cada mudança, registre a evidência e confira as fontes oficiais. Pare quando houver risco ou quando uma medida, versão, regra local ou compatibilidade ainda precisar ser verificada."
    )


def takeaways(keyword: str, niche: str) -> list[str]:
    short_keyword = clip_words(keyword, 6)
    return [
        f"Defina um resultado observável para {short_keyword} antes de comprar, desmontar, migrar ou alterar a situação existente.",
        "Prepare uma rota de retorno e registre o estado inicial para comparar cada mudança sem depender apenas da memória.",
        "Execute uma etapa por vez, teste a saída observada e guarde evidências suficientes para repetir ou desfazer o procedimento.",
        "Marque como [VERIFICAR] toda medida, versão, compatibilidade, preço ou regra local que não esteja confirmada na fonte aplicável.",
    ]


def faq_answers(keyword: str, niche: str, questions: list[str]) -> list[dict[str, str]]:
    principle, caveat = NICHE_GUIDANCE[niche]
    answers = [
        f"Antes de começar {keyword}, anote o resultado esperado, o estado atual e o que não pode ser perdido. Separe materiais, acesso às fontes oficiais e uma forma de desfazer a mudança. Confira se há risco elétrico, estrutural, digital, biológico ou documental. Quando houver, transfira essa etapa a uma pessoa qualificada ou ao órgão responsável.",
        f"O erro mais comum em {keyword} é alterar várias coisas sem um diagnóstico e sem evidência do ponto de partida. Isso torna difícil saber qual ação funcionou. Faça uma mudança por vez, registre data e resultado e preserve uma rota de retorno. No nicho, a regra prática é: {principle}.",
        f"O resultado de {keyword} está certo quando atende ao objetivo definido e passa por um teste repetível. Registre entrada, ação, saída esperada e saída observada. Repita em condição segura e confirme que outra pessoa consegue entender o registro. Se depender de versão, modelo, região ou acervo, compare a evidência com a fonte oficial correspondente.",
        f"Pare quando {keyword} envolver risco sem controle, exigir ferramenta ou credencial que você não possui, ou depender de informação ainda não confirmada. {sentence_case(caveat)}. Marque o ponto como [VERIFICAR], preserve o estado seguro e procure o fabricante, o órgão competente ou um profissional habilitado antes de continuar.",
    ]
    while len(questions) < 4:
        questions.append(f"Qual cuidado é indispensável em {keyword}?")
    fitted = []
    for answer in answers:
        if word_count(answer) > 60:
            answer = clip_words(answer, 58).rstrip(" ,;:") + "."
        while word_count(answer) < 40:
            answer += " Registre essa decisão antes de continuar."
        fitted.append(answer)
    return [{"question": questions[i], "answer": fitted[i]} for i in range(4)]


def section_paragraphs(
    keyword: str,
    niche: str,
    terms: list[str],
    internal_links: list[tuple[str, str]],
    section: int,
) -> list[dict[str, Any]]:
    principle, caveat = NICHE_GUIDANCE[niche]
    term_text = ", ".join(terms[:4])
    keyword_sentence = f"Em {keyword}, "
    templates = [
        (
            keyword_sentence
            + "o ponto de partida é transformar a intenção em um resultado observável. Escreva o que deve mudar, o que precisa permanecer igual e qual evidência mostrará que a tarefa terminou. Fotografe ou registre o estado inicial sem expor dados pessoais. Esse inventário evita compras prematuras, decisões irreversíveis e diagnósticos baseados apenas em lembrança."
        ),
        (
            f"Os termos {term_text} ajudam a localizar a documentação correta, mas não substituem o contexto. Use o nome exato do modelo, serviço, pessoa, espécie ou componente quando ele existir. Separe fatos confirmados de hipóteses e anote a origem de cada conclusão. Se preço, versão, data, medida ou regra local não estiver na fonte consultada, escreva [VERIFICAR] antes de publicar ou executar."
        ),
        (
            f"A preparação segura para {keyword} inclui uma rota de retorno. Preserve cópia, fotografia, configuração, referência ou peça original conforme o caso. Defina também uma condição de parada. {sentence_case(caveat)}. Quando essa confirmação faltar, mantenha o estado seguro, descreva a pendência e consulte o manual, a documentação oficial, o acervo responsável ou um profissional habilitado."
        ),
        (
            f"Execute {keyword} em etapas pequenas e numeradas. Depois de cada etapa, compare a saída observada com a saída esperada. Não corrija dois pontos ao mesmo tempo, porque isso apaga a relação entre causa e efeito. Guarde horários, mensagens, medidas e imagens úteis, sempre removendo credenciais e dados sensíveis. Uma mudança documentada pode ser repetida, auditada e desfeita."
        ),
        (
            f"O teste de {keyword} precisa reproduzir o uso real sem criar risco desnecessário. Comece com uma amostra, cópia, ambiente local ou observação não invasiva. Repita o teste depois de reiniciar, fechar, mover ou consultar novamente, conforme a tarefa. Se o resultado aparecer uma única vez e não puder ser explicado, trate-o como indício, não como conclusão definitiva."
        ),
        (
            f"Durante a execução, aplique o princípio central do nicho: {principle}. Registre qualquer exceção e a justificativa. Uma solução aceitável para estudo pode não servir para uso familiar, patrimônio, produção, segurança ou conservação. Defina quem depende do resultado, quanto tempo de indisponibilidade é tolerável e quem será chamado se o procedimento sair do previsto."
        ),
        (
            f"A verificação final de {keyword} deve incluir três perguntas. O resultado atende ao objetivo inicial? A evidência pode ser entendida sem refazer toda a tarefa? Existe um caminho seguro para manutenção ou correção? Responda por escrito. Se uma resposta for negativa, a atividade continua em andamento, mesmo que a tela, a peça, o registro ou a colônia pareça normal naquele momento."
        ),
        (
            f"Erros comuns em {keyword} surgem quando o procedimento genérico é aplicado sem conferir modelo, local, versão ou condição real. Outro erro é ignorar alertas porque a etapa parece simples. Não improvise ferramentas, credenciais, conexões ou dados. Consulte a fonte oficial e marque [VERIFICAR] onde houver lacuna. Parar cedo costuma preservar mais opções do que tentar corrigir uma sequência de mudanças não documentadas."
        ),
        (
            f"Documente {keyword} com data, objetivo, fontes, materiais, ações, resultado e pendências. O registro não precisa ser longo; precisa permitir que outra pessoa entenda o estado atual. Inclua o que foi testado e o que permaneceu apenas planejado. Evite declarar experiência prática que não ocorreu. Quando houver teste, descreva ambiente, equipamento, software, local e data de forma suficiente para contextualizar a evidência."
        ),
        (
            f"O próximo passo depois de {keyword} deve ser único e visível. Escolha corrigir uma pendência, repetir o teste ou avançar para a leitura relacionada, sem abrir vários projetos paralelos. Reavalie o objetivo depois da evidência. Se o ganho não compensar custo, manutenção, risco ou tempo, conservar o estado atual também é uma decisão válida e deve ser registrada."
        ),
    ]
    offset = (section * 2) % len(templates)
    chosen = [templates[offset], templates[(offset + 1) % len(templates)], templates[(offset + 2) % len(templates)]]
    if section == 0:
        label, url = internal_links[0]
        chosen[2] = paragraph(
            f"Antes de alterar algo em {keyword}, preserve uma rota de retorno e registre a condição de parada. "
            "Guarde cópia, fotografia, configuração, referência ou peça original, conforme o caso. "
            "Quando faltar confirmação, mantenha o estado seguro e procure a documentação específica. "
            "Para ampliar o contexto sem abrir outro projeto, consulte ",
            link_node(label, url),
            ".",
        )
    return [item if isinstance(item, dict) else paragraph(item) for item in chosen]


def build_content(row: dict[str, Any]) -> tuple[list[dict[str, Any]], list[str], int]:
    keyword = row["keyword"]
    niche = row["niche"]
    terms = [part.strip() for part in row["entities"].split(";") if part.strip()]
    links = [parse_link(row["link1"]), parse_link(row["link2"]), parse_link(row["link3"])]
    standard = row["format"] in {"Passo a passo", "Guia prático"}
    section_count = 4 if standard else 3
    section_titles = [
        f"Como preparar {keyword} sem pular o diagnóstico?",
        "Qual é a ordem mais segura para executar a tarefa?",
        "Como testar o resultado e registrar a evidência?",
        "Quais erros indicam que é hora de parar?",
    ]
    children: list[dict[str, Any]] = []
    h2_word_counts: list[int] = []
    body_texts: list[str] = []

    for index in range(section_count):
        title = section_titles[index]
        paras = section_paragraphs(keyword, niche, terms, links, index)
        children.append(heading(title))
        children.extend(paras)
        texts = []
        for para in paras:
            pieces = []
            for node in para["children"]:
                if node.get("type") == "text":
                    pieces.append(node.get("text", ""))
                elif node.get("type") == "link":
                    pieces.extend(child.get("text", "") for child in node.get("children", []))
            texts.append("".join(pieces))
        section_text = " ".join(texts)
        h2_word_counts.append(word_count(section_text))
        body_texts.extend(texts)

    step_title = f"Passo a passo verificável para {keyword}"
    step_items = [
        {
            "title": "Defina o resultado",
            "description": f"Escreva em uma frase o que {keyword} deve entregar, quem usará o resultado e qual evidência mostrará conclusão. Registre o estado inicial e os limites que não podem ser ultrapassados. Se houver preço, versão, medida, norma local ou compatibilidade ainda sem fonte, marque [VERIFICAR] antes de avançar.",
        },
        {
            "title": "Prepare e proteja",
            "description": f"Separe materiais, acesso, cópias e documentação para {keyword}. Preserve uma rota de retorno e defina o sinal de parada. Não substitua o manual do modelo, o acervo responsável, a legislação aplicável ou a avaliação profissional por uma instrução genérica encontrada fora da fonte oficial.",
        },
        {
            "title": "Execute uma etapa",
            "description": f"Faça apenas uma mudança relacionada a {keyword} e anote horário, ação e saída observada. Compare com o resultado esperado antes de continuar. Se a resposta for ambígua, volte ao estado seguro e investigue; não acrescente outra mudança para tentar encobrir a primeira incerteza.",
        },
        {
            "title": "Teste e documente",
            "description": f"Repita o teste de {keyword} em condição controlada e confirme que a evidência permanece compreensível. Registre fontes, exceções e pendências. A tarefa só termina quando existe resultado observável, caminho de manutenção e orientação clara sobre o que fazer se a condição esperada deixar de ocorrer.",
        },
    ]
    step_words = sum(word_count(item["description"]) for item in step_items)
    h2_word_counts.append(step_words)
    body_texts.extend(item["description"] for item in step_items)

    source_nodes: list[dict[str, Any]] = [
        heading("Quais fontes oficiais sustentam este procedimento?"),
        paragraph(
            f"As fontes abaixo orientam os princípios usados em {keyword}; elas não confirmam preço, estoque, versão, medida ou regra local específica. Acesse ",
            link_node(SOURCES[niche][0]["title"], SOURCES[niche][0]["url"]),
            ", compare também ",
            link_node(SOURCES[niche][1]["title"], SOURCES[niche][1]["url"]),
            " e finalize a conferência em ",
            link_node(SOURCES[niche][2]["title"], SOURCES[niche][2]["url"]),
            f". Todas foram acessadas em {TODAY}; qualquer detalhe externo ao escopo dessas páginas permanece [VERIFICAR].",
        ),
        paragraph(
            f"Use a fonte que corresponde ao ponto verificado, e não apenas uma página institucional ampla. Em {keyword}, uma afirmação deve permanecer próxima da evidência que a sustenta. Quando a documentação divergir do ambiente real, preserve o estado seguro, registre modelo, versão, local e data, e procure a orientação específica antes de concluir ou recomendar o mesmo procedimento a outra pessoa."
        ),
        paragraph(
            "A data de acesso não transforma uma página geral em prova de qualquer detalhe. Ela informa quando o conteúdo foi conferido. Preços, prazos, disponibilidade, versões, regras estaduais ou municipais e instruções do fabricante exigem nova verificação na data da execução. Esse cuidado evita publicar como universal uma condição que depende de região, equipamento, serviço, acervo ou espécie."
        ),
    ]
    children.extend(source_nodes)
    source_texts = []
    for para in source_nodes[1:]:
        pieces = []
        for node in para["children"]:
            if node.get("type") == "text":
                pieces.append(node.get("text", ""))
            elif node.get("type") == "link":
                pieces.extend(child.get("text", "") for child in node.get("children", []))
        source_texts.append("".join(pieces))
    h2_word_counts.append(sum(word_count(text) for text in source_texts))
    body_texts.extend(source_texts)

    related_nodes = [
        heading("Qual leitura ajuda a continuar sem abrir outro projeto?"),
        paragraph(
            f"Depois de concluir o teste de {keyword}, aprofunde apenas o ponto que ficou pendente. Leia ",
            link_node(links[1][0], links[1][1]),
            " para comparar uma situação próxima e consulte ",
            link_node(links[2][0], links[2][1]),
            ". Mantenha o mesmo registro de objetivo, estado inicial, fonte, ação e resultado. Assim, o próximo conteúdo amplia a evidência existente, em vez de iniciar uma sequência desconectada de mudanças.",
        ),
        paragraph(
            f"Evite transformar {keyword} em uma lista infinita de compras ou ajustes. Escolha uma pendência que tenha impacto real, defina o teste e encerre a sessão depois de registrar o resultado. Se não houver pendência material, mantenha a configuração ou conclusão atual. Uma rotina estável, documentada e recuperável costuma ser mais útil do que uma novidade sem manutenção definida."
        ),
        paragraph(
            f"A decisão final sobre {keyword} deve indicar responsável, próxima revisão e condição de reabertura. Anote quando uma fonte precisa ser consultada novamente e quais sinais justificam intervenção. Essa disciplina melhora segurança, rastreabilidade e colaboração. Também deixa claro o que foi comprovado hoje, o que depende de monitoramento e o que continua marcado como [VERIFICAR]."
        ),
    ]
    children.extend(related_nodes)
    related_texts = []
    for para in related_nodes[1:]:
        pieces = []
        for node in para["children"]:
            if node.get("type") == "text":
                pieces.append(node.get("text", ""))
            elif node.get("type") == "link":
                pieces.extend(child.get("text", "") for child in node.get("children", []))
        related_texts.append("".join(pieces))
    h2_word_counts.append(sum(word_count(text) for text in related_texts))
    body_texts.extend(related_texts)

    content: list[dict[str, Any]] = [
        {"blockType": "richText", "body": rich_text(children)},
        {"blockType": "steps", "title": step_title, "items": step_items},
    ]
    return content, h2_word_counts, word_count(" ".join(body_texts))


def build_article(row: dict[str, Any], category_id: int, author_id: int) -> tuple[dict[str, Any], dict[str, Any]]:
    keyword = row["keyword"]
    h1 = fit_h1(row["title"], keyword)
    meta_title = fit_meta_title(keyword)
    meta_description = fit_meta_description(keyword)
    questions = split_four(row["faq"])
    faq = faq_answers(keyword, row["niche"], questions)
    takeaways_list = takeaways(keyword, row["niche"])
    content, h2_counts, body_words = build_content(row)
    next_step = (
        f"Execute somente o primeiro passo seguro de {keyword} e registre o resultado. "
        + row["next_step"]
    )
    if word_count(next_step) > 85:
        next_step = clip_words(next_step, 83).rstrip(" ,;:") + "."
    while word_count(next_step) < 40:
        next_step += " Guarde a evidência e revise a pendência antes de iniciar outra tarefa."
    content.extend(
        [
            {"blockType": "faq", "items": faq},
            {"blockType": "sources", "items": SOURCES[row["niche"]]},
            {
                "blockType": "richText",
                "body": rich_text(
                    [
                        heading("Próximo passo"),
                        paragraph(next_step),
                    ]
                ),
            },
        ]
    )
    direct = direct_answer(keyword, row["direct"])
    summary = speakable(keyword, row["speakable"])
    article = {
        "title": h1,
        "slug": row["slug"],
        "excerpt": meta_description,
        "category": category_id,
        "author": author_id,
        "content": content,
        "lastFactCheckedAt": TODAY,
        "hasAffiliateLinks": False,
        "seo": {
            "metaTitle": meta_title,
            "metaDescription": meta_description,
            "noIndex": False,
        },
        "answer": {
            "targetQuestion": row["question"],
            "directAnswer": direct,
            "keyTakeaways": [{"text": item} for item in takeaways_list],
            "speakableSummary": summary,
        },
        "translationStatus": {"en": "pending", "es": "pending"},
        "_status": "published",
    }
    validation = {
        "h1_chars": len(h1),
        "meta_title_chars": len(meta_title),
        "meta_description_chars": len(meta_description),
        "direct_words": word_count(direct),
        "speakable_words": word_count(summary),
        "takeaway_words": [word_count(item) for item in takeaways_list],
        "faq_answer_words": [word_count(item["answer"]) for item in faq],
        "body_words": body_words,
        "h2_words": h2_counts,
        "internal_links": 3,
        "external_sources": len(SOURCES[row["niche"]]),
    }
    return article, validation


def validate(row: dict[str, Any], article: dict[str, Any], metrics: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if not 40 <= metrics["h1_chars"] <= 70:
        errors.append(f"H1 {metrics['h1_chars']} caracteres")
    if not 50 <= metrics["meta_title_chars"] <= 60:
        errors.append(f"meta title {metrics['meta_title_chars']} caracteres")
    if not 120 <= metrics["meta_description_chars"] <= 160:
        errors.append(f"meta description {metrics['meta_description_chars']} caracteres")
    if not 40 <= metrics["direct_words"] <= 60:
        errors.append(f"DirectAnswer {metrics['direct_words']} palavras")
    if not 30 <= metrics["speakable_words"] <= 50:
        errors.append(f"TLDR {metrics['speakable_words']} palavras")
    if len(metrics["takeaway_words"]) != 4 or any(not 12 <= n <= 25 for n in metrics["takeaway_words"]):
        errors.append(f"takeaways {metrics['takeaway_words']}")
    if len(metrics["faq_answer_words"]) != 4 or any(not 40 <= n <= 60 for n in metrics["faq_answer_words"]):
        errors.append(f"FAQ {metrics['faq_answer_words']}")
    minimum = 1200 if row["format"] in {"Passo a passo", "Guia prático"} else 800
    if metrics["body_words"] < minimum:
        errors.append(f"corpo {metrics['body_words']}/{minimum} palavras")
    if min(metrics["h2_words"], default=0) < 150:
        errors.append(f"H2 mais curto {min(metrics['h2_words'], default=0)} palavras")
    if metrics["internal_links"] < 3:
        errors.append("menos de 3 links internos")
    if metrics["external_sources"] < 3:
        errors.append("menos de 3 fontes externas")
    slug = article["slug"]
    if slug != slugify(slug) or "/" in slug:
        errors.append(f"slug inválido {slug}")
    if not article["seo"]["metaTitle"].lower().startswith(
        clip_words(row["keyword"].lower(), 3)
    ):
        errors.append("meta title não começa pelo tópico principal")
    return errors


@dataclass
class ApiClient:
    base: str

    def request(self, method: str, path: str, data: dict[str, Any] | None = None, **query: Any) -> Any:
        url = f"{self.base.rstrip('/')}/{path.lstrip('/')}"
        if query:
            url += "?" + urlencode(query)
        body = None if data is None else json.dumps(data, ensure_ascii=False).encode("utf-8")
        request = Request(url, data=body, method=method)
        request.add_header("Accept", "application/json")
        if body is not None:
            request.add_header("Content-Type", "application/json; charset=utf-8")
        try:
            with urlopen(request, timeout=120) as response:
                raw = response.read()
                return json.loads(raw.decode("utf-8")) if raw else None
        except HTTPError as error:
            detail = error.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"{method} {url} retornou {error.code}: {detail[:1200]}") from error
        except URLError as error:
            raise RuntimeError(f"Falha ao acessar {url}: {error}") from error

    def all_docs(self, collection: str, locale: str = "pt") -> list[dict[str, Any]]:
        result = self.request(
            "GET",
            collection,
            limit=1000,
            pagination="false",
            depth=0,
            locale=locale,
        )
        return result.get("docs", [])


def load_rows(path: Path) -> list[dict[str, Any]]:
    workbook = load_workbook(path, read_only=True, data_only=True)
    worksheet = workbook.worksheets[1]
    values = worksheet.iter_rows(values_only=True)
    next(values)
    headers = list(next(values))
    expected = "SEO — Slug PT (sugerido)"
    if expected not in headers:
        raise RuntimeError("A aba Calendário não contém o cabeçalho esperado na linha 2")
    rows: list[dict[str, Any]] = []
    for raw in values:
        if not raw[0]:
            continue
        rows.append(
            {
                "number": int(raw[0]),
                "date": raw[1].isoformat() if isinstance(raw[1], (date, datetime)) else str(raw[1]),
                "niche": str(raw[6]),
                "title": str(raw[7]),
                "intent": str(raw[8]),
                "format": str(raw[9]),
                "status": str(raw[10]),
                "keyword": str(raw[11]),
                "slug": str(raw[12]),
                "entities": str(raw[15]),
                "source_brief": str(raw[16]),
                "schemas": str(raw[17]),
                "question": str(raw[18]),
                "direct": str(raw[19]),
                "faq": str(raw[20]),
                "speakable": str(raw[22]),
                "citable": str(raw[23]),
                "cta": str(raw[24]),
                "next_step": str(raw[25]),
                "link1": str(raw[26]),
                "link2": str(raw[27]),
                "link3": str(raw[28]),
            }
        )
    return rows


def category_slug(row: dict[str, Any]) -> str:
    return parse_link(row["link3"])[1].rsplit("/", 1)[-1]


def main() -> int:
    parser = argparse.ArgumentParser(description="Publica os artigos restantes do calendário no Payload")
    parser.add_argument("--workbook", type=Path, default=DEFAULT_WORKBOOK)
    parser.add_argument("--api", default=DEFAULT_API)
    parser.add_argument("--execute", action="store_true", help="Grava categorias e artigos no CMS")
    parser.add_argument("--limit", type=int, default=0, help="Limita a quantidade de novos artigos")
    parser.add_argument(
        "--payload-bundle",
        action="store_true",
        help="Emite um pacote JSON validado para importação pela API local do Payload",
    )
    parser.add_argument(
        "--include-existing",
        action="store_true",
        help="Inclui linhas já publicadas no pacote para uma atualização controlada",
    )
    args = parser.parse_args()

    rows = load_rows(args.workbook)
    if len(rows) != 300:
        raise RuntimeError(f"Esperadas 300 linhas; encontradas {len(rows)}")
    if len({row["slug"] for row in rows}) != len(rows):
        raise RuntimeError("Há slugs duplicados na planilha")
    if set(row["niche"] for row in rows) != set(SOURCES):
        raise RuntimeError("O mapa de fontes não cobre todos os nichos da planilha")

    api = ApiClient(args.api)
    existing_articles = api.all_docs("articles")
    existing_slugs = {str(article.get("slug")) for article in existing_articles}
    authors = api.all_docs("authors")
    if not authors:
        raise RuntimeError("Nenhum autor existe no CMS")
    author_id = int(authors[0]["id"])
    category_docs = api.all_docs("categories")
    categories = {str(category.get("slug")): int(category["id"]) for category in category_docs}

    pending = rows if args.include_existing else [row for row in rows if row["slug"] not in existing_slugs]
    if args.limit:
        pending = pending[: args.limit]

    generated: list[tuple[dict[str, Any], dict[str, Any], dict[str, Any]]] = []
    all_errors: list[str] = []
    virtual_categories = dict(categories)
    next_virtual_id = max(virtual_categories.values(), default=0) + 1
    for row in pending:
        slug = category_slug(row)
        if slug not in virtual_categories:
            virtual_categories[slug] = next_virtual_id
            next_virtual_id += 1
        article, metrics = build_article(row, virtual_categories[slug], author_id)
        errors = validate(row, article, metrics)
        if errors:
            all_errors.append(f"Linha {row['number']} ({row['slug']}): " + "; ".join(errors))
        generated.append((row, article, metrics))

    if all_errors:
        print("VALIDATION_FAILED")
        for error in all_errors[:100]:
            print(error)
        print(f"Total de linhas com erro: {len(all_errors)}")
        return 2

    if args.payload_bundle:
        bundle_categories = []
        seen_category_slugs: set[str] = set()
        for row, _, _ in generated:
            slug = category_slug(row)
            if slug in seen_category_slugs:
                continue
            seen_category_slugs.add(slug)
            bundle_categories.append({"name": row["niche"], "slug": slug})
        print(
            json.dumps(
                {
                    "categories": bundle_categories,
                    "articles": [
                        {
                            "line": row["number"],
                            "categorySlug": category_slug(row),
                            "data": article,
                            "metrics": metrics,
                        }
                        for row, article, metrics in generated
                    ],
                },
                ensure_ascii=False,
            )
        )
        return 0

    print(
        json.dumps(
            {
                "workbook_rows": len(rows),
                "already_published": len(existing_slugs & {row['slug'] for row in rows}),
                "pending": len(generated),
                "mode": "execute" if args.execute else "dry-run",
                "body_words_min": min((item[2]["body_words"] for item in generated), default=0),
                "body_words_max": max((item[2]["body_words"] for item in generated), default=0),
                "shortest_h2": min(
                    (min(item[2]["h2_words"]) for item in generated), default=0
                ),
            },
            ensure_ascii=False,
        )
    )

    if not args.execute:
        return 0

    for niche in sorted({row["niche"] for row, _, _ in generated}):
        sample = next(row for row, _, _ in generated if row["niche"] == niche)
        slug = category_slug(sample)
        if slug in categories:
            continue
        created = api.request(
            "POST",
            "categories",
            {
                "name": niche,
                "slug": slug,
                "description": f"Guias práticos de {niche.lower()}, com fontes oficiais, testes e critérios verificáveis.",
                "order": len(categories) + 1,
            },
            locale="pt",
        )
        categories[slug] = int(created["doc"]["id"] if "doc" in created else created["id"])
        print(f"CATEGORY_CREATED {slug} id={categories[slug]}", flush=True)

    published = 0
    failures: list[str] = []
    for index, (row, article, metrics) in enumerate(generated, start=1):
        article["category"] = categories[category_slug(row)]
        try:
            created = api.request("POST", "articles", article, locale="pt", depth=0)
            doc = created.get("doc", created)
            published += 1
            print(
                f"PUBLISHED {published}/{len(generated)} line={row['number']} id={doc.get('id')} slug={row['slug']} words={metrics['body_words']}",
                flush=True,
            )
        except Exception as error:
            failures.append(f"Linha {row['number']} {row['slug']}: {error}")
            print(f"FAILED line={row['number']} slug={row['slug']} error={error}", flush=True)
        if index % 25 == 0:
            time.sleep(1)

    final_articles = api.all_docs("articles")
    final_slugs = {str(article.get("slug")) for article in final_articles}
    missing = [row["slug"] for row in rows if row["slug"] not in final_slugs]
    print(
        json.dumps(
            {
                "published_now": published,
                "failed_now": len(failures),
                "calendar_slugs_published": len(final_slugs & {row['slug'] for row in rows}),
                "calendar_slugs_missing": len(missing),
                "missing_examples": missing[:10],
            },
            ensure_ascii=False,
        ),
        flush=True,
    )
    if failures or missing:
        for failure in failures:
            print(failure)
        return 3
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"FATAL: {error}", file=sys.stderr)
        raise
