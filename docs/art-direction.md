# Direção de Arte 2D — Shinobi Survivors (v0.4)

Guia curto para manter todo asset 2D consistente em **escala, paleta, estilo e formato Phaser 3**. Vale para sprites, inimigos, projéteis, ícones, VFX, tilesets e HUD.

## 1. Estilo

- **Pixel art top-down 3/4** (vemos a frente e o topo da cabeça), proporção *chibi*: cabeça ≈ 40% da altura do personagem.
- **Contorno externo de 1px** na cor *Ink* (`#141021`) em toda silhueta; detalhes internos sem contorno, só por contraste de cor.
- **Luz vinda do canto superior esquerdo**: tom claro no topo/esquerda, tom escuro na base/direita.
- **Sem anti-aliasing, sem gradiente, sem sub-pixel**: cada cor vem da paleta mestre (seção 3).
- **Sombra no chão**: elipse única `rgba(20,16,33,0.35)` sob os pés, dentro do frame.
- **Leitura em 1 segundo**: cada personagem tem uma cor-assinatura que se destaca do chão (jogador = índigo + cachecol carmim; Bandido = oliva/palha; Kunoichi = violeta; Ronin = aço-teal + chifres dourados).

### Temática 100% original
- Proibido usar nomes, símbolos, selos, bandanas com emblemas, olhos especiais, roupas ou personagens de franquias existentes (ex.: nada de folha/redemoinho em bandana, nada de nomes de vilas, clãs ou personagens conhecidos).
- A placa da bandana do jogador é **lisa (aço)**; emblemas futuros devem ser desenhos próprios do projeto e registrados neste guia.
- Elementos de folclore genérico (kunai, pergaminho, kabuto, chapéu de palha, oni, máscara *menpo*) podem ser usados, sempre com desenho próprio.

## 2. Escala top-down

| Item | Grid de arte | Exportado (px no jogo) | Ocupação típica |
| :--- | :---: | :---: | :--- |
| Unidade de arte | 1 px | **2 px** | todo PNG é exportado em 2x com *nearest neighbor* |
| Tile de mapa | 16×16 | 32×32 | chão, paredes, decoração |
| Jogador / inimigo comum | 24×24 | **48×48** | corpo ≈ 14×20 arte (28×40 jogo), raio de colisão 14–16 |
| Inimigo pesado / mini-chefe | 32×32 | **64×64** | raio de colisão ~20 |
| Chefe | 48×48 | 96×96 | raio de colisão ~30 |
| Projétil (kunai) | 16×8 | 32×16 | aponta para a **direita** (0 rad) |
| Ícone (elemento/jutsu) | 24×24 | 48×48 | medalhão com aro dourado |
| Card / pergaminho | 64×88 | 128×176 | soquete central para ícone 48×48 |

- **Pés no mesmo ponto**: personagens 24×24 têm os pés em y = 21 (arte); use `setOrigin(0.5, 0.9)` para alinhar com a física.
- Nunca escale assets por fator fracionado no jogo; use 1x (já exportado em 2x) ou múltiplos inteiros. Quando o jogo ligar o modo pixel, usar `pixelArt: true` (ou `roundPixels: true`) no `GameConfig`.
- **Chão do mapa em tom médio** (ex.: `#3a423a`): o contorno Ink e as cores-assinatura precisam de contraste. O chão atual (`#131922`) é escuro demais para sprites com contorno; tilesets futuros devem ficar na faixa média de valor.

## 3. Paleta mestre

Rampas de 2–4 tons (escuro → claro). Fonte da verdade usada por todos os assets do pacote.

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

- **Pastas**: `public/assets/sprites/` (personagens), `projectiles/`, `icons/`, `ui/`, futuras `tiles/` e `vfx/`. Com `base: './'` no Vite, a URL é `assets/...`.
- **Nomes de arquivo**: `snake_case.png`; **chaves de textura** com prefixo `art_` (`art_shinobi`, `art_enemy_bandit`) para não colidir com as texturas geradas em `src/game/textures.ts`.
- **Sprite sheets**: grade uniforme, sem *padding* nem *spacing*, frames lidos da esquerda para a direita e de cima para baixo; uma linha por direção.
- **Direções**: `down`, `side` (desenhado olhando para a **direita**; esquerda = `setFlipX(true)`), `up`. Inimigos comuns: só `down` + `flipX`.
- **Animações**: chave `<entidade>_<ação>_<direção>`; idle 4 frames a 5 fps, walk 6 frames a 10 fps (jogador), walk 4 frames a 5–10 fps (inimigos), sempre `repeat: -1`.
- **Ícones** em uma sheet por família (`art_elements`, frames na ordem de `ElementId`: 0 `fogo`, 1 `agua`, 2 `terra`, 3 `raio`, 4 `vento`).
- **Pack + animações**: `public/assets/pack.json` (formato *asset pack* do Phaser) e `public/assets/anims.json` (formato `anims.fromJSON`).

