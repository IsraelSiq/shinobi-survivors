# Backlog — Shinobi Survivors

Backlog priorizado a partir do [GDD](gdd-patentes-elementos.md) e da [especificação detalhada](spec/README.md). Cada história tem ID estável (`SS-xxx`), dependências, tamanho e critérios de aceite. **P** = até meio dia, **M** = 1–2 dias e **G** = 3+ dias de trabalho humano.

> Estado consolidado, o que falta e prioridades: [roadmap](roadmap.md). As fases desta página são as **fases históricas do backlog**; as “Fases 0–6” do plano de evolução (issues #19–#25) são outra numeração.

> Regra geral de aceite para todas as histórias: lógica pura (sorteio, regras, números) testada no Vitest sem Phaser; `npm test` e `npm run build` passando; textos da UI em português; funciona com teclado e com toque. *(Na `main`, o toque cobre só joystick e cards; esquiva e Ultimate por toque estão pendentes.)*

## Visão por Fase

| Fase | Tema | Épicos | Estado |
| :--- | :--- | :--- | :--- |
| 2 | Patentes, Slots, Teto 10, 5 Elementos, jutsus Genin/Chunin | E1, E2 | **Concluída na `main`** |
| 3 | Ferramentas de debug, Eventos Dinâmicos, Cards Especiais (núcleo) | E0, E3, E4 | **Concluída na `main`** |
| 4 | Jounin: 10 Fusões Duplas, Habilidades Especiais, Ultimate | E5, E6, E7, E8 | **Concluída na `main`** |
| 5 | Poderes Oculares, Invocações + Modo Sábio, Jutsus Proibidos | E9, E10, E11 | **Concluída na `main`** |
| 6 | Anbu, Kage (Nv. 80) e 10 Fusões Triplas; conjuração (`casting.ts`), status/passivas temporárias (`status.ts`/`passives.ts`), chefes em 4 etapas (`bosses.ts`), 4 novos arquétipos `_full` (`enemies.ts`) e orçamento de spawn em 6 etapas (`spawner.ts`) | E12, E13, E14 | **Concluída na `main` (Roadmap Fases 0–6)** |
| 7 | Vila Shinobi (meta-progressão) | E15 | **Bloqueada: design em definição com o Israel** |

---

## E0 — Ferramentas de Desenvolvimento (Fase 3, primeiro item)

Sem isso, testar o Jounin (Lvl 25) ou o Kage (Lvl 80) exige runs de dezenas de minutos.

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-001 | **Menu de debug** ativado por `?debug=1` na URL | Ganhar N níveis; forçar patente; dar um card específico no Nv. X; ligar/desligar invulnerabilidade; ausente no build de produção sem a flag | — | M |
| SS-002 | **Seed de RNG** via `?seed=123` | O mesmo seed gera os mesmos sorteios de level-up, eventos e pergaminhos (lógica pura) | — | P |
| SS-003 | **Forçar evento** pelo menu de debug | Inicia qualquer `evt_*` imediatamente; força uma flag de condição rara | SS-001, SS-030 | P |

## E1 — Fundação de Cards e Slots (Fase 2 — concluída na `main`)

Escopo base da Fase 2 já integrado na `main`, mantido aqui para rastrear dependências.

| ID | História | Referência | Estado |
| :--- | :--- | :--- | :--- |
| SS-010 | Escada de patentes e transições por Lvl | [catálogo §1.2](spec/catalogo-jutsus.md#12-slots-por-patente) | Concluída na `main` |
| SS-011 | Limite de slots de jutsu por patente + regra de compromisso | [catálogo §1.3](spec/catalogo-jutsus.md#13-regras-de-sorteio-no-level-up) | Concluída na `main` |
| SS-012 | Teto de Nv. 10 para habilidades, passivas e buffs | [catálogo §1.5](spec/catalogo-jutsus.md#15-curva-padrão-de-evolução-nv-1--10) | Concluída na `main` |
| SS-013 | Descoberta natural automática de elemento (Genin) + 5 Afinidades temporárias | [catálogo §1.4 e §1.6](spec/catalogo-jutsus.md#14-descoberta-natural-de-elemento) | Concluída na `main` |

**Follow-ups após a Fase 2:**

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-014 | **Cards de reserva** quando o pool tem < 3 cards | Pílula de Chakra e Pergaminho de XP aparecem só quando faltam cards válidos | SS-011 | P |
| SS-015 | **Peso 1,5× para evoluções** de itens equipados | Distribuição verificada em teste com seed | SS-011 | P |
| SS-016 | **Slots de passiva** separados *(se a decisão D1 for aprovada)* | O HUD mostra os slots de jutsu e de passiva; os limites são respeitados | SS-011 | M |
| SS-017 | **Catálogo data-driven** (`CardDefinition`) | Novos cards definidos só em config, sem `if` por ID em `applyUpgrade` | SS-012 | M |

## E2 — Jutsus Elementais Genin/Chunin (Fase 2 — concluída na `main`)

| ID | História | Referência | Estado |
| :--- | :--- | :--- | :--- |
| SS-020 | 10 jutsus Genin (2 por elemento) | [catálogo §3](spec/catalogo-jutsus.md#3-catálogo-de-jutsus--elementais-genin-chunin-anbu) | Concluída na `main` |
| SS-021 | 10 jutsus Chunin (2 por elemento) | idem | Concluída na `main` |
| SS-022 | Marcos de Nv. 5 e Nv. 10 desses jutsus | [catálogo §1.5](spec/catalogo-jutsus.md#15-curva-padrão-de-evolução-nv-1--10) | Concluída na `main` |

## E3 — Eventos Dinâmicos (Fase 3)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-030 | **Diretor de Eventos** (agenda, pesos, bloqueios, ciclo de vida) | Regras do [§1–2](spec/eventos-dinamicos.md#1-agenda-diretor-de-eventos); 1 evento por vez; pausa com chefe/modal; testes da máquina de estados | SS-002 | M |
| SS-031 | **HUD de evento** + seta na borda da tela | Objetivo, progresso e tempo visíveis no desktop e no mobile sem cobrir os botões | SS-030 | P |
| SS-032 | **Estado da run** (flags e contadores) | Todas as chaves do [§4](spec/eventos-dinamicos.md#4-estado-da-run-flags-e-contadores) gravadas e zeradas por run; testes de cada contador | — | M |
| SS-033 | Evento **Círculo de Abates** | Conforme o [§3.1](spec/eventos-dinamicos.md#31-círculo-de-abates--evt_kill_circle) | SS-030 | P |
| SS-034 | Evento **Pilares de Selo** | Conforme o [§3.2](spec/eventos-dinamicos.md#32-pilares-de-selo--evt_seal_pillars) | SS-030 | M |
| SS-035 | Evento **Captura do Cão Ninja** | Conforme o [§3.3](spec/eventos-dinamicos.md#33-captura-do-cão-ninja--evt_ninja_hound); sprite/textura original | SS-030 | M |
| SS-036 | Evento **Gato da Vovó Kunoichi** | Conforme o [§3.4](spec/eventos-dinamicos.md#34-gato-da-vovó-kunoichi--evt_granny_cat) | SS-030 | M |
| SS-037 | Evento **Renegado de Capa Escura** (mini-chefe) | Conforme o [§3.5](spec/eventos-dinamicos.md#35-renegado-de-capa-escura--evt_rogue_cloak); 3 técnicas; foge ao fim do tempo | SS-030 | G |

## E4 — Cards Especiais: núcleo (Fase 3)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-040 | **Pergaminho Selado** (drop + modal de 3 cards + Recusar) | Conforme o [§1](spec/cards-especiais.md#1-pergaminho-selado); molduras por categoria | SS-030, SS-017 | M |
| SS-041 | **Sorteio do pool especial** (pesos, viés por evento, slots exclusivos) | Conforme o [§2](spec/cards-especiais.md#2-categorias-slots-e-pesos); testes com seed | SS-040 | M |
| SS-042 | **Motor de condições raras** (lê o estado da run) | Condições da [tabela §5](spec/cards-especiais.md#5-tabela-de-condições-raras) declarativas em config; testes por condição | SS-032 | M |
| SS-043 | **Chance crescente dos oculares** (base + 3 p.p., teto de 35%) | Conforme o [§3](spec/cards-especiais.md#3-poderes-oculares--regra-de-chance); nunca 100% | SS-041, SS-042 | P |
| SS-044 | **Toasts de condição cumprida** | Mensagem por categoria, sem revelar a condição | SS-042 | P |

## E5 — Fusões Duplas (Fase 4)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-050 | **Patente Jounin**: 2º elemento + 5º slot | Descoberta automática do 2º elemento no Lvl 25 (sorteio seedado entre os 4 restantes) | Fase 2 | P |
| SS-051 | **Regra de liberação de fusão** (2 elementos + fontes no Nv. ≥ 5) | O card de fusão só aparece com o requisito cumprido; teste para as 10 combinações | SS-050 | P |
| SS-052 | Fusões **Madeira, Gelo, Tempestade, Vapor, Lava** | Conforme o [catálogo §4.1](spec/catalogo-jutsus.md#41-fusões-duplas-jounin--lvl-25) | SS-051 | G |
| SS-053 | Fusões **Calor Abrasador, Plasma, Magnetismo, Explosão, Tufão Elétrico** | idem | SS-051 | G |

## E6 — Habilidades Especiais (Fase 4)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-060 | **Clone das Sombras** (Nv. 1–10) | Conforme o [catálogo §5](spec/catalogo-jutsus.md#5-habilidades-especiais) | SS-017 | M |
| SS-061 | **Variações elementais do clone** (5) | Só com o Clone no Nv. ≥ 5, no Jounin e com o elemento; 1 variação por run | SS-060, SS-050 | M |
| SS-062 | **Substituição com Selo Explosivo** | Tronco na esquiva atrai e explode; integra com Passo das Sombras | SS-017 | M |

## E7 — Novos Jutsus Neutros (Fase 4)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-070 | **Shuriken Orbital** (Aprendiz) | Conforme o [catálogo §2](spec/catalogo-jutsus.md#2-catálogo-de-jutsus--escolas-neutras) | SS-017 | P |
| SS-071 | **Investida do Tigre** e **Ilusão de Espelho** (Genin) | idem; a confusão faz inimigos causarem dano entre si | SS-017 | M |
| SS-072 | **Cem Punhos** e **Selo do Pavor** (Chunin) | idem | SS-017 | M |

## E8 — Ultimate (Fase 4)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-080 | **Barra de carga + ativação** (`R`; botão de toque pendente) | Carga conforme o [catálogo §7](spec/catalogo-jutsus.md#7-ultimate-golpe-carregado); 1,4 s de invulnerabilidade desde o início da conjuração | — | M |
| SS-081 | **6 Ultimates** (neutra + 5 elementos) e cálculo do elemento principal | Teste do desempate do elemento principal | SS-080, Fase 2 | G |
| SS-082 | **Versão fundida** da Ultimate (Fusão Dupla Nv. 10) | +50% de dano e visual da fusão | SS-081, SS-052 | M |

## E9 — Poderes Oculares (Fase 5)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-090 | **Slot Ocular** + integração ao pool normal de evolução | 1 ocular por run; evolui até o Nv. 10 pelos cards normais | SS-043 | P |
| SS-091 | **Olho Carmesim**, **Olho da Lua Pálida** e **Olho de Jade** | Conforme o [§4.1](spec/cards-especiais.md#41-poderes-oculares); o Jade Nv. 5 oferece 4 cards | SS-090 | G |
| SS-092 | **Olho Espiral**, **Olho do Vazio** e **Olho da Tempestade Branca** | idem; detecção de esquiva perfeita (150ms) | SS-090 | G |

## E10 — Invocações e Modo Sábio (Fase 5)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-100 | **Slot de Pacto** + IA base de invocação | 1 pacto por run; a invocação segue o jogador e ataca sozinha | SS-041 | M |
| SS-101 | **Pacto do Sapo**, **da Serpente** e **do Falcão** (Nv. 1–9) | Conforme o [catálogo §6.2](spec/catalogo-jutsus.md#62-pactos) | SS-100 | G |
| SS-102 | **Energia Natural + Modo Sábio** (Nv. 10) | Medidor e ativação conforme o [catálogo §6.1](spec/catalogo-jutsus.md#61-energia-natural); 3 modos distintos; não carrega a Ultimate durante o modo | SS-101 | G |

## E11 — Jutsus Proibidos (Fase 5)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-110 | **Selo da Lua de Sangue** e **Pacto do Ceifador** | Conforme o [§4.3](spec/cards-especiais.md#43-jutsus-proibidos); custo aplicado e visível no HUD | SS-042 | M |
| SS-111 | **Explosão de Chakra Negro** e **Alma Dividida** | idem | SS-042 | G |

## E12 — Anbu (Fase 6)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-120 | **Patente Anbu** (Lvl 45, 6 slots, card garantido do tier) | Transição com banner próprio | Fase 2 | P |
| SS-121 | **5 técnicas elementais Anbu** | Conforme o [catálogo §3](spec/catalogo-jutsus.md#3-catálogo-de-jutsus--elementais-genin-chunin-anbu) | SS-120 | G |
| SS-122 | **Calcanhar Meteoro** e **Lua Ilusória** | Conforme o [catálogo §2](spec/catalogo-jutsus.md#2-catálogo-de-jutsus--escolas-neutras) | SS-120 | M |
| SS-123 | **Potencializar fusões ativas** no Anbu | +25% de dano nas Fusões Duplas equipadas *(balancear)* | SS-120, SS-052 | P |

## E13 — Kage e Fusões Triplas (Fase 6)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-130 | **Patente Kage** (Lvl 80, 3º elemento, slot exclusivo de Fusão Tripla) | Descoberta automática do 3º elemento no Lvl 80 (sorteio seedado entre os 3 restantes) | SS-120 | P |
| SS-131 | **Regra de liberação de Fusão Tripla** | Fusão Dupla no Nv. ≥ 5 + jutsu do 3º elemento no Nv. ≥ 5; 1 por run; teste das 10 combinações | SS-130 | P |
| SS-132 | **Poeira (Partícula)** + as 3 técnicas nomeadas no GDD | Conforme o [catálogo §4.2](spec/catalogo-jutsus.md#42-fusões-triplas-kage--lvl-80) | SS-131 | G |
| SS-133 | As **6 técnicas supremas propostas** | Nomes validados com o Israel antes de implementar | SS-131 | G |

## E14 — Balanceamento de Run Longa (Fase 6, mas a decisão é antecipada)

| ID | História | Critérios de aceite | Dep. | Tam. |
| :--- | :--- | :--- | :--- | :---: |
| SS-140 | **Definir a duração alvo da run e a curva de XP** | Com `xpForLevel` atual (`src/game/upgrades.ts`), o Lvl 25 exige ~10,2 mil de XP acumulado e o Lvl 80 (Kage) exige ~126 mil. Proposta de ritmo: Genin ~2:30, Chunin ~5:00, Jounin ~10:00, Anbu ~18:00, Kage ~25:00 numa run de 30 min | Decisão D8 | M |
| SS-141 | **Escala de inimigos/chefes até 30 min** | A densidade e o HP acompanham as patentes; o chefe Oni ganha variantes depois de 10 min | SS-140 | G |
| SS-142 | **Performance com muitos efeitos** | ≥ 50 FPS num celular médio com 300 inimigos + 6 jutsus + fusão; pools de objetos para projéteis | — | M |

## E15 — Vila Shinobi (Fase 7 — bloqueada)

**Bloqueada até o Israel definir o design.** Ganchos já previstos nesta spec: *Bolsa de Ryō* (cards de reserva), Códice de Cards Especiais e revelação de condições ([cards-especiais.md §6](spec/cards-especiais.md#6-feedback-ao-jogador)). Também a migração do save para Supabase ([ADR 0001](adr/0001-stack-inicial.md)).

---

## Ordem de Referência dos Épicos (Fases 2–6 já concluídas na `main`)

1. SS-001, SS-002 (debug + seed)
2. SS-032, SS-030, SS-031 (estado da run + Diretor + HUD)
3. SS-033, SS-034 (2 eventos mais simples) → SS-040, SS-041 (pergaminho e sorteio) = **primeira entrega jogável de eventos**
4. SS-042, SS-043, SS-044 (condições raras)
5. SS-035, SS-036, SS-037 (demais eventos)
6. SS-140 (decisão de curva de XP; desbloqueia o playtest de Jounin+)
7. Fase 4 em diante, na ordem dos épicos

## Decisões Pendentes que Bloqueiam o Backlog

| Decisão | Onde | Bloqueia |
| :--- | :--- | :--- |
| D1 — slots de passiva separados | [catálogo §9](spec/catalogo-jutsus.md#9-decisões-em-aberto) | SS-016 |
| D4 — a fusão ocupa slot novo | idem | SS-051 |
| D5 — Slot de Pacto próprio | idem | SS-100 |
| D8 — duração alvo da run | idem | SS-140, SS-141 |
| Nomes das 6 Fusões Triplas propostas | [catálogo §4.2](spec/catalogo-jutsus.md#42-fusões-triplas-kage--lvl-80) | SS-133 |
| Design da Vila Shinobi | [GDD §8](gdd-patentes-elementos.md#8-meta-progressão--vila-shinobi-em-definição) | E15 |
