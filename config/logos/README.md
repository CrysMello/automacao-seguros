# Logos da evidência em Word

Coloque aqui as duas logos do cabeçalho da evidência:

| Arquivo | Posição |
|---|---|
| `logo-esquerda.png` (ou `.jpg`) | Canto esquerdo do cabeçalho |
| `logo-direita.png` (ou `.jpg`) | Canto direito do cabeçalho |

- Formatos: **PNG** ou **JPG**. PNG com fundo transparente fica melhor.
- Tamanho: qualquer um; o gerador reduz para caber (até 42 px de altura e 150 px de largura),
  mantendo a proporção. Logos horizontais ficam mais legíveis.
- Sem arquivo, aquele lado do cabeçalho fica vazio (a evidência é gerada normalmente).
- Para usar outro caminho, defina no `.env`: `LOGO_ESQUERDA=caminho/arquivo.png` e `LOGO_DIREITA=...`.
