# -*- coding: utf-8 -*-
"""
Extrai de todos os HTMLs da pasta produtos: título, URLs do carrossel,
descrição e avaliações. Gera dois CSVs organizados:
  - produtos.csv: um produto por linha, colunas fixas para imagens
  - avaliacoes.csv: uma avaliação por linha
"""
import os
import re
import csv

PASTA_PRODUTOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "produtos")
PASTA_SAIDA = os.path.dirname(os.path.abspath(__file__))
CSV_PRODUTOS = os.path.join(PASTA_SAIDA, "produtos.csv")
CSV_AVALIACOES = os.path.join(PASTA_SAIDA, "avaliacoes.csv")
SEP_CSV = ";"
MAX_IMAGENS_CARROSSEL = 25  # colunas url_carrossel_1 ... url_carrossel_25


def limpar_texto(s):
    if not s:
        return ""
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.IGNORECASE)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"&amp;", "&", s)
    s = re.sub(r"&lt;", "<", s)
    s = re.sub(r"&gt;", ">", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def extrair_titulo(html):
    m = re.search(r'<span\s+id="titulo-do-produto"[^>]*>([^<]*)</span>', html)
    return limpar_texto(m.group(1)) if m else ""


def extrair_urls_carrossel(html):
    m = re.search(r'<div\s+id="imagens-do-produto"[^>]*>(.*?)</div>', html, re.DOTALL)
    if not m:
        return []
    bloco = m.group(1)
    urls = re.findall(r'src="([^"]+)"', bloco)
    return urls


def extrair_descricao(html):
    m = re.search(r'<div\s+id="descrição-do-produto"[^>]*><div[^>]*>(.*?)</div>\s*</div>', html, re.DOTALL)
    if not m:
        return ""
    return limpar_texto(m.group(1))


def extrair_avaliacoes(html):
    # id pode variar por encoding (ç); conteúdo até o </div> do container e depois <div carrossel-2 ou height:20px
    m = re.search(
        r'<div\s+id="avalia[^"]*do-produto"[^>]*>(.*)</div>\s*<div\s+(?:id="carrossel-2"|style="width:100%;height:20px")',
        html,
        re.DOTALL,
    )
    if not m:
        return []
    conteudo = m.group(1).strip()
    if not conteudo:
        return []
    partes = re.split(
        r'<div\s+style="display:flex;flex-flow:column;gap:8px;padding:12px\s+0;border-bottom[^"]*"[^>]*>',
        conteudo,
    )
    avaliacoes = []
    for bloco in partes[1:]:
        # usar bloco inteiro para extrair img e <p> (não cortar no primeiro </div>)
        nota_data = ""
        mm = re.search(r"Avaliação\s+(\d+\s+de\s+\d)\s+·\s+([^<]+)", bloco)
        if mm:
            nota_data = f"{mm.group(1)} · {mm.group(2).strip()}"
        urls = re.findall(r'<img\s+src="([^"]+)"', bloco)
        msg = ""
        pm = re.search(r"<p\s+[^>]*>([^<]*)</p>", bloco)
        if pm:
            msg = limpar_texto(pm.group(1))
        avaliacoes.append({"nota_data": nota_data, "urls": urls, "mensagem": msg})
    return avaliacoes


def processar_arquivo(caminho):
    try:
        with open(caminho, "r", encoding="utf-8", errors="replace") as f:
            html = f.read()
    except Exception as e:
        return None, str(e)
    titulo = extrair_titulo(html)
    urls_carrosel = extrair_urls_carrossel(html)
    descricao = extrair_descricao(html)
    avaliacoes = extrair_avaliacoes(html)
    return {
        "arquivo": os.path.basename(caminho),
        "titulo": titulo,
        "urls_carrossel_lista": urls_carrosel,
        "descricao": descricao,
        "avaliacoes_lista": avaliacoes,
    }, None


def main():
    arquivos = [f for f in os.listdir(PASTA_PRODUTOS) if f.lower().endswith(".html")]
    arquivos.sort()
    produtos = []
    erros = []

    for i, nome in enumerate(arquivos):
        caminho = os.path.join(PASTA_PRODUTOS, nome)
        if not os.path.isfile(caminho):
            continue
        dados, err = processar_arquivo(caminho)
        if err:
            erros.append((nome, err))
            continue
        produtos.append(dados)
        if (i + 1) % 50 == 0:
            print(f"Processados {i + 1}/{len(arquivos)}...")

    # ---- Produtos: uma linha por produto, colunas fixas para imagens ----
    colunas_produto = ["arquivo", "titulo", "descricao"] + [
        f"url_carrossel_{j}" for j in range(1, MAX_IMAGENS_CARROSSEL + 1)
    ]
    with open(CSV_PRODUTOS, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=SEP_CSV, quoting=csv.QUOTE_MINIMAL)
        w.writerow(colunas_produto)
        for p in produtos:
            urls = (p["urls_carrossel_lista"] + [""] * MAX_IMAGENS_CARROSSEL)[:MAX_IMAGENS_CARROSSEL]
            row = [p["arquivo"], p["titulo"], p["descricao"]] + urls
            w.writerow(row)

    # ---- Avaliações: uma linha por avaliação ----
    colunas_avaliacao = [
        "arquivo_produto",
        "titulo_produto",
        "numero_avaliacao",
        "nota_e_data",
        "urls_fotos",
        "mensagem",
    ]
    with open(CSV_AVALIACOES, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=SEP_CSV, quoting=csv.QUOTE_MINIMAL)
        w.writerow(colunas_avaliacao)
        for p in produtos:
            for num, av in enumerate(p["avaliacoes_lista"], start=1):
                urls_fotos = " | ".join(av["urls"]) if av["urls"] else ""
                w.writerow([
                    p["arquivo"],
                    p["titulo"],
                    num,
                    av["nota_data"],
                    urls_fotos,
                    av["mensagem"],
                ])

    print(f"Pronto. {len(produtos)} produtos em {CSV_PRODUTOS}")
    print(f"       Avaliações em {CSV_AVALIACOES}")
    if erros:
        print(f"Erros em {len(erros)} arquivo(s):", erros[:5])
    return 0


if __name__ == "__main__":
    main()
