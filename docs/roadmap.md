# Roadmap — Shinobi Survivors (encerramento do ciclo)

**Base auditada:** [`main` em `04eb6ac`](https://github.com/IsraelSiq/shinobi-survivors/tree/04eb6ac7e80735fa72eced4b6ddb1e8443839e09), incluindo o [PR #39](https://github.com/IsraelSiq/shinobi-survivors/pull/39). Consolida o roadmap de encerramento gerado a partir dessa revisão com os complementos de arte, QA, código e produto. “Confirmado” significa presente no código/arte da revisão auditada, **não** homologado em navegador ou aparelho real.

> **Resumo:** o jogo é um **MVP web jogável de sobrevivência por recorde**, com loop de combate, progressão por run (patentes até Kage Nv. 80), Fusões Duplas e Triplas, dois chefes, cinco eventos dinâmicos, Cards Especiais e apresentação 2D HD. Recomendação para fechar o ciclo: **congelar conteúdo, fechar uma demo web desktop** e declarar explicitamente o que não é suportado (toque completo, áudio, Vila Shinobi, contas, lojas).

## 1. Hoje / fora do corte

| ✅ Pronto na `main` | ⏳ Fora do corte atual (ainda falta) |
|---|---|
| Loop web: título → arena → sobrevivência → game over → recorde/reinício | Áudio (trilha e efeitos sonoros) — nenhum asset ou código de áudio |
| Teclado completo (WASD/setas, `Espaço`/`Shift`, `R`, `1`–`3`) | Esquiva e Ultimate por toque (só joystick e cards aceitam toque) |
| 6 patentes, descoberta elemental automática, 10 Fusões Duplas e 10 Triplas | Pausa por `Esc` (não há tecla de pausa) e `favicon.ico` (404) |
| Conjuração, status, passivas temporárias, Ultimate neutra/elemental/fundida/Suprema | Vila Shinobi / meta-progressão (Fase 7, bloqueada por design) |
| 7 arquétipos de inimigos, orçamento de spawn, 10 tiers de dificuldade | Mais arenas/biomas (existe 1 arena) |
| 2 chefes com 4 ataques cada; 5 eventos; 8 Cards Especiais | Bestas de Caudas e Lobo inimigo (só assets, sem gameplay) |
| Recordes locais (`localStorage`), `?seed=` e `?debug=1` | Deploy público permanente, PWA, Capacitor (Android/iOS), Supabase (login/ranking/cloud save) |
| CI (typecheck, testes, build) em PRs e pushes à `main` | Homologação de FPS/aparelho real e run natural completa até Kage |

## 2. Evidência atual

- `npm test` → **12 suítes, 59 testes passaram**; `npm run typecheck` → exit 0; `npm run build` → exit 0, JS principal **1.667,01 kB minificado / 391,19 kB gzip** (chunk único, com aviso de chunk acima de 500 kB).
- Verificação estática do pack: 70 animações em `public/assets/anims.json`.
- `src/game/scenes/GameScene.ts`: **5.718 linhas**.
- CI ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) roda em Node 20.
- **Limites:** não houve playtest visual, teste multitoque, medição de FPS, matriz real de navegadores/aparelhos nem smoke de deploy nesta auditoria. O QA anterior rodou em Chromium/SwiftShader (12–20 FPS), o que não mede o desempenho em GPU dedicada nem em celular. GitHub Pages está desativado, sem homepage, Releases ou deployments registrados.

## 3. O que já fizemos (histórico do ciclo)

