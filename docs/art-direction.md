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

- **Shinobi**: a folha de origem 8×3 contém as corridas para baixo, direita e cima; a de 6×3 contém idle frontal, dash lateral e ataque (kunai, corte e selo). Cada linha é lida da esquerda para a direita. Remova o fundo magenta e a contaminação de cor nas bordas; mantenha escala e âncora de pés comuns aos quadros novos. A textura `art_shinobi` usa uma grade final de 10×5 (960×480 px), com a seguinte ordem:

  | Chave em `anims.json` | Quadros em `art_shinobi` | Reprodução |
  |---|---:|---|
  | `art_shinobi_idle_down` | 0–5 | 6 fps, loop |
  | `art_shinobi_run_down` | 6–13 | 12 fps, loop |
  | `art_shinobi_run_right` | 14–21 | 12 fps, loop |
  | `art_shinobi_run_up` | 22–29 | 12 fps, loop |
  | `art_shinobi_dash` | 30–35 | 18 fps, uma vez |
  | `art_shinobi_attack` | 36–41 | 12 fps, uma vez |
  | `art_shinobi_idle_right` | 42–45 | 6 fps, loop; quadros anteriores |
  | `art_shinobi_idle_up` | 46–49 | 6 fps, loop; quadros anteriores |

  Em jogo, a prioridade é dash, ataque, corrida direcional e, por último, idle frontal. A corrida usa oito quadros por direção e espelha a corrida da direita para a esquerda. Quando o shinobi está parado, sem esquivar nem atacar, usa `art_shinobi_idle_down` sem espelhamento, mantendo a roupa azul nova independentemente da última direção. Os idles antigos de direita e cima continuam no pack, mas não são usados pelo protagonista. **Pendente:** novos `idle_right` e `idle_up` no figurino azul e clipes `hit` e `death` do herói (ver [roadmap](roadmap.md#52-arte)).

  O jogo inicia `art_shinobi_dash` do primeiro quadro ao esquivar e acelera a reprodução durante a esquiva. A animação `art_shinobi_attack` é acionada ao concluir a conjuração de jutsus e do Ultimate e ao executar fusões duplas, técnicas Anbu e fusões triplas (Kage), inclusive em movimento. O disparo de kunai também aciona o ataque quando o shinobi está parado, mas não tem prioridade sobre a corrida.

- **Inimigos**: 4×1, `_move` (8 fps) ou `_drift` para o fantasma (6 fps), em loop. **Chefes**: 4×2, `_ready` / `_float` em loop a 7 fps; `_attack` / `_cast` uma vez a 10 fps.
- **Invocações**: 4×1, sapo `_hop`, corvo `_fly`, lobo `_run`, 8 fps em loop. **VFX**: 4×1, `_play`, 12 fps uma vez; efeitos e projéteis direcionais apontam para +X.
- **Ícones**: 4×4, índices 0–15: fogo, água, terra, raio; vento, taijutsu, pergaminho de ninjutsu, genjutsu; kunai, shuriken, sapo, corvo; lobo, onigiri, orbe, baú. O ícone 9 não é o novo projétil.
- **Projéteis**: `art_kunai` permanece estático. `art_shuriken` tem quatro frames 0–3 e `art_shuriken_spin` a 12 fps em loop; disparado pelos clones do **Clone das Sombras** (`src/game/scenes/GameScene.ts`), com fallback para `art_kunai` / `proj_kunai`.
- **Vila Shinobi**: 97 tiles em uma grade 12×9 (frames 0–96), 53 props separados. O frame 0 é o chão repetido; preserve a continuidade nas quatro bordas e preserve as máscaras dos tiles de transição. **HUD**: 23 imagens, incluindo três barras com preenchimento pintado na própria imagem.

Inventário dos sprites de inimigos e chefes, matriz Idle/Walk/Attack/Hit/Death/Special, layout das folhas `_full` e fichas visuais de cada inimigo: veja [`art-enemies.md`](art-enemies.md).

## Pipeline

1. Gere uma folha de referência do protagonista com `generate_image`, `quality="high"`. Passe-a em `input_image_paths` ao gerar as outras categorias. Use as grades do pack como referência de layout; deixe margens para separar cada pose. A arte vem da ilustração gerada, não de desenho procedural.
2. Recorte por componente e por linha, ou por caixas explícitas quando as poses se aproximarem. O utilitário de trabalho `~/work/slice.py` usa o alfa existente ou remove o fundo branco estimando a cor original de cada borda. Preserve transparência parcial de brilhos; não deixe branco embutido no contorno.
3. Use uma única escala por sequência e mantenha a âncora ao encaixar cada recorte. Reduza com Lanczos e transparência, sem distorcer proporções. Monte os frames em RGBA nas grades declaradas. Para UI e props, ajuste proporcionalmente ao quadro 2×, com folga transparente.
4. Valide todas as texturas e referências de animação no loader Phaser, rode `npm test` e `npm run build`; confira os recortes sobre fundos escuro e claro e em prévia ampliada.

## Integration notes for src/

As compensações de escala e hitbox para o pacote Anime 2D HD 2× abaixo **já estão integradas na `main`** (PR #18) e servem de referência ao adicionar novos assets HD sem alterar o tamanho lógico nem as colisões.

- **`src/main.ts`**: mantém `pixelArt: false`, `antialias: true`, `antialiasGL: true` e `roundPixels: false`. Em `GameScene.create`, `startFollow(this.player, false, 0.12, 0.12)` evita reativar o arredondamento na câmera.
- **`src/game/art.ts`**: preserva as origens normalizadas de `ENEMY_ART_MAP` / `ENEMY_FULL_ART_MAP` (`0.5, 44/48` para terrestres, `0.5, 0.625` para o Corvo Espião e `0.5, 81/88` para chefes). Não há `setDisplaySize` aqui. Em `spawnArtVfx`, `setScale((opts.scale ?? 1.25) / 2)` mantém o padrão em `0.625`; não use esse helper para o shuriken em loop, pois ele destrói o sprite ao terminar a animação.
- **`GameScene`**: aplica escala `0.5` no caminho HD para jogador, inimigos, chefes, props, baú, kunai, shuriken e projétil de vento, mantendo jogador e inimigos em 48×48 e chefes padrão em 88×88 de tamanho de exibição. Usa `0.42` para clones, `0.7` para a prévia do herói, `isSage ? 0.675 : (0.95 + lvl * 0.03) / 2` para o sapo, `0.44` / `0.31` para orbes grandes/pequenos e `0.425` para onigiri. Divide por dois as escalas de projéteis animados de fogo (`1 + (lvl - 1) * 0.08`) e água (`1 + (lvl - 1) * 0.06`) no caminho HD, preservando os fallbacks. Para o chão, `setTileScale(0.75, 0.75)` mantém a repetição de 48×48 no mundo. Ícones (24×24 ou 34×34) e fita (`Math.min(440, w - 36)` × 86) já usam `setDisplaySize`.
- **Arcade Physics**: com escala visual 0.5×, os argumentos locais dos círculos presos a frames HD são dobrados: jogador `setCircle(28, 20, 40)`, fogo/vento `setCircle(24, 56, 16)`, água `setCircle(28, 52, 12)` e shuriken `setCircle(24, 8, 8)`. Em `spawnEnemy`, os offsets são calculados na geometria lógica (`enemy.width / 2` e `enemy.height / 2`), dobrando o raio e os offsets resultantes em `setCircle`.
