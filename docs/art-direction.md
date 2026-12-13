# Direção de Arte 2D — Shinobi Survivors

Guia curto para manter todo asset 2D consistente em **escala, paleta, estilo e formato Phaser 3**. Vale para sprites, inimigos, projéteis, ícones, VFX, tilesets e HUD.

## 1. Estilo

- **Pixel art top-down 3/4** (vemos a frente e o topo da cabeça), proporção *chibi*: cabeça ≈ 40% da altura do personagem.
- **Contorno externo de 1px** na cor *Ink* (`#141021`) em toda silhueta; detalhes internos sem contorno, só por contraste de cor.
- **Luz vinda do canto superior esquerdo**: tom claro no topo/esquerda, tom escuro na base/direita.
- **Pixel art sem interpolação no jogo**: use filtro nearest. A arte Gemini conserva as cores da fonte e usa transparência parcial para bordas, partículas e brilhos.
- **Sombra no chão**: quando necessária, use uma elipse `rgba(20,16,33,0.35)` separada do sprite. Algumas árvores já têm sombra desenhada.
- **Leitura em 1 segundo**: diferencie as silhuetas e cores (Shinobi em índigo/carmim, Ronin em oliva/palha, Kunoichi em violeta e Samurai com armadura aço-teal e chifres dourados).

### Temática 100% original
- Proibido usar nomes, símbolos, selos, bandanas com emblemas, olhos especiais, roupas ou personagens de franquias existentes (ex.: nada de folha/redemoinho em bandana, nada de nomes de vilas, clãs ou personagens conhecidos).
- A placa da bandana do jogador é **lisa (aço)**; emblemas futuros devem ser desenhos próprios do projeto e registrados neste guia.
- Elementos de folclore genérico (kunai, pergaminho, kabuto, chapéu de palha, oni, máscara *menpo*) podem ser usados, sempre com desenho próprio.

## 2. Escala top-down

| Categoria | Frame (px no jogo) | Âncora em pixels dentro do frame |
| :--- | :---: | :--- |
| Shinobi / inimigos | 48×48 | (24, 44), eixo do corpo na linha dos pés |
| Chefes | 88×88 | (44, 81), linha dos pés/base |
| Invocações | 64×64 | Sapo (32, 56), corvo (32, 34), lobo (32, 57) |
| VFX | 80×40 | (40, 20), centro da arte |
| Ícones de jutsu | 64×64 | (32, 32) |
| Pickups | 32×32 (onigiri e orbe), 36×36 (baú) | Centro |
| Tiles da Vila Shinobi | 32×32 | Canto superior esquerdo para tilemap |
| Props da vila | Variável, na escala dos tiles | Centro; alinhe a base conforme o objeto |
| HUD | Variável (ver seção 5) | Centro |
| Projétil `art_kunai` | 32×16 | Centro; aponta para a direita (0 rad) |

- Cada família usa uma escala fixa entre poses; o recorte não estica o desenho para preencher o frame. Os pivôs acompanham o corpo, não a largura das armas, asas ou efeitos.
- Para manter a nitidez, use `pixelArt: true` no `GameConfig`, coordenadas inteiras e exibição em 1× ou múltiplos inteiros do PNG.
- **Chão do mapa em tom médio** (ex.: `#3a423a`): o contorno e as cores precisam de contraste. Em arena escura, marque sombras e efeitos sem alterar a textura base.

## 3. Paleta mestre

Rampas de 2–4 tons (escuro → claro) para expansões desenhadas à mão. Os recortes Gemini não foram recoloridos para encaixar nesta paleta.

