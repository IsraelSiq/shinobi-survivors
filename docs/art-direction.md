# Direção de arte — Shinobi Survivors

## Estilo e paleta

**Anime 2D ilustrado em alta definição**, em vista superior 3/4. Use traço nítido e contínuo, sombras em planos de cor e poucos detalhes finos: cabeça, mãos, arma e pose precisam ser legíveis no tamanho do jogo. Nada de pixel art, contornos serrilhados ou ampliação por nearest-neighbor no jogo. A luz vem de cima e da esquerda. Em poses terrestres, mantenha a base dos pés estável entre quadros; em voo, use o centro do tronco.

A paleta dá mais espaço a vermelho, laranja e amarelo saturados sobre uma base de índigo e azul-marinho. Use os tons quentes para marcar o protagonista, metal dourado, madeira laqueada e elementos de interação, sem competir com os sinais de combate. Mantenha a cor própria dos elementos: fogo laranja-vermelho, água azul, terra ocre, raio amarelo elétrico e vento verde-menta. Genjutsu usa violeta, fumaça é neutra e o selo de invocação é dourado.

| Função | Cores de referência |
|---|---|
| Contorno / sombra | `#161523`, `#28243A` |
| Índigo / tecido | `#1B2440`, `#354970`, `#667DAF` |
| Vermelho / laranja | `#8B2027`, `#D9342D`, `#F56C28` |
| Ouro / luz | `#915C17`, `#E6AA22`, `#FFDC59` |
| Pergaminho / metal | `#D8A65B`, `#FFE4A3`, `#A9B3C7` |
| Arena / folhagem | `#1E2620`, `#305442`, `#658348` |

A identidade visual é **100% original**: cores são referências gerais, não modelos de figurino. Não reproduza personagens, roupas reconhecíveis, símbolos de clãs, emblemas, marcas ou nomes de outras franquias. Use kunai, shuriken, torii, oni e pergaminhos como motivos genéricos com desenho próprio.

## Tamanho, grade e âncora

As texturas têm densidade **2×**. As dimensões de origem são pixels do PNG, não unidades do mundo. As âncoras abaixo também estão em pixels da origem; os respectivos valores normalizados não mudam.

| Categoria | Frame HD | Base lógica | Âncora HD |
|---|---:|---:|---|
| Shinobi / inimigos | 96×96 | 48×48 | (48,88), pés/eixo do personagem |
| Chefes | 176×176 | 88×88 | (88,162), pés/base |
| Invocações | 128×128 | 64×64 | sapo (64,112), corvo (64,68), lobo (64,114) |
| VFX | 160×80 | 80×40 | (80,40), centro fixo por sequência |
| Ícones | 128×128 | 64×64 | (64,64), aro dourado inteiro |
| Onigiri / orbe | 64×64 | 32×32 | (32,32) |
| Baú | 72×72 | 36×36 | (36,36) |
| Kunai | 64×32 | 32×16 | (32,16), ponta voltada para +X |
| Shuriken | 64×64 | 32×32 | (32,32), eixo de rotação |
| Tiles | 64×64 | 32×32 | canto superior esquerdo na grade |
| Props / HUD | 2× do tamanho anterior | variável | centro; bordas transparentes no encaixe |

O `pack.json` usa URLs relativas `assets/…`, chaves `art_*` e grades sem espaçamento, numeradas da esquerda para a direita, de cima para baixo. O loader registra `art_anims` pelo próprio pack. Não registre as animações uma segunda vez.

- **Shinobi**: 10×3; baixo, direita e cima. Em cada linha, quatro idle a 6 fps seguidos por seis run a 12 fps, todos em loop. Espelhe a direita para a esquerda.
- **Inimigos**: 4×1, `_move` (8 fps) ou `_drift` para o fantasma (6 fps), em loop. **Chefes**: 4×2, `_ready` / `_float` em loop a 7 fps; `_attack` / `_cast` uma vez a 10 fps.
- **Invocações**: 4×1, sapo `_hop`, corvo `_fly`, lobo `_run`, 8 fps em loop. **VFX**: 4×1, `_play`, 12 fps uma vez; efeitos e projéteis direcionais apontam para +X.
- **Ícones**: 4×4, índices 0–15: fogo, água, terra, raio; vento, taijutsu, pergaminho de ninjutsu, genjutsu; kunai, shuriken, sapo, corvo; lobo, onigiri, orbe, baú. O ícone 9 não é o novo projétil.
- **Projéteis**: `art_kunai` permanece estático. `art_shuriken` tem quatro frames 0–3 e `art_shuriken_spin` a 12 fps em loop; registrado para a futura integração, não disparado pelo jogo atual.
- **Vila Shinobi**: 97 tiles em uma grade 12×9 (frames 0–96), 53 props separados. O frame 0 é o chão repetido; preserve a continuidade nas quatro bordas e preserve as máscaras dos tiles de transição. **HUD**: 23 imagens, incluindo três barras com preenchimento pintado na própria imagem.

