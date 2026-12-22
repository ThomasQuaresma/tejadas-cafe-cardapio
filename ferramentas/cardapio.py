"""Ferramentas do cardápio. Precisa de: pip install pillow "qrcode[pil]"

  python ferramentas/cardapio.py foto CAMINHO_DA_FOTO categoria item
      Reduz a foto, converte para WebP e salva em assets/fotos/categoria/item.webp

  python ferramentas/cardapio.py validar
      Confere dados/cardapio.json antes de subir para o Git

  python ferramentas/cardapio.py qr https://endereco-do-cardapio
      Gera qr/qrcode.png e qr/qrcode.svg (a placa qr/placa-mesa.html usa o SVG)
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "dados" / "cardapio.json"
ID_OK = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")


def foto(origem, categoria, item):
    from PIL import Image, ImageOps

    for nome in (categoria, item):
        if not ID_OK.fullmatch(nome):
            sys.exit(f'"{nome}" inválido: use só letras minúsculas sem acento, números e hífen.')
    img = ImageOps.exif_transpose(Image.open(origem)).convert("RGB")  # respeita a rotação do celular
    img.thumbnail((1200, 1600))
    destino = RAIZ / "assets" / "fotos" / categoria / f"{item}.webp"
    destino.parent.mkdir(parents=True, exist_ok=True)
    img.save(destino, quality=82, method=6)
    print(f"Salva: {destino.stat().st_size // 1024} KB, {img.width}x{img.height}")
    print(f'No cardapio.json use:  "foto": "{destino.relative_to(RAIZ).as_posix()}"')


def preco_ok(v):
    return v is None or (isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0)


def validar():
    try:
        dados = json.loads(DADOS.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        sys.exit(f"ERRO: cardapio.json quebrado na linha {e.lineno}, coluna {e.colno}: {e.msg}")
    erros, revisar, sem_foto, vistos, total = [], [], [], set(), 0
    for cat in dados["categorias"]:
        if not ID_OK.fullmatch(cat.get("id", "")) or cat["id"] in vistos:
            erros.append(f'categoria com id inválido ou repetido: "{cat.get("id")}"')
        vistos.add(cat.get("id"))
        print(f'\n{cat.get("nome", "SEM NOME")}')
        for pos, it in enumerate(cat.get("itens", []), 1):
            total += 1
            nome = it.get("nome") or "SEM NOME"
            chave = f'{cat.get("id")}/{it.get("id")}'
            print(f"  {pos}. {nome}")
            if not it.get("nome"):
                erros.append(f"{chave}: falta o nome")
            if not ID_OK.fullmatch(it.get("id", "")) or chave in vistos:
                erros.append(f"{chave}: id inválido ou repetido")
            vistos.add(chave)
            for v in [it.get("preco"), *(o.get("preco") for o in it.get("opcoes", []))]:
                if not preco_ok(v):
                    erros.append(f"{chave}: preço {v!r} deve ser número com ponto (ex.: 18.9), sem aspas")
            if not it.get("foto"):
                sem_foto.append(nome)
            elif not (RAIZ / it["foto"]).is_file():
                erros.append(f'{chave}: foto não encontrada: {it["foto"]}')
            if it.get("revisar"):
                revisar.append(nome)
    if not (RAIZ / dados["loja"]["capa"]).is_file():
        erros.append("loja: foto da capa não encontrada")
    print(f"\n{total} itens em {len(dados['categorias'])} categorias")
    if sem_foto:
        print("Sem foto:", ", ".join(sem_foto))
    if revisar:
        print("Confirmar nome e descrição com o cliente:", ", ".join(revisar))
    if dados.get("demonstracao"):
        print("Modo demonstração LIGADO: preços fictícios, com aviso na tela")
    if erros:
        sys.exit("\nERROS:\n  " + "\n  ".join(erros))
    print("Tudo certo, pode subir.")


def qr(url):
    import qrcode
    from qrcode.image.svg import SvgPathImage

    if not re.match(r"https?://\S+$", url):
        sys.exit("Passe o endereço completo, começando com https://")
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, box_size=24, border=4)
    q.add_data(url)
    q.make(fit=True)
    pasta = RAIZ / "qr"
    pasta.mkdir(exist_ok=True)
    q.make_image(fill_color="#2c0a07", back_color="white").save(pasta / "qrcode.png")
    q.make_image(image_factory=SvgPathImage).save(str(pasta / "qrcode.svg"))
    print(f"QR gerado em qr/ apontando para {url}")
    print("Teste com o celular antes de imprimir.")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    comandos = {"foto": (foto, 3), "validar": (validar, 0), "qr": (qr, 1)}
    nome, *args = sys.argv[1:] or [""]
    if nome not in comandos or len(args) != comandos[nome][1]:
        sys.exit(__doc__)
    comandos[nome][0](*args)
