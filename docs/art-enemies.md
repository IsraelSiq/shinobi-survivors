# Arte de inimigos — inventário e especificação futura

Referência de arte dos inimigos e chefes de Shinobi Survivors. Prepara a Fase 0 ([#19](https://github.com/IsraelSiq/shinobi-survivors/issues/19)) e a Fase 4 ([#23](https://github.com/IsraelSiq/shinobi-survivors/issues/23)). Siga primeiro as regras gerais de [`art-direction.md`](art-direction.md): estilo Anime 2D HD, densidade 2×, paleta, grade, âncoras e pipeline. Este documento só detalha os inimigos.

Pendências de arte priorizadas: [roadmap §5.2](roadmap.md#52-arte). Este documento não altera nenhum sprite nem nada em `src/`. O inventário reflete `main` após a integração das folhas `_full` e dos arquétipos de inimigos e chefes (PRs #28, #30 e #31).

## 1. Inventário atual

### 1.1 Arquivos e uso no jogo

| Inimigo | Textura (`pack.json`) | Arquivo | Grade / frame | Animação (`anims.json`) | Usado no jogo |
|---|---|---|---|---|---|
| Ronin (shinobi básico, id `bandit`) | `art_enemy_ronin_full` *(fallback: `art_enemy_ronin`)* | `characters/enemies/enemy_ronin_full.png` (960×288) · legado `characters/enemy_ronin.png` (384×96) | 10×3, 96×96 *(legado 4×1)* | `_idle_down`/`_right`/`_up`, `_walk_down`/`_right`/`_up` *(legado `_move`)* | **Sim**, via `ENEMY_FULL_ART_MAP.bandit` (com fallback legado) |
| Kunoichi (`kunoichi`) | `art_enemy_kunoichi` | `characters/enemy_kunoichi.png` (384×96) | 4×1, 96×96 | `art_enemy_kunoichi_move` 0–3, 8 fps, loop | **Sim**, via `ENEMY_ART_MAP.kunoichi` (sem folha `_full`) |
| Samurai (`samurai`) | `art_enemy_samurai` | `characters/enemy_samurai.png` (384×96) | 4×1, 96×96 | `art_enemy_samurai_move` 0–3, 8 fps, loop | **Sim**, via `ENEMY_ART_MAP.samurai` (sem folha `_full`) |
| Arqueiro Shinobi (`archer`) | `art_enemy_archer_full` *(fallback: `art_enemy_archer`)* | `characters/enemies/enemy_archer_full.png` (384×288) · legado `characters/enemy_archer.png` (384×96) | 4×3, 96×96 *(legado 4×1)* | `_idle_down`, `_walk_down`, `_attack_down` *(legado `_move`)* | **Sim**, via `ENEMY_FULL_ART_MAP.archer` (`src/game/enemies.ts`) |
| Monge de Pedra (`stone_fist_monk`) | `art_enemy_stone_fist_monk_full` *(fallback: `art_enemy_stone_fist_monk`)* | `characters/enemies/enemy_stone_fist_monk_full.png` (384×288) · legado `characters/enemy_stone_fist_monk.png` (384×96) | 4×3, 96×96 *(legado 4×1)* | `_idle_down`, `_walk_down`, `_attack_down` *(legado `_move`)* | **Sim**, via `ENEMY_FULL_ART_MAP.stone_fist_monk` (`src/game/enemies.ts`) |
| Fantasma / Espectro (`ghost`) | `art_enemy_ghost_full` *(fallback: `art_enemy_ghost`)* | `characters/enemies/enemy_ghost_full.png` (384×288) · legado `characters/enemy_ghost.png` (384×96) | 4×3, 96×96 *(legado 4×1)* | `_idle_down`, `_walk_down`, `_attack_down` *(legado `_drift`)* | **Sim**, via `ENEMY_FULL_ART_MAP.ghost` (`src/game/enemies.ts`) |
| Corvo Espião (`crow`) | `art_enemy_crow_full` *(fallback: `art_summon_crow`)* | `characters/enemies/enemy_crow_full.png` (384×288) · aliado `characters/summon_crow.png` (512×128) | 4×3, 96×96 *(aliado 4×1, 128×128)* | `_idle_down`, `_walk_down`, `_special` *(aliado `_fly`)* | **Sim**, via `ENEMY_FULL_ART_MAP.crow` (`src/game/enemies.ts`) |
| Lobo | — (só `art_summon_wolf`, aliado) | `characters/summon_wolf.png` (512×128) | 4×1, 128×128 | `art_summon_wolf_run` 0–3, 8 fps, loop | Não como inimigo (sem arquétipo inimigo) |
| Chefe Oni Samurai (`oni_boss`) | `art_boss_oni_samurai_full` *(fallback: `art_boss_oni_samurai`)* | `characters/enemies/boss_oni_samurai_full.png` (704×704) · legado `characters/boss_oni_samurai.png` (704×352) | 4×4, 176×176 *(legado 4×2)* | `_idle`, `_attack_sword`, `_special_slam`, `_hit`, `_death` *(legado `_ready`, `_attack`)* | **Sim**, via `BOSS_FULL_ART_MAP.oni_boss` (`_idle`, `_attack_sword`, `_special_slam`, `_death`; `_hit` não tocado) |
| Chefe Mestre do Genjutsu (`rogue_cloak`) | `art_boss_genjutsu_master_full` *(fallback: `art_boss_genjutsu_master`)* | `characters/enemies/boss_genjutsu_master_full.png` (704×704) · legado `characters/boss_genjutsu_master.png` (704×352) | 4×4, 176×176 *(legado 4×2)* | `_idle`, `_attack_barrage`, `_special_teleport`, `_hit`, `_death` *(legado `_float`, `_cast`)* | **Sim**, via `BOSS_FULL_ART_MAP.rogue_cloak` (`_idle`, `_attack_barrage`, `_special_teleport`, `_death`; `_hit` não tocado) |
| Chefe Besta de Caudas | `art_boss_tailed_beast_full` | `characters/enemies/boss_tailed_beast_full.png` (896×896) | 4×4, 224×224 | `_idle`, `_attack_claw`, `_special_blast`, `_hit`, `_death` | **Não**: carregado (Seção 5), sem arquétipo em `src/` |
| Chefe Besta de Dez Caudas | `art_boss_ten_tails_beast_full` | `characters/enemies/boss_ten_tails_beast_full.png` (1024×1024) | 4×4, 256×256 | `_idle`, `_attack_slam`, `_special_beam`, `_hit`, `_death` | **Não**: carregado (Seção 5), sem arquétipo em `src/` |

Comportamento atual do código (somente leitura):

- `EnemyArchetypeId` (`src/game/types.ts`) e `ENEMY_ART_MAP` (`src/game/art.ts`) incluem `bandit`, `kunoichi`, `samurai`, `archer`, `stone_fist_monk`, `ghost`, `crow`, `oni_boss` e `rogue_cloak`. Apenas o Lobo (e os dois chefes Besta de Caudas / Besta de Dez Caudas) seguem sem arquétipo em `src/`.
- `resolveEnemyArt` prioriza `ENEMY_FULL_ART_MAP` (`bandit`, `archer`, `stone_fist_monk`, `ghost`, `crow`) e mantém as folhas legadas como fallback. O Ronin (`bandit`) usa caminhada em 3 direções (`_walk_down`, `_walk_right`, `_walk_up`) com `setFlipX`; os demais inimigos usam frente em 3/4 com espelhamento horizontal.
- **Hit**: feedback por `setTintFill(0xffffff)` em `damageEnemy` (`GameScene.ts`) e números de dano coloridos por elemento. Inimigos comuns não têm frames de hit; nos chefes `_hit` está nas folhas `_full` e em `BOSS_FULL_ART_MAP`, mas não é disparado pelo `GameScene`.
- **Death**: inimigos comuns chamam `enemy.destroy()` no mesmo quadro sem animação própria; chefes (`oni_boss` e `rogue_cloak`) reproduzem `deathAnim` (`_death` da folha `_full`) em um sprite temporário após `enemy.destroy()`.
- **Ataque dos chefes**: os 8 golpes (`src/game/bosses.ts`) seguem o ciclo em 4 etapas (`prepare → telegraph → execute → recover`) e tocam `attackAnim` ou `specialAnim` da folha `_full` (ou `_attack` / `_cast` no fallback) em `execute_triggered`, retornando a `idleAnim` em `recovery_started`.
- **Corvo e Lobo**: o Corvo Espião já usa folha inimiga própria (`art_enemy_crow_full`, 96×96), mantendo `art_summon_crow` apenas como fallback; apenas o Lobo permanece somente como sprite aliado (`art_summon_wolf`, 128×128).

### 1.2 Matriz de animações: existe / falta

Legenda: ✅ existe e é usado · ⚠️ existe, mas não é usado ou só cobre parte · ❌ falta.

| Inimigo | Idle | Walk | Attack | Hit | Death | Special |
|---|---|---|---|---|---|---|
| Ronin (`bandit`) | ✅ 4f (`_idle_down`; `_right`/`_up` na folha) | ✅ 6f, 3 dir (`_walk_down`/`_right`/`_up`) | ❌ | ❌ (tint branco) | ❌ (`destroy`) | ❌ |
| Kunoichi | ❌ | ✅ 4f, frente (`_move`) | ❌ | ❌ | ❌ | ❌ |
| Samurai | ❌ | ✅ 4f, frente (`_move`) | ❌ | ❌ | ❌ | ❌ |
| Arqueiro (`archer`) | ✅ 4f, frente (`_idle_down`) | ✅ 4f, frente (`_walk_down`) | ✅ 4f, frente (`_attack_down`) | ❌ | ❌ | ❌ (flecha procedural) |
| Monge de Pedra (`stone_fist_monk`) | ✅ 4f, frente (`_idle_down`) | ✅ 4f, frente (`_walk_down`) | ✅ 4f, frente (`_attack_down`) | ❌ | ❌ | ❌ |
| Espectro (`ghost`) | ✅ 4f, frente (`_idle_down`) | ✅ 4f, frente (`_walk_down`) | ✅ 4f, frente (`_attack_down`) | ❌ | ❌ | ❌ (emboscada por alfa/fase) |
| Corvo Espião (`crow`) | ✅ 4f, frente (`_idle_down`) | ✅ 4f, frente (`_walk_down`) | ❌ | ❌ | ❌ | ✅ 4f (`_special`, marcação) |
| Lobo (inimigo) | ❌ | ❌ (só corrida aliada, lateral) | ❌ | ❌ | ❌ | ❌ |
| Oni Samurai (`oni_boss`) | ✅ 4f (`_idle`, também em movimento) | ❌ (reusa `_idle`) | ✅ 4f (`_attack_sword`) | ⚠️ 1f (`_hit`, não tocado) | ✅ 4f (`_death`) | ⚠️ 4f (`_special_slam`, compartilhado) |
| Mestre do Genjutsu (`rogue_cloak`) | ✅ 4f (`_idle`, também em movimento) | ❌ (reusa `_idle`) | ✅ 4f (`_attack_barrage`) | ⚠️ 1f (`_hit`, não tocado) | ✅ 4f (`_death`) | ⚠️ 4f (`_special_teleport`, compartilhado) |
| Besta de Caudas / Dez Caudas | ⚠️ `_idle` 4f (sem arquétipo) | ❌ | ⚠️ `_attack_*` 4f (sem arquétipo) | ⚠️ `_hit` 1f (sem arquétipo) | ⚠️ `_death` 4f (sem arquétipo) | ⚠️ `_special_*` 4f (sem arquétipo) |

Resumo: 9 folhas `_full` já foram entregues (Seção 5) e 7 delas estão ativas no jogo (`bandit`, `archer`, `stone_fist_monk`, `ghost`, `crow`, `oni_boss` e `rogue_cloak`). Ainda faltam folhas `_full` para Kunoichi e Samurai, frames de Hit e Death para inimigos comuns, direções lateral e costas para Arqueiro/Monge/Espectro/Corvo, folha/arquétipo inimigo do Lobo, arquétipos para as Bestas de Caudas e VFX dedicados de inimigos (como `art_proj_arrow` e `art_vfx_crow_mark`).

### 1.3 Medidas reais (caixa do alfa > 40)

| Folha | Frame | Largura do corpo | Altura do corpo | Topo → base |
|---|---:|---:|---:|---|
| Shinobi (referência) | 96 | 45–56 | 80–86 | y 2 → 88 |
| Ronin / Kunoichi / Samurai | 96 | 42–48 | 81–86 | y 2 → 88 |
| Arqueiro / Monge | 96 | 50–56 | 81–86 | y 2 → 88 |
| Espectro | 96 | 45–51 | 84–86 | y 2 → 87/88 (ponta da cauda) |
| Oni Samurai / Mestre do Genjutsu | 176 | 101–124 | 129–161 | y 2 → 162/163 |
| Corvo aliado | 128 | 94–106 | 55–91 | voo |
| Lobo aliado | 128 | 105–108 | 75–78 | y 36 → 114 |

Os inimigos novos devem seguir essas medidas, não ultrapassar o shinobi e deixar 2 px livres no topo.

## 2. Regras técnicas para a arte futura

### 2.1 Compatibilidade

- **Não altere** as folhas atuais (`art_enemy_*`, `art_boss_*`), as chaves, a ordem de frames nem `_move`, `_drift`, `_ready`, `_float`, `_attack` e `_cast`. `ENEMY_ART_MAP` e os testes dependem delas.
- Cada inimigo ganha uma **folha completa nova** com a chave `art_enemy_<id>_full` ou `art_boss_<id>_full`, em `assets/characters/enemies/`. O código migra para essa folha quando ela existir; a folha antiga continua sendo o fallback.
- `<id>` usa os nomes atuais em inglês: `ronin`, `kunoichi`, `samurai`, `archer`, `stone_fist_monk`, `ghost`, `crow`, `wolf`, `oni_samurai`, `genjutsu_master`.
- As grades não têm espaçamento e são numeradas da esquerda para a direita, de cima para baixo. Frames vazios ficam 100% transparentes. Use PNG RGBA, Lanczos e uma escala por sequência, como em `art-direction.md`.

### 2.2 Inimigos comuns: `art_enemy_<id>_full`

Frames de **96×96** em grade **10×8**, com 960×768 px. A âncora fica em **(48,88)**, nos pés; a origem normalizada continua `0.5, 44/48`. Para voadores (Espectro e Corvo), a âncora fica em **(48,60)**, no centro do tronco, e a sombra no chão é desenhada à parte pelo jogo.

Direções: **baixo**, **direita** e **cima**, como no shinobi. A esquerda espelha a direita. Morte e Special usam só a frente, que pode ser espelhada.

| Linha | Frames (colunas) | Animação | fps | Repetição |
|---|---|---|---:|---|
| 0 | 0–3 idle · 4–9 walk | `_idle_down` · `_walk_down` | 6 · 10 | loop |
| 1 | 10–13 idle · 14–19 walk | `_idle_right` · `_walk_right` | 6 · 10 | loop |
| 2 | 20–23 idle · 24–29 walk | `_idle_up` · `_walk_up` | 6 · 10 | loop |
| 3 | 30–35 attack · 36–37 hit · 38–39 vazio | `_attack_down` · `_hit_down` | 12 · 12 | uma vez |
| 4 | 40–45 attack · 46–47 hit · 48–49 vazio | `_attack_right` · `_hit_right` | 12 · 12 | uma vez |
| 5 | 50–55 attack · 56–57 hit · 58–59 vazio | `_attack_up` · `_hit_up` | 12 · 12 | uma vez |
| 6 | 60–67 death · 68–69 vazio | `_death` | 12 | uma vez; segura o último frame |
| 7 | 70–79 special (até 10) | `_special` | 12 | depende do inimigo |

Chaves completas: `art_enemy_<id>_<anim>[_<dir>]`, por exemplo `art_enemy_archer_attack_right`. Divisão interna do Attack, em 6 frames: **antecipação 0–1** (telegrafia legível, cerca de 160 ms), **impacto 2–3** e **recuperação 4–5**. O Hit tem 2 frames: recuo do tronco e retorno; o flash branco do código continua por cima. A Death tem 8 frames: impacto, queda e dissolução em fumaça/folhas, com alfa terminando em 0 no frame 67.

### 2.3 Chefes: `art_boss_<id>_full`

Frames de **176×176** em grade **8×7**, com 1408×1232 px, dentro do limite de 2048 px do WebGL. A âncora fica em **(88,162)**; a origem continua `0.5, 81/88`. Use uma direção (frente) com espelhamento: o chefe já ocupa 2× o herói e é lido pela pose.

| Linha | Frames | Animação | fps | Repetição |
|---|---|---|---:|---|
| 0 | 0–5 idle · 6–7 hit | `_idle` · `_hit` | 7 · 12 | loop · uma vez |
| 1 | 8–15 walk | `_walk` | 8 | loop |
| 2 | 16–23 death | `_death` | 10 | uma vez |
| 3–6 | 8 frames por golpe | `_special_<golpe>` (um por `BossAttackId`) | 10 | uma vez |

Em cada linha de golpe: **telegrafia 0–2**, sincronizada com `telegraphMs` (600–900 ms; o código segura o frame 2 até o disparo), **liberação 3–5** e **recuperação 6–7**. Não pinte área de dano, raio ou leque na folha. A área de dano continua procedural ou vem de um VFX separado; a folha mostra só o corpo e o brilho junto à arma ou às mãos.

### 2.4 VFX de inimigos (160×80, 4×1, `_play`, 12 fps, uma vez, âncora (80,40), +X)

| Chave | Uso | Cores |
|---|---|---|
| `art_vfx_enemy_death_smoke` | Morte de humanoides: fumaça neutra e folhas | `#A9B3C7`, `#667DAF`, folhas `#658348` |
| `art_vfx_spirit_fade` | Morte do Espectro: fiapos e chamas azuladas apagando | `#D2D9DF`, `#9AAAC5`, chama `#F56C28` |
| `art_vfx_feather_burst` | Morte do Corvo: penas índigo | `#1B2440`, `#354970`, brilho `#D9342D` |
| `art_vfx_hit_spark` | Impacto genérico, menor que `art_vfx_slash` | `#FFDC59`, `#FFE4A3` |
| `art_vfx_stone_shatter` | Impacto do Monge e morte do Monge | `#A9B3C7`, `#6D5C54`, poeira `#D8A65B` |
| `art_vfx_crow_mark` | Marca do Corvo sobre o jogador, 4 frames em loop (exceção: `_loop`, 8 fps) | `#D9342D`, `#8B2027`, contorno `#161523` |
| `art_proj_arrow` | Flecha do Arqueiro, 64×32 estático, ponta em +X, âncora (32,16) | haste `#915C17`, ponta `#A9B3C7`, pena `#D9342D` |

Os chefes reaproveitam `art_vfx_explosion`, `art_vfx_slash`, `art_vfx_genjutsu_spiral` e `art_vfx_smoke_puff` com tint antes de ganhar VFX próprios.

### 2.5 Leitura e proporções

- **Humanoides comuns**: 7 cabeças estilizadas, com corpo de 80 a 86 px de altura em 96 px; a cabeça ocupa cerca de 18 a 20 px. A largura em repouso fica entre 42 e 56 px; braços e armas podem ir até 90 px em Attack, sem passar da borda.
- **Tanques** (Samurai e Monge): mesma altura, ombros 15 a 20% mais largos. Nunca devem ficar mais altos que o shinobi.
- **Velozes** (Kunoichi e Lobo): silhueta mais estreita ou mais baixa, com pose inclinada para a frente.
- **Chefes**: corpo de 130 a 160 px em 176 px, ou seja, 1,8 a 2× a altura do shinobi em tela.
- A silhueta precisa ser reconhecível em 48 px de tela (0,5×): um traço único por inimigo (chapéu, capuz, cabelo, punhos, asas) e uma arma legível.
- A luz vem de cima e da esquerda; o contorno usa `#161523`. Nada de pixel art nem nearest-neighbor.
- Nas folhas, os inimigos usam no máximo **um** acento quente saturado. O laranja e o dourado vivos são reservados para o herói, pickups e interação (`art-direction.md`).

## 3. Fichas dos inimigos

Todos os designs são **originais**: não use roupas, símbolos de clã, máscaras, bandanas com emblema nem nomes de outras franquias. Motivos genéricos (chapéu de palha, kasa, capuz, onibi, kabuto) são permitidos com desenho próprio.

### 3.1 Ronin (shinobi básico, id `bandit`)

- **Função**: base da horda, perseguição e dano por contato. HP 34, velocidade 102, dano 12.
- **Silhueta**: chapéu cônico de palha largo, que é a assinatura no topo; corpo ereto, com uma lâmina baixa à direita.
- **Paleta**: índigo `#1B2440` e `#354970` no kimono, faixa laranja-tijolo `#B8641F`, palha `#E3B574` e `#855936`, metal `#A9B3C7`.
- **Roupa**: kimono índigo curto e gasto, hakama escura, faixas nas canelas e sandálias de palha.
- **Arma**: katana simples sem guarda ornamentada, segurada baixa.
- **Marca própria**: rosto escondido pela aba do chapéu e mangas rasgadas.
- **Direções**: baixo, direita e cima.
- **Frames**: idle 4/dir (balanço do chapéu), walk 6/dir, attack 6/dir (corte diagonal), hit 2/dir e death 8 (chapéu cai e rola). Special: nenhum.
- **VFX**: `art_vfx_hit_spark` no corte e `art_vfx_enemy_death_smoke`.
- **Proporção**: 44 a 48 px de largura e 82 a 86 px de altura, a mesma escala do shinobi.

### 3.2 Kunoichi

- **Função**: perseguidora rápida e frágil, que flanqueia. HP 26, velocidade 142, dano 14.
- **Silhueta**: rabo de cavalo alto e um cachecol vermelho longo que deixa rastro; postura inclinada.
- **Paleta**: preto-índigo `#252228` e `#312E37`, carmesim `#8B2027` e `#D9342D` no cachecol e na faixa, ouro velho `#915C17` nos protetores.
- **Roupa**: colete justo sem mangas, protetores de antebraço e caneleiras laqueadas, máscara de tecido simples sem símbolo.
- **Arma**: duas kunai de lâmina curta com anel próprio (design do jogo), seguradas invertidas.
- **Marca própria**: cachecol sempre em movimento, que pode ser exagerado em walk e attack.
- **Direções**: baixo, direita e cima.
- **Frames**: idle 4/dir, walk 6/dir (corrida baixa), attack 6/dir (estocada dupla em X), hit 2/dir e death 8 (some em fumaça; o cachecol cai por último). Special: nenhum.
- **VFX**: rastro curto no cachecol (pintado na folha), `art_vfx_hit_spark` e `art_vfx_enemy_death_smoke`.
- **Proporção**: 44 a 46 px de largura, a mais estreita dos humanoides.

### 3.3 Samurai

- **Função**: tanque médio com defesa 15%. HP 112, velocidade 74, dano 22.
- **Silhueta**: elmo kabuto com chifres em lua crescente dourada, ombreiras largas e naginata longa na diagonal.
- **Paleta**: laca vermelha `#5A140F`, `#8E1A15` e `#D9342D`, cordões dourados `#AC8951` e `#E6AA22`, metal `#A9B3C7`, base índigo `#1B2440`.
- **Armadura**: placas laqueadas amarradas com cordão, men-yoroi sem rosto definido e hakama índigo.
- **Arma**: naginata de lâmina curva.
- **Marca própria**: o crescente do elmo e a naginata que passa da silhueta.
- **Direções**: baixo, direita e cima.
- **Frames**: idle 4/dir (respiração pesada), walk 6/dir (passo firme), attack 6/dir (varredura horizontal com antecipação longa), hit 2/dir (quase não recua) e death 8 (cai de joelhos e a armadura se desfaz em fumaça). Special: nenhum.
- **VFX**: `art_vfx_slash` com tint vermelho na varredura e `art_vfx_enemy_death_smoke`.
- **Proporção**: 42 a 45 px de corpo, com até 24 px a mais para a arma; ombros mais largos em lado e costas.

### 3.4 Arqueiro

- **Função**: atirador que mantém distância e dispara flechas (#23).
- **Silhueta**: capuz índigo pontudo, aljava às costas e arco longo à esquerda.
- **Paleta**: capuz e capa `#323B66` e `#1C1F36`, colete laranja-tijolo `#C18951` e `#B8641F`, couro `#45281A` e `#6D4C43`.
- **Roupa**: capa curta com capuz, colete de couro acolchoado, calça índigo e botas de couro.
- **Arma**: arco curvo de madeira laqueada e flecha com pena carmesim (`art_proj_arrow`).
- **Marca própria**: capuz que esconde metade do rosto; a aljava aparece nas costas.
- **Direções**: baixo, direita e cima. Mira e disparo precisam ler bem de lado.
- **Frames**: idle 4/dir, walk 6/dir (recuo/strafe; serve também para andar de costas), attack 6/dir (puxar 0–2, soltar 3, recuperar 4–5), hit 2/dir e death 8 (o arco cai). Special: nenhum.
- **VFX**: `art_proj_arrow` e um pequeno flash de corda no frame 3, pintado na folha.
- **Proporção**: 50 a 56 px de largura com o arco; corpo na mesma altura do Ronin.

### 3.5 Monge de Pedra

- **Função**: tanque lento, com muito HP, defesa alta e dano pesado por contato (#23).
- **Silhueta**: cabeça raspada, barba escura, ombros enormes e **manoplas de pedra** maiores que a cabeça.
- **Paleta**: túnica açafrão `#BA6219`, `#81390C` e `#F1B268`, pedra `#6D5C54`, `#A9B3C7` e `#483531`, pele quente `#AF8358`, calça `#362E33`.
- **Roupa**: túnica de monge sobre um ombro, faixa larga, calça escura e faixas nas canelas.
- **Arma**: manoplas de pedra lavrada (punhos cobertos por blocos de rocha).
- **Marca própria**: punhos de pedra assimétricos com rachaduras.
- **Direções**: baixo, direita e cima.
- **Frames**: idle 4/dir (bate os punhos), walk 6/dir (pesado, com tremor), attack 6/dir (soco descendente duplo), hit 2/dir (só um tremor, sem recuo) e death 8 (as manoplas racham e se desfazem). Special: até 8 frames na linha 7 para um "Pisão de Pedra" opcional (onda de choque curta).
- **VFX**: `art_vfx_stone_shatter` e `art_vfx_earth_spikes` reduzido no pisão.
- **Proporção**: 51 a 53 px de largura em repouso, o mais largo dos comuns, sem passar de 86 px de altura.

### 3.6 Fantasma / Espectro

- **Função**: emboscada, com movimento ondulante e teleporte curto (#23).
- **Silhueta**: cabelo negro longo esvoaçante, kimono branco largo e corpo que termina em **cauda de névoa**, sem pés. Tem 3 ou 4 chamas onibi flutuando ao redor.
- **Paleta**: branco-gelo `#E7EDEC`, `#D2D9DF` e `#9AAAC5`, cabelo `#181920` e `#262730`, sombra `#525C77`, chamas `#F56C28` e `#FFDC59`.
- **Roupa**: kimono funerário branco com mangas longas, sem padrões.
- **Arma**: nenhuma. Ataca com as mãos estendidas e as chamas.
- **Marca própria**: rosto parcialmente coberto pelo cabelo e onibi orbitando.
- **Direções**: baixo, direita e cima (em voo).
- **Âncora**: (48,60) no tronco. A folha atual usa a base (48,88), então no `_full` o corpo deve subir cerca de 28 px para centralizar o tronco.
- **Frames**: idle 4/dir (= drift, 6 fps), walk 6/dir (deslize), attack 6/dir (avanço com as mãos), hit 2/dir (fica translúcido) e death 8 (desfaz em fiapos). Special: até 10 frames na linha 7 para a emboscada: **sumir 0–3** (alfa 1→0), **reaparecer 4–7** (alfa 0→1) e **bote 8–9**.
- **VFX**: `art_vfx_spirit_fade`; as chamas já vêm pintadas na folha.
- **Proporção**: 45 a 51 px de largura e 84 a 86 px de altura somando cabelo e cauda.

### 3.7 Corvo Espião (inimigo)

- **Função**: perseguição e observação. Aplica uma marca temporária visível no jogador que favorece a horda (#23).
- **Diferença do Corvo aliado**: **sem** pergaminho dourado na pata, com olhos carmesim mais brilhantes e uma pequena **tira de pano carmesim** no pescoço. Fica menor (96×96) e é visto de cima em 3/4, não em perfil.
- **Silhueta**: asas abertas em V, bico longo e cauda em leque.
- **Paleta**: penas `#1B2440`, `#28243A` e `#354970`, brilho `#667DAF`, olhos e tira `#D9342D`, bico e garras `#A9B3C7`.
- **Roupa/armadura**: nenhuma além da tira de pano.
- **Arma**: bico e garras.
- **Direções**: baixo, direita e cima, em voo.
- **Âncora**: (48,60) no tronco, com sombra separada.
- **Frames**: idle 4/dir (pairar), walk 6/dir (bater de asas), attack 6/dir (mergulho rápido), hit 2/dir (penas soltas) e death 8 (cai girando). Special: 6 frames na linha 7, "olhar" (asas abertas e olhos brilhando) antes de aplicar a marca.
- **VFX**: `art_vfx_crow_mark` (olho estilizado carmesim original, sem símbolo existente) e `art_vfx_feather_burst`.
- **Proporção**: envergadura de 70 a 80 px e corpo de cerca de 30 px. Fica menor que um humanoide, mas legível pelas asas.

### 3.8 Lobo (inimigo, a avaliar no #23)

- **Função sugerida**: velocista em matilha (2–3 por vez) que dá botes curtos. Só entra se a Fase 4 confirmar; caso contrário, fica como arte reservada.
- **Diferença do Lobo aliado**: pelagem **cinza-carvão azulada** com crina **branca-cinza**, **sem** lenço vermelho e sem listras laranja; leva marcas violeta-escuras discretas. Visto de cima em 3/4.
- **Silhueta**: quadrúpede baixo, crina eriçada e focinho para a frente.
- **Paleta**: pelo `#28243A`, `#354970` e `#667DAF`, crina `#A9B3C7` e `#D8DCE6`, olhos `#FFDC59`, marcas `#5A3A7A`.
- **Roupa/armadura**: nenhuma; pode ter uma coleira de corda simples.
- **Arma**: mordida.
- **Direções**: baixo, direita e cima. Quadrúpedes leem melhor de lado, então a linha direita é prioridade.
- **Âncora**: (48,88) nas patas.
- **Frames**: idle 4/dir, walk 6/dir (galope), attack 6/dir (bote), hit 2/dir e death 8. Special: uivo de 6 frames (chama a matilha), opcional.
- **VFX**: `art_vfx_hit_spark` e `art_vfx_enemy_death_smoke`.
- **Proporção**: 60 a 70 px de comprimento de lado e 40 a 50 px de altura; mais baixo que um humanoide.

### 3.9 Chefe: Oni Samurai (`oni_boss`)

- **Função**: chefe de força bruta. HP 2200, defesa 35%. Golpes: Investida Carmesim, Impacto Sísmico, Leque de Lâminas e Grito de Guerra.
- **Silhueta**: oni de pele vermelha com juba branca selvagem, armadura preta e dourada e um kanabō cravejado no ombro.
- **Paleta**: pele `#8F3D2B`, `#6B211A` e `#D9342D`, armadura `#120C0C` e `#211D1E`, debruns `#E6AA22` e `#9B6334`, juba `#E1C18E` e `#FFE4A3`.
- **Armadura**: peitoral laqueado preto com bordas douradas, ombreiras, faixa vermelha na cintura e calça larga.
- **Arma**: kanabō (clava de ferro) com cravos dourados.
- **Marca própria**: chifres curtos, presas e juba branca.
- **Direção**: frente com espelhamento.
- **Frames** (`art_boss_oni_samurai_full`): idle 6 e hit 2, walk 8 e death 8 (cai de joelhos e a armadura vira cinzas). Special de 8 por golpe:
  - `_special_oni_crimson_dash`: abaixar e avançar (`#EF4444`);
  - `_special_oni_seismic_slam`: kanabō acima da cabeça e martelada (`#F97316`). Os frames 4–7 de `_attack` atuais servem de referência de pose;
  - `_special_oni_blade_fan`: giro largo (`#FBBF24`);
  - `_special_oni_war_call`: rugido com os braços abertos (`#DC2626`).
- **VFX**: `art_vfx_explosion` (slam), `art_vfx_slash` com tint (leque) e `art_vfx_smoke_puff` (morte). No `_full`, não pinte a explosão no chão como no frame 6 atual de `_attack`.
- **Proporção**: 101 a 124 px de largura e 129 a 161 px de altura em 176 px.

### 3.10 Chefe: Mestre do Genjutsu (`rogue_cloak`)

- **Função**: chefe de ilusão e controle de área. HP 1650, defesa 28%, velocidade 112. Golpes: Barragem Ilusória, Zonas de Pesadelo, Teleporte Sombrio e Espelho Carmesim.
- **Silhueta**: figura alta e flutuante, com cabelo prateado longo, robe violeta amplo bordado com espirais douradas e pergaminhos ofuda orbitando.
- **Paleta**: robe `#391D48`, `#50335C` e `#552071`, energia `#894397`, `#A855F7` e `#C084FC`, bordados `#E6AA22`, cabelo e pele `#D0B2AD`, acentos carmesim `#E11D48` só nos golpes.
- **Roupa**: robe de mangas longas em camadas, faixa larga e bordados em espiral (motivo genérico; sem símbolo de clã).
- **Arma**: mãos e ofuda em branco, sem escrita real reconhecível.
- **Marca própria**: pergaminhos orbitando e espiral violeta nas mãos.
- **Direção**: frente com espelhamento; flutua com a base virtual em (88,162).
- **Frames** (`art_boss_genjutsu_master_full`): idle 6 (float) e hit 2, walk 8 (deslize) e death 8 (desfaz em ofuda e névoa violeta). Special de 8 por golpe:
  - `_special_genjutsu_orb_barrage`: mãos à frente e orbes (`#A855F7`);
  - `_special_genjutsu_nightmare_zones`: braços abertos e ofuda caindo (`#C084FC`);
  - `_special_genjutsu_shadow_blink`: some e reaparece, com alfa (`#E11D48`);
  - `_special_genjutsu_mirror_beam`: mãos unidas e feixe (`#F43F5E`). Os frames 4–7 de `_cast` atuais servem de referência.
- **VFX**: `art_vfx_genjutsu_spiral` e `art_vfx_smoke_puff` com tint violeta. Não pinte espirais de área de dano na folha.
- **Proporção**: 104 a 117 px de largura e 149 a 159 px de altura em 176 px.

## 4. Ordem sugerida de produção

1. Arqueiro, Monge de Pedra e Espectro completos: os sprites atuais já existem e o #23 os usa.
2. VFX novos: `art_proj_arrow`, `art_vfx_hit_spark`, `art_vfx_enemy_death_smoke`, `art_vfx_spirit_fade` e `art_vfx_stone_shatter`.
3. Ronin, Kunoichi e Samurai completos, para Hit e Death em toda a horda.
4. Corvo Espião, `art_vfx_crow_mark` e `art_vfx_feather_burst`.
5. Chefes `_full`, um golpe por vez.
6. Lobo, se a Fase 4 aprovar.

Cada entrega atualiza `pack.json` e `anims.json` só com chaves novas, deixa `src/` para a sessão de código e passa pela validação do pipeline de `art-direction.md` (fundo claro e escuro, prévia ampliada, `npm test` e `npm run build`).

## 5. Folhas `_full` entregues (inimigos e chefes)

As 9 folhas abaixo estão em `public/assets/characters/enemies/`, registradas em `pack.json` e `anims.json` sem alterar nenhuma chave ou folha anterior (`art_enemy_*`, `art_boss_*`).

| Personagem | Chave (`pack.json`) | Arquivo | Dimensões / Grade / Frame | Âncora HD | Animações (`anims.json`) |
|---|---|---|---|---|---|
| Shinobi Básico | `art_enemy_ronin_full` | `characters/enemies/enemy_ronin_full.png` | 960×288 · 10×3 · 96×96 | `(48, 88)` | `_idle_down` (0–3, 6 fps), `_walk_down` (4–9, 10 fps), `_idle_right` (10–13, 6 fps), `_walk_right` (14–19, 10 fps), `_idle_up` (20–23, 6 fps), `_walk_up` (24–29, 10 fps) |
| Arqueiro Shinobi | `art_enemy_archer_full` | `characters/enemies/enemy_archer_full.png` | 384×288 · 4×3 · 96×96 | `(48, 88)` | `_idle_down` (0–3, 6 fps), `_walk_down` (4–7, 8 fps), `_attack_down` (8–11, 10 fps, uma vez) |
| Monge de Pedra | `art_enemy_stone_fist_monk_full` | `characters/enemies/enemy_stone_fist_monk_full.png` | 384×288 · 4×3 · 96×96 | `(48, 88)` | `_idle_down` (0–3, 6 fps), `_walk_down` (4–7, 8 fps), `_attack_down` (8–11, 10 fps, uma vez) |
| Espectro | `art_enemy_ghost_full` | `characters/enemies/enemy_ghost_full.png` | 384×288 · 4×3 · 96×96 | `(48, 48)` | `_idle_down` (0–3, 6 fps), `_walk_down` (4–7, 8 fps), `_attack_down` (8–11, 10 fps, uma vez) |
| Corvo Espião | `art_enemy_crow_full` | `characters/enemies/enemy_crow_full.png` | 384×288 · 4×3 · 96×96 | `(48, 48)` | `_idle_down` (0–3, 6 fps), `_walk_down` (4–7, 10 fps), `_special` (8–11, 10 fps, uma vez) |
| Chefe Oni Samurai | `art_boss_oni_samurai_full` | `characters/enemies/boss_oni_samurai_full.png` | 704×704 · 4×4 · 176×176 | `(88, 162)` | `_idle` (0–3, 7 fps), `_attack_sword` (4–7, 10 fps, uma vez), `_special_slam` (8–11, 10 fps, uma vez), `_hit` (12, 12 fps, uma vez), `_death` (12–15, 8 fps, uma vez) |
| Chefe Mestre do Genjutsu | `art_boss_genjutsu_master_full` | `characters/enemies/boss_genjutsu_master_full.png` | 704×704 · 4×4 · 176×176 | `(88, 162)` · vórtices `(88, 96)` | `_idle` (0–3, 7 fps), `_attack_barrage` (4–7, 10 fps, uma vez), `_special_teleport` (8–11, 10 fps, uma vez), `_hit` (12, 12 fps, uma vez), `_death` (12–15, 8 fps, uma vez) |
| Chefe Besta de Caudas | `art_boss_tailed_beast_full` | `characters/enemies/boss_tailed_beast_full.png` | 896×896 · 4×4 · 224×224 | `(112, 206)` | `_idle` (0–3, 7 fps), `_attack_claw` (4–7, 10 fps, uma vez), `_special_blast` (8–11, 10 fps, uma vez), `_hit` (12, 12 fps, uma vez), `_death` (12–15, 8 fps, uma vez) |
| Chefe Besta de Dez Caudas | `art_boss_ten_tails_beast_full` | `characters/enemies/boss_ten_tails_beast_full.png` | 1024×1024 · 4×4 · 256×256 | `(128, 236)` | `_idle` (0–3, 7 fps), `_attack_slam` (4–7, 10 fps, uma vez), `_special_beam` (8–11, 10 fps, uma vez), `_hit` (12, 12 fps, uma vez), `_death` (12–15, 8 fps, uma vez) |

Notas de escala para integração em `src/` (densidade 2×, escala visual `0.5` no jogo):
- Inimigos comuns: frame `96×96` → `48×48` lógicos (`originY: 44/48` para terrestres; `0.5` para Espectro e Corvo Espião).
- Chefes padrão (Oni Samurai e Mestre do Genjutsu): frame `176×176` → `88×88` lógicos (`originY: 81/88`).
- Besta de Caudas: frame `224×224` → `112×112` lógicos (`originY: 206/224`).
- Besta de Dez Caudas: frame `256×256` → `128×128` lógicos (`originY: 236/256`).

