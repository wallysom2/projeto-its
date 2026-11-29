# GitAreas

As quatro áreas do Git lado a lado, com arquivos e commits que voam de uma para outra a cada comando.

| Área | Cor | O que aparece |
|---|---|---|
| Diretório de trabalho | `area-work` (âmbar) | Todos os arquivos. `U` novo, `M` modificado, `✓` limpo |
| Staging area | `area-stage` (violeta) | Cópias marcadas com `A`: o que entra no próximo commit |
| Repositório local | `area-repo` (= `accent`) | Cartões de commit: hash, mensagem, nº de arquivos |
| Remoto | `area-remote` (azul) | Os mesmos cartões, depois de `git push` |

Essas quatro cores são **reservadas**: em todo o Ramo, âmbar sempre quer dizer "mudança ainda não preparada", violeta "preparado", verde-azulado "gravado" e azul "no remoto". Não use essas cores para outra coisa.

**Movimento**: o elemento sai do lugar antigo e voa até o novo (FLIP, 520ms) com `shadow-raised` durante o voo. Depois do commit o arquivo continua no diretório de trabalho, só que limpo: o commit é uma foto, não uma mudança de lugar.

```js
const a = Ramo.areas(el, { files: ['index.html', 'style.css'] });
a.edit('app.js'); a.add('.'); a.commit('Mensagem'); a.push(); // cada um retorna { ok, explain | hint }
```
No celular as colunas viram uma grade 2×2.