| Rampa | Cores |
| :--- | :--- |
| Ink (contorno) | `#141021` |
| Cabelo | `#2b2645` `#4a4270` |
| Índigo (roupa shinobi) | `#1b2440` `#2f4275` `#4a68ad` `#7fa0e0` |
| Pele | `#c98a6a` `#f2c7a5` |
| Carmim (cachecol, detalhes) | `#8f1d2c` `#c8323f` `#f0605d` |
| Aço | `#4a5466` `#8a96aa` `#d5dde8` `#ffffff` |
| Madeira / couro | `#4b2e22` `#7a4a2f` `#b07a4a` |
| Ouro (aros, raridade) | `#b8862b` `#f2c14e` `#fff0a8` |
| Oliva (Bandido) | `#3d4724` `#5f6e34` `#8a9a4a` |
| Palha / pergaminho | `#8c6a3c` `#c9a96e` `#e9d6a6` |
| Violeta (Kunoichi, Genjutsu) | `#2e1840` `#553078` `#8a55b8` `#c59be6` |
| Aço-teal (Ronin) | `#1d3338` `#2f5359` `#4f858a` `#8fc2c0` |
| Brilho de olhos inimigos | `#ff5fd2` `#ff4d4d` |
| **Fogo** | `#9e2a1a` `#e8572a` `#ff9b3d` `#ffe08a` |
| **Água** | `#163f8c` `#1f6fd1` `#4ea8f0` `#bfe6ff` |
| **Terra** | `#4a3320` `#6b4a2b` `#a67c45` `#d9b77a` |
| **Raio** | `#a8700e` `#f2c230` `#fff27a` (+ faísca violeta `#c59be6`) |
| **Vento** | `#17604f` `#2fae8c` `#6fe0bf` `#d8fff2` |

Regras: VFX e ícones de cada elemento usam **só a rampa do elemento** + Ink + branco; fusões (Vapor, Lava, Gelo…) combinam as rampas dos dois elementos de origem.

## 4. Convenções Phaser 3

- `public/assets/pack.json` registra cada PNG com uma chave `art_*` e URL relativa `assets/...`. Spritesheets têm grade sem espaçamento, índices a partir de zero, em ordem de leitura; `endFrame` exclui as células vazias no final da sheet de tiles.
- `public/assets/anims.json` é carregado pelo tipo `animation` do pack (`art_anims`). O Phaser registra as animações após carregar as texturas; não chame `anims.fromJSON` outra vez.
- Este pack é independente: o jogo continua usando as texturas procedurais de `src/game/textures.ts` até uma integração posterior. O exemplo abaixo é para essa futura integração.

```ts
// preload()
this.load.pack('art', 'assets/pack.json', 'art');
// create()
const player = this.add.sprite(x, y, 'art_shinobi').setOrigin(24 / 48, 44 / 48);
player.play('art_shinobi_run_right');
player.setFlipX(velocityX < 0);
const icon = this.add.image(x, y, 'art_jutsu_icons', 0); // Fogo
```

## 5. Inventário Gemini

As fontes são os dez JPEGs `Gemini_Generated_Image_29sfih29sfih29sf`, numerados por seu sufixo (o JPEG sem sufixo é o nº 0). Os PNGs são RGBA; o recorte remove o magenta dos sprites, o preto embutido no brilho dos VFX e a grade cinza da vila. As poses, a variação de tamanho dos efeitos e as cores de ataque vêm dos JPEGs, não de quadros novos.