```ts
// preload()
this.load.pack('art', 'assets/pack.json');
// create()
this.anims.fromJSON(this.cache.json.get('art_anims'));
const player = this.add.sprite(x, y, 'art_shinobi').setOrigin(0.5, 0.9);
player.play('shinobi_walk_side');
player.setFlipX(velocityX < 0);
const icon = this.add.image(x, y, 'art_elements', 0); // Fogo
```

## 5. Pacote inicial (v0.1)

| Chave | Arquivo | Frames | Conteúdo |
| :--- | :--- | :---: | :--- |
| `art_shinobi` | `sprites/shinobi.png` (480×144) | 48×48 | 3 linhas (down/side/up) × [idle 0–3, walk 0–5] |
| `art_enemy_bandit` | `sprites/enemy_bandit.png` | 48×48 | **Bandido da Estrada** — walk 4 frames |
| `art_enemy_kunoichi` | `sprites/enemy_kunoichi.png` | 48×48 | **Kunoichi Renegada** — walk 4 frames |
| `art_enemy_samurai` | `sprites/enemy_samurai.png` | 64×64 | **Ronin de Ferro** (pesado) — walk 4 frames |
| `art_kunai` | `projectiles/kunai.png` | 32×16 | Kunai Veloz, aponta para a direita |
| `art_elements` | `icons/elements.png` (240×48) | 48×48 | Fogo, Água, Terra, Raio, Vento |
| `art_card_frame` | `ui/card_frame.png` | 128×176 | Pergaminho de card: faixa de título (y 22–44), soquete de ícone centrado em (64, 75), área de texto (y 110–150) |

Índices de animação em `art_shinobi`: down idle 0–3 / walk 4–9; side idle 10–13 / walk 14–19; up idle 20–23 / walk 24–29.

## 6. Checklist de entrega de novo asset

1. Usa só cores da paleta mestre; contorno Ink de 1px; luz superior esquerda.
2. Respeita o grid da tabela de escala e foi exportado em 2x *nearest neighbor*.
3. Pés/base alinhados com os demais sprites do mesmo tamanho.
4. Chave `art_*` registrada em `pack.json` e animações em `anims.json`.
5. Nenhum nome ou símbolo de franquia existente.
6. Prévia ampliada enviada para revisão visual antes do merge.

## 7. Vila Shinobi (v0.2)

| Chave | Caminho em `public/assets/` | PNG | Frame (arte → jogo) | Grade |
| :--- | :--- | :---: | :---: | :---: |
| `art_tiles_village` | `tiles/tiles_village.png` | 256×192 | 16×16 → 32×32 | 8 × 6 |
| `art_hud` | `ui/hud.png` | 384×200 | 96×20 → 192×40 | 2 × 5 |
| `art_pickups` | `icons/pickups.png` | 128×128 | 16×16 → 32×32 | 4 × 4 |

Índices iniciam em zero, da esquerda para a direita e de cima para baixo. O pacote é independente; carregar os assets não altera o mapa nem a interface atuais.

### Tiles e cenário

| Frames | Ordem / montagem |
| :--- | :--- |
| 0–3 | Grama base, folhas, trevo e flores |
| 4–7 | Terra batida, cascalho, brotos e desgaste |
| 8–15 | Laje centro, variante, norte, sul, oeste, leste, canto NO e canto SE |
| 16–19 | Água: quatro fases do fluxo |
| 20–23 | Margens oeste/leste, tablado horizontal, cabeceira oeste (espelhar para leste) |
| 24–29 | Telhado oeste/centro/leste sobre parede oeste/porta/leste, em duas linhas de três |
| 30–31 | Cerca e cerca com poste alto |
| 32–35 | Árvore 2 × 2: NO/NE na primeira linha, SO/SE na segunda |
| 36–39 | Rochedo, pedras, lanterna de pé e lanterna suspensa |
| 40–45 | Portal 3 × 2: topo E/C/D, depois base E/C/D. O pingente é um losango vazado original, sem brasão de franquia |
| 46–47 | Arbusto e tufos |

Os frames de chão e água 0–21 são opacos; os demais são sobreposições transparentes. Coloque a ponte sobre a água e monte os objetos compostos sem espaços entre os frames. `art_village_water_flow` anima 16–19 em 5 fps; em uma camada de tiles, alternar os índices da água em vez de chamar `play` no tile.

