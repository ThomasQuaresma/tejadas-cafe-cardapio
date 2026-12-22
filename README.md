# Cardápio digital do Tejada's Café

Site estático, sem build e sem dependências. Funciona no GitHub Pages e em qualquer hospedagem.

## Onde fica cada coisa

| Caminho | O que é |
|---|---|
| `dados/cardapio.json` | **Todo o conteúdo**: loja, horários, categorias, itens e preços |
| `assets/fotos/<categoria>/<item>.webp` | Uma pasta por categoria, um arquivo por item |
| `assets/marca/` | Ícones |
| `index.html`, `css/`, `js/` | A interface. Não precisa mexer para mudar o cardápio |
| `ferramentas/cardapio.py` | Prepara fotos, valida os dados e gera o QR |
| `qr/placa-mesa.html` | Placa A6 para imprimir, depois de gerar o QR |

## Como a fila funciona

A posição na lista é a posição na tela. A primeira categoria aparece primeiro, e o **primeiro item de cada categoria ganha a foto grande**. Para mudar a ordem, mova o bloco `{ ... }`. As cores das faixas se alternam sozinhas quando uma categoria nova entra.

```json
{ "id": "croissant", "nome": "Croissant", "descricao": "Folhado e dourado.", "preco": 13.9,
  "foto": "assets/fotos/cafe-da-manha/croissant.webp" }
```

| Campo | Uso |
|---|---|
| `id` | Único na categoria: minúsculas, sem acento, com hífen |
| `preco` | Número com ponto (`13.9`). `null` mostra "Consulte" |
| `foto` | `null` mostra a xícara no lugar |
| `foco` | Opcional. Parte da foto que não pode ser cortada, como `"50% 70%"` (horizontal, vertical) |
| `selo` | Opcional. Etiqueta como "Novidade" |
| `disponivel` | Opcional. `false` mostra "Esgotado hoje" |
| `opcoes` | Opcional, no lugar do preço único: `[{"nome": "P", "preco": 9.9}, {"nome": "G", "preco": 13.9}]` |
| `revisar` | Lembrete interno, não aparece no site |

## Adicionar um item

```
pip install pillow "qrcode[pil]"
python ferramentas/cardapio.py foto "C:\caminho\foto.jpg" doces torta-de-limao
```

Depois cole o item na categoria, na posição desejada, e confira:

```
python ferramentas/cardapio.py validar
```

Fotos verticais (4:5 ou 9:16) ficam melhores na tela cheia.

## Ver no computador

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia a leitura do JSON. Use:

```
python -m http.server 8000
```

e abra `http://localhost:8000`.

## Antes de entregar ao cliente

- [ ] Trocar os preços fictícios e mudar `"demonstracao"` para `false`
- [ ] Confirmar nomes e descrições dos itens com `"revisar": true`
- [ ] Remover a linha `noindex` do `index.html`
- [ ] Pedir o logo em vetor (o atual foi redesenhado a partir da foto do perfil) e as fotos originais (as atuais têm no máximo 640px)
- [ ] Gerar o QR **com o domínio definitivo**. Um QR impresso não muda de endereço

## Painel no futuro

O painel só precisa ler e gravar `dados/cardapio.json` e salvar fotos em `assets/fotos/<categoria>/`. Enviar foto, escolher a categoria e arrastar na fila equivalem a inserir ou mover um item em `categorias[].itens`. O cardápio não muda.