| Fonte | Texturas | Ordem e animações |
| :---: | :--- | :--- |
| 0 | `characters/`: `art_shinobi` | 30 frames: down 0–9, right 10–19, up 20–29. Em cada linha, 4 idle a 6 fps e 6 run a 12 fps, todos em loop. Chaves `art_shinobi_{idle,run}_{down,right,up}`; espelhe right para a esquerda. |
| 1 | `characters/`: `art_enemy_ronin`, `art_enemy_kunoichi`, `art_enemy_samurai` | Quatro poses por inimigo; sufixo `_move`, 8 fps em loop. |
| 2 | `characters/`: `art_enemy_archer`, `art_enemy_stone_fist_monk`, `art_enemy_ghost` | Quatro poses por inimigo; `_move` a 8 fps e, para o fantasma, `_drift` a 6 fps, em loop. |
| 3 | `characters/`: `art_boss_oni_samurai` | 0–3 `_ready` e 4–7 `_attack`. |
| 4 | `characters/`: `art_boss_genjutsu_master` | 0–3 `_float` e 4–7 `_cast`. `_ready`/`_float` em loop a 7 fps; `_attack`/`_cast` tocam uma vez a 10 fps. |
| 5 | `village/`: `art_village_tiles` e 53 imagens `art_prop_*` | 97 tiles (chão, terra, calçamento, água, margens e ponte); construções, telhados, cercas, lanternas, pedras, árvores, torii, caixas, barris, alvos e demais objetos em PNGs individuais. |
| 6 | `vfx/`: `art_vfx_*` | `fireball`, `explosion`, `water_wave`, `earth_spikes`, `lightning`, `wind`, `slash`, `genjutsu_spiral`, `smoke_puff`, `summon_circle`. Quatro frames por textura, sufixo `_play`, 12 fps sem loop. Use blend normal para terra, água e fumaça; aditivo é opcional para efeitos luminosos. |
| 7 | `ui/`: `art_jutsu_icons`; `pickups/`: `art_pickup_onigiri`, `art_pickup_chakra_orb`, `art_pickup_chest` | A sheet mantém os aros; os três pickups reaproveitam apenas o desenho interno, sem a moldura do medalhão. |
| 8 | `ui/`: 23 imagens `art_hud_*` | Pergaminho, barras, fita, botões, molduras, moedas, etiquetas e cantoneiras; ver dimensões abaixo. |
| 9 | `characters/`: `art_summon_toad`, `art_summon_crow`, `art_summon_wolf` | Quatro frames por invocação; `_hop`, `_fly`, `_run`, respectivamente, em loop a 8 fps. |

**Ícones (0–15):** fogo, água, terra, raio, vento, taijutsu, pergaminho de ninjutsu, genjutsu, kunai, shuriken, sapo, corvo, lobo, onigiri, orbe de chakra, baú.

**Tiles:** a sheet tem 12 colunas. Para converter coordenadas do JPEG em índices, percorra as colunas listadas em cada linha (numeração da fonte a partir de 1):

| Linha da fonte | Colunas incluídas | Frames |
| :---: | :--- | :--- |
| 1 | 1–7, 9–12, 14–18 | 0–15 |
| 2 | 1–12, 14–18 | 16–32 |
| 3 | 1–7, 9–12, 14–18 | 33–48 |
| 4 | 1–7, 9–12, 14–15, 17–18 | 49–63 |
| 5 | 1–12, 14–18 | 64–80 |
| 6 | 1–12, 14–15, 17–18 | 81–96 |

**HUD:** `scroll_panel` 168×244; `hp_bar` e `chakra_bar` 300×60; `boss_bar` 300×84; `ribbon_banner` 270×76; botões e molduras `wide_*` 88×48 e `square_*` 48×48; `coin_slot_*` 44×44; `scroll_tag_*` 68×30; cantoneiras `bar_bracket_*`, `tag_bracket_*` e `small_bracket_*` 16×34, 16×30 e 16×26, respectivamente. As três barras são compostas, com o preenchimento desenhado no JPEG; não são camadas de preenchimento redimensionáveis.

**Substituições:** use `art_enemy_ronin` no lugar de `art_enemy_bandit`, `art_jutsu_icons` (0–4) no lugar de `art_elements` e `art_hud_scroll_panel` no lugar de `art_card_frame`. O projétil `art_kunai` original foi mantido: o novo kunai é um ícone com aro, não um projétil orientado.

## 6. Checklist de entrega de novo asset

1. Mantém silhueta legível, contraste e luz superior esquerda.
2. Respeita o tamanho da tabela e mantém transparência limpa sobre fundos claros e escuros.
3. Pés/base alinhados com os demais sprites do mesmo tamanho.
4. Chave `art_*` registrada em `pack.json` e animações em `anims.json`.
5. Nenhum nome ou símbolo de franquia existente.
6. Prévia ampliada enviada para revisão visual antes do merge.