### HUD

| Frames | Uso |
| :--- | :--- |
| 0 / 1 | Moldura / preenchimento de PV |
| 2 / 3 | Moldura / preenchimento de Chakra/XP |
| 4 / 5 | Moldura / preenchimento de PV do chefe |
| 6 | Faixa de onda/tempo |
| 7 / 8 | Botão compacto normal / pressionado |
| 9 | Moldura de painel compacto |

Sobreponha cada preenchimento à moldura na mesma posição, sem esticar. Na escala de jogo, a área de preenchimento `(x, y, largura, altura)` é `(32, 16, 132, 8)` para PV/XP e `(22, 16, 148, 8)` para chefe. Recorte essa área da esquerda para a direita conforme a porcentagem e mantenha a moldura intacta. A faixa, o botão e o painel não têm texto rasterizado.

### Itens coletáveis

| Frames | Item |
| :--- | :--- |
| 0–3 | Orbe de Chakra/XP I (verde, pequeno) |
| 4–7 | Orbe de Chakra/XP II (azul, médio) |
| 8–11 | Orbe de Chakra/XP III (ouro, grande) |
| 12–15 | Pergaminho de cura, bolinho de arroz, ímã e baú |

Os orbes usam `art_pickups_chakra_pulse_low`, `art_pickups_chakra_pulse_mid` e `art_pickups_chakra_pulse_high` (5 fps, repetição contínua). Os demais itens e o HUD são estáticos.

## 8. Jutsus e invocações (v0.3)

| Chave | Caminho em `public/assets/` | PNG | Frame (arte → jogo) | Grade |
| :--- | :--- | :---: | :---: | :---: |
| `art_vfx_jutsus` | `vfx/jutsus.png` | 256×832 | 32×32 → 64×64 | 4 × 13 |
| `art_icons_jutsus` | `icons/jutsus.png` | 528×48 | 24×24 → 48×48 | 11 × 1 |
| `art_summons` | `sprites/summons.png` | 192×288 | 24×24 → 48×48 | 4 × 6 |

Folhas transparentes, sem espaçamento; índices iniciam em zero. O pacote registra texturas e animações, sem alterar o jogo.

### Efeitos e projéteis

| Frames | Efeito | Chave de animação | FPS | Repetição |
| :--- | :--- | :--- | :---: | :--- |
| 0–3 | Bola de fogo | `art_vfx_fireball` | 12 | Contínua |
| 4–7 | Explosão de fogo | `art_vfx_fire_explosion` | 14 | Uma vez |
| 8–11 | Onda de água | `art_vfx_water_wave` | 12 | Uma vez |
| 12–15 | Espigões de terra | `art_vfx_earth_spikes` | 10 | Uma vez |
| 16–19 | Dardo de raio | `art_vfx_lightning_bolt` | 16 | Contínua |
| 20–23 | Arco de raio | `art_vfx_lightning_arc` | 16 | Uma vez |
| 24–27 | Lâmina de vento | `art_vfx_wind_blade` | 14 | Contínua |
| 28–31 | Vórtice de vento | `art_vfx_wind_vortex` | 12 | Contínua |
| 32–35 | Corte crescente de Taijutsu | `art_vfx_taijutsu_slash` | 16 | Uma vez |
| 36–39 | Impacto de Taijutsu | `art_vfx_taijutsu_hit` | 16 | Uma vez |
| 40–43 | Ondulação ilusória violeta e carmim | `art_vfx_genjutsu_ripple` | 10 | Contínua |
| 44–47 | Nuvem de invocação | `art_vfx_summon_smoke` | 10 | Uma vez |
| 48–51 | Selo de invocação | `art_vfx_summon_seal` | 8 | Uma vez |

Use a origem central nos efeitos. Bola de fogo, onda, dardo e lâmina saem para a direita (0 rad); rotacione conforme a direção do lançamento. Use `animationcomplete` para remover efeitos que tocam uma vez. O selo de chão usa um hexágono achatado e um losango vazado, desenho geométrico original sem brasão ou inscrições.

### Ícones de jutsu

| Frames | Ordem |
| :--- | :--- |
| 0–2 | Taijutsu, Ninjutsu, Genjutsu |
| 3–7 | Bola de fogo, Onda de água, Espigões de terra, Arco de raio, Vórtice de vento |
| 8–10 | Sapo da Névoa, Corvo da Sombra, Lobo de Ferro |