| Etapa | Entrega | PRs |
|---|---|---|
| MVP e base | MVP jogável (TypeScript + Phaser 3 + Vite), ADR 0001, spec/backlog, CI | [#1](https://github.com/IsraelSiq/shinobi-survivors/pull/1), [#2](https://github.com/IsraelSiq/shinobi-survivors/pull/2), [#3](https://github.com/IsraelSiq/shinobi-survivors/pull/3), [#4](https://github.com/IsraelSiq/shinobi-survivors/pull/4) |
| Épicos históricos (Fases 3–5 do backlog) | Eventos Dinâmicos, Cards Especiais, Modo Sábio, debug/seed; Fusões Duplas + Ultimate; Anbu, Kage e Fusões Triplas; dificuldade progressiva e chefes com 4 ataques | [#5](https://github.com/IsraelSiq/shinobi-survivors/pull/5), [#13](https://github.com/IsraelSiq/shinobi-survivors/pull/13), [#15](https://github.com/IsraelSiq/shinobi-survivors/pull/15), [#16](https://github.com/IsraelSiq/shinobi-survivors/pull/16) |
| Arte | Guia de direção de arte, pacotes v0.2–v0.4, pacote Gemini, pacote Anime 2D HD 2×, inventário de inimigos e 9 folhas `_full` | [#6](https://github.com/IsraelSiq/shinobi-survivors/pull/6)–[#9](https://github.com/IsraelSiq/shinobi-survivors/pull/9), [#12](https://github.com/IsraelSiq/shinobi-survivors/pull/12), [#14](https://github.com/IsraelSiq/shinobi-survivors/pull/14), [#17](https://github.com/IsraelSiq/shinobi-survivors/pull/17), [#18](https://github.com/IsraelSiq/shinobi-survivors/pull/18), [#26](https://github.com/IsraelSiq/shinobi-survivors/pull/26), [#28](https://github.com/IsraelSiq/shinobi-survivors/pull/28) |
| Plano de evolução, Fase 0 | Auditoria de arquitetura, sistemas, assets e divergências | [Issue #19](https://github.com/IsraelSiq/shinobi-survivors/issues/19) |
| Plano de evolução, Fases 1–6 | Conjuração; status/passivas + Kage Nv. 80 + descoberta elemental; chefes em 4 etapas; 4 novos arquétipos; orçamento de spawn; integração final (issues #20–#25 fechadas) | [#27](https://github.com/IsraelSiq/shinobi-survivors/pull/27), [#29](https://github.com/IsraelSiq/shinobi-survivors/pull/29)–[#33](https://github.com/IsraelSiq/shinobi-survivors/pull/33) |
| Follow-ups | Estreia do Arqueiro aos 45 s; sincronização de docs; câmera aproximada e `Espaço`/`R` no web; corrida fluida do herói; dash/ataque/idle azul; direção de arte atualizada | [#34](https://github.com/IsraelSiq/shinobi-survivors/pull/34)–[#39](https://github.com/IsraelSiq/shinobi-survivors/pull/39) |

As “Fases 0–6” do plano de evolução (issues #19–#25) **não** são a mesma numeração das fases históricas de [`backlog.md`](backlog.md).

## 4. ✅ Implementado e confirmado na `main`

| Área | Estado confirmado | Evidência |
|---|---|---|
| Loop web | Título → arena → sobrevivência com Kunai Veloz automática → XP/cards durante a run → fim por derrota → recorde/reinício. Movimento WASD/setas ou joystick de arraste; `Espaço`/`Shift` para esquiva; `R` para Ultimate, ou para recusar Pergaminho no modal; cards por clique/toque ou `1`–`3`. | `src/main.ts`; `GameScene`: `setupVirtualJoystick`, `updateMovement`, `tryUltimate`; PRs #1, #36 |
| Progressão e fusões | Aprendiz **1/1 slot**, Genin **8/2**, Chunin **15/4**, Jounin **25/5**, Anbu **45/6**, Kage **80/7**. Descoberta automática de três afinidades distintas nos níveis 8/25/80; 5 elementos, 10 pares e 10 trios. Dupla no Jounin com jutsus de origem Nv. ≥ 5; Tripla exige Dupla e jutsu do 3º elemento Nv. ≥ 5 e ocupa o 7º slot exclusivo (1 por run). Cards evoluem até Nv. 10. | `config.ts`: `RANK_DEFINITIONS`, `DUAL_FUSION_NAMES`, `TRIPLE_FUSION_NAMES`; `upgrades.ts`, `ultimate.ts`; PRs #13, #15, #29 |
| Combate e estado | `CastController` separa preparo, recarga e recuperação, com interrupções seletivas, arco de conjuração e Selos Rápidos com piso. Status com duração, stacks e resistência; passivas temporárias por habilidade, inclusive por elemento da fusão. Ultimate neutra ou por elemento principal, versão fundida com Dupla Nv. 10 (1,5×) ou Suprema prioritária com Tripla Nv. 10 (1,8×). | `casting.ts`, `status.ts`, `passives.ts`, `ultimate.ts`; PRs #13, #15, #27, #29, #33 |
| Inimigos e ondas | Ronin, Kunoichi e Samurai na base; Arqueiro, Monge de Pedra, Espectro e Corvo Espião com comportamentos distintos. 10 tiers de dificuldade; orçamento/custo e tetos por composição. Janelas de **elegibilidade**: base → 45 s Arqueiro → 90 s Monge → 135 s Espectro → 180 s Corvo → 225 s composições combinadas (não é spawn forçado no segundo exato). | `enemies.ts`, `spawner.ts`, `difficulty.ts`; PRs #31–#34 |
| Chefes | Oni Samurai e Mestre do Genjutsu, alternados a cada 60 s. Quatro ataques especiais cada: preparação → aviso visual → execução → recuperação vulnerável (+30–40% de dano). | `bosses.ts`; PR #30 |
| Eventos e especiais | Cinco eventos (Círculo de Abates, Pilares de Selo, Captura do Cão Ninja, Gato da Vovó Kunoichi, Renegado de Capa Escura). Sucesso derruba Pergaminho com até 3 opções; recusa cura até 30 HP. Oito especiais: Olho Carmesim, Olho da Névoa, Olho Astral, Pacto do Sapo, Pacto da Serpente, Portões Internos, Selo do Ceifador e Tronco Explosivo. Modo Sábio = evolução dos pactos no Nv. 10. | `events.ts`, `config.ts`, `GameScene.refuseSpecialCard`; PRs #5, #33 |
| Visual e HUD | Pacote 2D HD com dois manifestos; arena decorada, itens, HUD, ícones e VFX; sete folhas `_full` ligadas ao jogo (Ronin, quatro especialistas, dois chefes). Herói usa idle frontal azul, corrida de 8 quadros por direção, dash e ataque. Câmera de mundo responsiva (1,25–1,75×) e câmera separada de HUD. | `public/assets/{pack,anims}.json`, `art.ts`, `camera.ts`; PRs #18, #28, #30–#31, #35–#39 |
| Persistência, debug e build | Recordes de tempo, abates, nível e total de runs salvos **localmente** (`shinobi_survivors_save_v1`), sem gravar runs de debug. `?seed=123` e `?debug=1` (L/E/I/U/F/K/B/N). Vite gera site estático (`base: './'`); CI em PRs e pushes à `main`. | `storage.ts`, `vite.config.ts`, `.github/workflows/ci.yml`; PRs #4, #5, #30, #31 |

## 5. ⏳ O que ainda falta fazer ou decidir

**Prioridades:** **P0** bloqueia a demo no alvo escolhido; **P1** recomendado neste ciclo ou antes de ampliar o suporte; **P2** melhoria posterior; **P3** fora do corte / depende de design. Nada aqui está aprovado ou tem issue aberta só por estar listado.

### 5.1 Funcionalidades e produto

| Prioridade | Item | Critério de pronto |
|---|---|---|
| **P0 se mobile for anunciado** | Esquiva e Ultimate por toque, com controles condicionais a ponteiro `coarse`. Hoje joystick e cards aceitam toque, mas esquiva e Ultimate são só teclado (o PR #36 retirou os botões circulares). | Em aparelho, mover e acionar esquiva/Ultimate sem teclado e sem perder o joystick; desktop mantém atalhos. Sem isso, declarar “desktop recomendado; toque parcial”. |
| **P1** | Pausa por `Esc` e `favicon.ico` (hoje não há tecla de pausa e `/favicon.ico` dá 404). | `Esc` pausa/retoma sem perder estado; favicon servido no build. |
| **P1** | Congelar o catálogo e definir o objetivo da demo (recorde de sobrevivência, não campanha). | README e specs distinguem catálogo jogável e futuro. |
| **P2** | Mais arenas/biomas (hoje há 1 arena). | Nova arena com tileset, colisão e QA próprios. |
| **P3** | Conteúdo proposto nas specs e ainda não implementado (novos neutros, variações do clone, outros Olhos, Pacto do Falcão, outros Proibidos, medidor de Energia Natural). | Só entra com design aprovado, teste e playtest. |
| **P3, bloqueada por design** | Meta-progressão: Vila Shinobi (Fase 7), desbloqueios, Ryō, Códice, facções. Decisões de GDD em aberto aguardam design com o Israel. | Design aprovado, plano de save/migração e fluxo funcional entre duas runs. |

### 5.2 Arte

| Prioridade | Item |
|---|---|
| **P1** | Checar legibilidade do que entra na demo (silhuetas, zoom, sprite/hitbox, avisos de chefes, HUD a 320/400 px). |
| **P2** | **Herói (`art_shinobi`)**: novos `idle_right` e `idle_up` no figurino azul novo (hoje o código usa `art_shinobi_idle_down` para todas as direções; os idles antigos de direita/cima seguem no pack sem uso), além de clipes `hit` e `death`. |
| **P2** | **Inimigos sem folha `_full`**: Kunoichi e Samurai (só `_move` legado) e Lobo (só existe como invocação aliada, `art_summon_wolf`). |
| **P2** | **Inimigos `_full` entregues** (Ronin, Arqueiro, Monge, Espectro, Corvo): faltam `Hit`/`Death`, `Attack` no Ronin e direções lateral/costas no Arqueiro, Monge, Espectro e Corvo. |
| **P3** | **Chefes Besta de Caudas e Besta de Dez Caudas**: sprites em `public/assets/characters/enemies/` e animações no `anims.json`, mas sem entrada em `config.ts`/`bosses.ts` nem gameplay; faltam animações dedicadas por `BossAttackId`. Requerem IA, telegraph, balanceamento e QA próprios. |
| **P2** | **VFX de inimigos** ([`art-enemies.md`](art-enemies.md), §2.4): flecha do Arqueiro (`art_proj_arrow`), hit spark, fumaça de morte, dissipação do Espectro, estilhaços do Monge, marca e penas do Corvo. |
| **P1** | Registrar direitos/atribuição dos assets (não há arquivo `LICENSE` no repositório). |

### 5.3 Áudio

| Prioridade | Item |
|---|---|
| **P1** | Decidir entre demo silenciosa e pacote sonoro mínimo. Hoje não há trilha, efeitos sonoros nem código de áudio. |
| **P2** | Trilha completa + SFX (ataque, dano, esquiva, chefe/telegraph, UI), com licença registrada, mute/volume persistente e início após interação. |

### 5.4 Balanceamento

| Prioridade | Item |
|---|---|
| **P0** | Validar os primeiros 5 minutos: pressão inicial, transições 45/90/135/180/225 s, primeiro chefe, avisos e janelas de dano. |
| **P1** | Calibrar a run longa. A curva atual exige XP acumulado **862 / 3.389 / 10.237 / 36.406 / 126.004** para Genin/Chunin/Jounin/Anbu/Kage (soma de `xpForLevel`). Kage ~25 min numa run de 30 min é proposta, não medição. |

### 5.5 QA e desempenho

| Prioridade | Item |
|---|---|
| **P0** | Smoke do candidato web e regressão manual ponta a ponta, incluindo revalidação pós-PRs #34–#38 (estreia do Arqueiro, zoom, controles `Espaço`/`R`, corrida, dash e ataque). |
| **P1** | Medir FPS real em GPU dedicada e em celular real (o QA anterior rodou em Chromium/SwiftShader a 12–20 FPS). O alvo histórico de ≥ 50 FPS com 300 inimigos é hipótese. |
| **P1** | Run natural completa por XP até Kage Nv. 80, sem atalhos de debug. |
| **P1** | Validar individualmente as outras 9 Fusões Triplas (além da já testada) e a geometria de todos os ataques dos chefes. |
| **P1** | Automatizar ao menos início → level-up → game over/reload e integridade/404 de assets. |

### 5.6 Publicação

| Prioridade | Item |
|---|---|
| **P0 se a demo exigir URL** | Deploy estático permanente (Vercel, Cloudflare Pages ou GitHub Pages) com deploy/rollback documentados de `dist/`. Sem URL, a demo é local, não “publicada”. |
| **P1** | Mobile web como etapa separada da demo desktop, condicionada ao controle por toque e homologação em Android Chrome e iOS Safari. |
| **P3** | Empacotamento Android/iOS via Capacitor e persistência remota (Supabase: login, cloud save, ranking), se aprovados. Não há manifesto PWA, service worker, Capacitor nem integração Supabase no repositório. |

### 5.7 Débito técnico

| Prioridade | Item |
|---|---|
| **P1** | Dependências de teste: `npm audit` reporta 3 vulnerabilidades (1 moderada, 2 críticas) em `vitest`, `tinypool` e `@vitest/mocker`, só no tooling de teste. Não aplicar `npm audit fix --force` (instala `vitest@5`, mudança incompatível) sem validar. |
| **P2** | Decompor `GameScene.ts` (5.718 linhas) por responsabilidade, com testes e sem mudar comportamento nem save. |
| **P2** | Dividir o chunk único do Vite (1.667 kB / 391 kB gzip), por exemplo separando o Phaser. |
| **P2** | Remover o caminho legado de escolha elemental (`showElementChoiceOverlay`) após checar chamadas; usar o RNG da run onde ainda há `Math.random()` relevante ao QA (ex.: alvo de Estacas de Rocha). |
| **P2** | Limpar as branches `devin/*` antigas no remoto (32 branches; nenhum PR aberto). |

## 6. Documentação reconciliada neste ciclo

| Documento | Ajuste |
|---|---|
| [`README.md`](../README.md) | Bloco “Estado atual” com o que está pronto e o que falta; toque parcial; janelas de elegibilidade. |
| [`spec/cards-especiais.md`](spec/cards-especiais.md) | Nota de estado: recusa cura até 30 HP, até 3 opções, catálogo de 8 especiais, sorteio comum dos Olhos (14% + 3 p.p., teto de 35%). |
| [`spec/eventos-dinamicos.md`](spec/eventos-dinamicos.md) | Nota de estado: agenda a partir de 35 s, 55 s após sucesso, 48 s após expiração, sorteio uniforme sem repetição, sem bloqueio por chefe vivo. |
| [`spec/catalogo-jutsus.md`](spec/catalogo-jutsus.md) | Ultimate com invulnerabilidade de 1,4 s desde o início da conjuração e Suprema da Tripla Nv. 10; Modo Sábio atual. |
| [`backlog.md`](backlog.md) | SS-080 corrigida (`R`, sem botão mobile); duas numerações de fases; Vila no GDD §8; link para este roadmap. |
| [`art-direction.md`](art-direction.md), [`art-enemies.md`](art-enemies.md) | Pendências de arte do herói e uso dos assets das Bestas e do Lobo. |
| [`adr/0001-stack-inicial.md`](adr/0001-stack-inicial.md) | Capacitor e Supabase marcados como direção, não entregas da `main`. |

## 7. Ordem sugerida até “pronto para apresentar”

1. **Fixar o corte:** demo de sobrevivência web desktop, sem conteúdo novo, Vila, contas ou lojas. Decidir se toque, URL e áudio entram ou ficam como próximos passos.
2. **QA ponta a ponta e só correções bloqueadoras:** smoke de início/combate/evento/chefes/fim/save, responsividade, animações do herói e playtest dos primeiros 5 min.
3. **Fechar o candidato:** CI na revisão candidata, registro de QA, defeitos conhecidos e uma seed curta para apresentação.
4. **Documentar e publicar conforme o corte:** se houver URL, validar o build nela em perfil limpo antes de compartilhar.
5. **Encerrar com backlog explícito:** P1 aceitos; P2/P3 com critérios, sem marcar como “implementado” o que só existe em doc ou manifesto.