Inventário dos sprites de inimigos e chefes, matriz Idle/Walk/Attack/Hit/Death/Special, layout das folhas `_full` e fichas visuais de cada inimigo: veja [`art-enemies.md`](art-enemies.md).

## Pipeline

1. Gere uma folha de referência do protagonista com `generate_image`, `quality="high"`. Passe-a em `input_image_paths` ao gerar as outras categorias. Use as grades do pack como referência de layout; deixe margens para separar cada pose. A arte vem da ilustração gerada, não de desenho procedural.
2. Recorte por componente e por linha, ou por caixas explícitas quando as poses se aproximarem. O utilitário de trabalho `~/work/slice.py` usa o alfa existente ou remove o fundo branco estimando a cor original de cada borda. Preserve transparência parcial de brilhos; não deixe branco embutido no contorno.
3. Use uma única escala por sequência e mantenha a âncora ao encaixar cada recorte. Reduza com Lanczos e transparência, sem distorcer proporções. Monte os frames em RGBA nas grades declaradas. Para UI e props, ajuste proporcionalmente ao quadro 2×, com folga transparente.
4. Valide todas as texturas e referências de animação no loader Phaser, rode `npm test` e `npm run build`; confira os recortes sobre fundos escuro e claro e em prévia ampliada.

## Integration notes for src/

Este pacote troca apenas arquivos de arte; o jogo já carrega o pack e usa parte dos assets. O Phaser atual usa o tamanho de origem em vários caminhos, então as texturas HD aparecem maiores e podem alterar hitboxes até a sessão de código do Jarvis aplicar as compensações abaixo.

- **`src/main.ts`**: use `pixelArt: false`, `antialias: true`, `antialiasGL: true` e `roundPixels: false`. Em `GameScene.create`, use `startFollow(this.player, false, 0.12, 0.12)` para não reativar o arredondamento na câmera.
- **`src/game/art.ts`**: preserve as origens normalizadas de `ENEMY_ART_MAP` (`0.5, 44/48` e `0.5, 81/88`). Não há `setDisplaySize` aqui. Em `spawnArtVfx`, use `setScale((opts.scale ?? 1.25) / 2)`; o padrão fica `0.625`. Não use esse helper para o shuriken em loop, pois ele espera que a animação termine para destruir o efeito.
- **`GameScene`**: aplique `0.5` apenas ao caminho HD para jogador, inimigos, chefes, props, baú, kunai e projétil de vento. Mantenha o jogador e inimigos em 48×48 e chefes em 88×88 de tamanho de exibição. Use `0.42` para clones, `0.7` para a prévia do herói, `isSage ? 0.675 : (0.95 + lvl * 0.03) / 2` para o sapo, `0.44` / `0.31` para orbes grandes/pequenos e `0.425` para onigiri. Divida por dois as escalas de projéteis animados de fogo (`1 + (lvl - 1) * 0.08`) e água (`1 + (lvl - 1) * 0.06`) no caminho HD. Não altere os fallbacks. Para o chão, `setTileScale(0.75, 0.75)` mantém a repetição de 48×48 no mundo. Ícones (24×24 ou 34×34) e fita (`Math.min(440, w - 36)` × 86) já usam `setDisplaySize` e não precisam de ajuste.
- **Arcade Physics**: com escala visual 0.5×, dobre os argumentos locais dos círculos presos a frames HD: jogador `setCircle(28, 20, 40)`, fogo/vento `setCircle(24, 56, 16)`, água `setCircle(28, 52, 12)`. Em `spawnEnemy`, calcule os offsets na geometria lógica anterior (`enemy.width / 2` e `enemy.height / 2` como largura e altura lógicas), inclusive o arredondamento anterior, e dobre o raio e os offsets resultantes na chamada `setCircle`. Verifique os corpos automáticos de pickups/kunai e as colisões junto com a parte visual.