Os medalhões de técnicas e invocações têm aro dourado. Os cinco medalhões elementais usam a rampa do próprio elemento também no aro, como `art_elements`.

### Invocações

| Invocação | Espera (5 fps) | Ação (8 fps) |
| :--- | :--- | :--- |
| Sapo da Névoa | 0–3 — `art_summon_mist_toad_idle` | 4–7 — `art_summon_mist_toad_action` (salto) |
| Corvo da Sombra | 8–11 — `art_summon_shadow_crow_idle` | 12–15 — `art_summon_shadow_crow_action` (batida de asas) |
| Lobo de Ferro | 16–19 — `art_summon_iron_wolf_idle` | 20–23 — `art_summon_iron_wolf_action` (bote) |

Espera e ação são loops de quatro frames (`repeat: -1`). Use `setOrigin(0.5, 0.9)` para alinhar com o chão; as sombras ficam fixas sob os saltos. Corvo e lobo foram desenhados em 3/4 voltados para a direita; use `setFlipX(true)` para a esquerda.

## 9. Combate shinobi, chefes e inimigos intermediários (v0.4)

| Chave | Caminho em `public/assets/` | PNG | Frame (arte → jogo) | Grade |
| :--- | :--- | :---: | :---: | :---: |
| `art_shinobi_combat` | `sprites/shinobi_combat.png` | 336×192 | 24×24 → 48×48 | 7 × 4 |
| `art_bosses` | `sprites/bosses.png` | 384×384 | 48×48 → 96×96 | 4 × 4 |
| `art_enemies_extra` | `sprites/enemies_extra.png` | 192×144 | 24×24 → 48×48 | 4 × 3 |

As folhas são transparentes e sem espaçamento. Os índices são globais em cada folha e começam em zero. Use `setOrigin(0.5, 0.9)`; a sombra dos chefes se alinha à base em y ≈ 42 no grid de arte. Os assets são independentes e não alteram a jogabilidade atual.

### Combate do shinobi

| Frames | Chave de animação | FPS |
| :--- | :--- | :---: |
| 0–3 | `art_shinobi_attack_down` | 12 |
| 4–6 | `art_shinobi_dash_down` | 15 |
| 7–10 | `art_shinobi_attack_side` | 12 |
| 11–13 | `art_shinobi_dash_side` | 15 |
| 14–17 | `art_shinobi_attack_up` | 12 |
| 18–20 | `art_shinobi_dash_up` | 15 |
| 21–22 | `art_shinobi_hurt` | 10 |
| 23–26 | `art_shinobi_defeat` | 7 |

Todas tocam uma vez (`repeat: 0`); o frame 27 fica vazio para fechar a grade. Ataque e esquiva seguem a orientação de `art_shinobi`: `side` aponta para a direita, espelhe para a esquerda. Dano e derrota usam a vista frontal (redefina `flipX` se o personagem estava espelhado). O cachecol carmim, a roupa índigo e a placa lisa de aço permanecem os mesmos.

### Chefes

| Chefe | Frames | Chave de animação | FPS | Repetição |
| :--- | :--- | :--- | :---: | :--- |
| Shogun da Cinza | 0–3 | `art_boss_ash_shogun_walk` / `art_boss_ash_shogun_idle` | 5 | Contínua |
| Shogun da Cinza | 4–7 | `art_boss_ash_shogun_attack` | 8 | Uma vez |
| Mestre das Sombras | 8–11 | `art_boss_shadow_master_walk` / `art_boss_shadow_master_idle` | 5 | Contínua |
| Mestre das Sombras | 12–15 | `art_boss_shadow_master_attack` | 8 | Uma vez |

Cada chefe compartilha um ciclo de quatro frames entre locomoção e espera. O **Shogun da Cinza** usa armadura lamelar de aço e carmim e um corte de brasa. O **Mestre das Sombras** tem manto violeta, chapéu anguloso e uma descarga ilusória.

### Inimigos de meio de jogo

| Inimigo | Frames | Chave de animação | FPS |
| :--- | :--- | :--- | :---: |
| Arqueiro da Névoa | 0–3 | `art_enemy_mist_archer_walk` | 8 |
| Monge de Pedra | 4–7 | `art_enemy_stone_monk_walk` | 6 |
| Espectro do Selo | 8–11 | `art_enemy_seal_wraith_walk` | 7 |

Os ciclos são contínuos (`repeat: -1`) em vista frontal 3/4. O Arqueiro usa capuz aço-teal, arco e aljava; o Monge usa placas de pedra e contas douradas; o Espectro flutua sob um capuz violeta e carrega uma tira de pergaminho com uma marca simples, sem inscrição ou brasão.
