# Eventos Dinâmicos na Run

Detalha a seção 6 do [GDD](../gdd-patentes-elementos.md). Eventos são **missões opcionais** que aparecem no mapa durante a run. Se o jogador concluir o evento, ganha um **Pergaminho Selado** com Cards Especiais (ver [`cards-especiais.md`](cards-especiais.md)).

> **Estado na `main`** (ver [roadmap](../roadmap.md)): os cinco eventos desta spec existem, mas a agenda do código difere da tabela abaixo.
> - Primeiro evento aos **35 s**; o próximo vem **55 s** após um sucesso ou **48 s** após uma expiração (`GameScene.ts`).
> - Elegíveis a partir de 30 s (Círculo de Abates, Gato da Vovó Kunoichi), 35 s (Pilares de Selo), 40 s (Cão Ninja) e 75 s (Renegado de Capa Escura); sorteio **uniforme** entre os elegíveis, sem repetir o anterior (`events.ts`).
> - Não há bloqueio por chefe vivo; o sucesso derruba um Pergaminho Selado (ver [Cards Especiais](cards-especiais.md)).

## 1. Agenda (Diretor de Eventos)

| Regra | Valor inicial *(balancear)* |
| :--- | :--- |
| Primeiro evento | Aos **2:30** de run |
| Intervalo | **90–150s** (aleatório) contados do **fim** do evento anterior |
| Eventos simultâneos | **1** |
| Bloqueio | Nenhum evento novo começa enquanto houver chefe Oni vivo ou modal aberto (level-up, elemento, pergaminho). O relógio do intervalo pausa nesse tempo |
| Repetição | O mesmo tipo de evento não sai duas vezes seguidas |
| Aviso | Banner "EVENTO: <nome>" + **seta na borda da tela** apontando para o local + ícone no minimapa (quando houver minimapa) |
| Recusa implícita | Se o jogador não chegar ao local em **20s** (eventos com local fixo), o evento expira sem penalidade |

### 1.1 Escolha do tipo

O Diretor sorteia o tipo por peso, entre os elegíveis no momento:

| Evento | Elegível a partir de | Peso |
| :--- | :--- | :---: |
| Círculo de Abates | 2:30 | 30 |
| Pilares de Selo | 2:30 | 25 |
| Captura do Cão Ninja | 4:00 | 20 |
| Gato da Vovó Kunoichi | 4:00 | 15 |
| Renegado de Capa Escura | 6:00 **e** patente ≥ Genin | 10 |

## 2. Ciclo de Vida

```
anunciado → ativo → (sucesso | falha | expirado) → recompensa? → cooldown
```

- **anunciado** (3s): aparecem o banner e a seta, e a área/alvos surgem no mapa.
- **ativo:** o HUD mostra o objetivo, o progresso (`12/30`) e o tempo restante.
- **sucesso:** banner dourado. Ao fim, um **Pergaminho Selado** cai no chão e é coletado ao encostar. Abrir o pergaminho abre o modal de Cards Especiais.
- **falha / expirado:** banner cinza e nenhuma recompensa. A falha **não** penaliza o jogador.
- Cada evento grava flags no **estado da run** (§4), que alimentam as condições raras.

## 3. Tipos de Evento

Escala: `m` = minuto atual da run (inteiro).

### 3.1 Círculo de Abates — `evt_kill_circle`

| Campo | Valor |
| :--- | :--- |
| Setup | Círculo de raio **260px** a 600–900px do jogador, dentro do mundo |
| Objetivo | Abater **N = 20 + 4·m** inimigos **dentro** do círculo (vale onde o inimigo morre) |
| Tempo | 45s depois que o jogador entra no círculo pela 1ª vez (o tempo do anúncio + 20s conta antes disso) |
| Spawn extra | Enquanto ativo, +30% de spawn de inimigos comuns direcionado ao círculo |
| Sucesso | N abates no tempo |
| Flag extra | `kill_circle_no_damage` se não levar dano dentro do círculo |

### 3.2 Pilares de Selo — `evt_seal_pillars`

| Campo | Valor |
| :--- | :--- |
| Setup | **3 + ⌊m/5⌋** pilares (máx. 6) espalhados num raio de 500–1000px |
| Pilar | HP = 300 · (1 + m/6). Só toma dano de ataques do jogador. Pulsa a cada 3s, dando +20% de velocidade aos inimigos num raio de 220px |
| Objetivo | Destruir todos os pilares |
| Tempo | 60s |
| Sucesso | Todos destruídos no tempo |
| Flag extra | `pillars_fast` se terminar em ≤ 30s |

### 3.3 Captura do Cão Ninja — `evt_ninja_hound`

| Campo | Valor |
| :--- | :--- |
| Setup | Cão Ninja surge a 700px e foge do jogador (velocidade de 110% da base do jogador). Deixa pegadas a cada 0,5s |
| Objetivo | Ficar a **≤ 90px** do cão por **3s acumulados** (barra de captura). Atordoar ou dar lentidão no cão conta em dobro |
| Comportamento | O cão **não** causa dano. A cada 25% da captura, ele invoca 4 bandidos ao redor |
| Tempo | 40s |
| Sucesso | Barra de captura cheia |
| Flag extra | `hound_captured` |

### 3.4 Gato da Vovó Kunoichi — `evt_granny_cat`

| Campo | Valor |
| :--- | :--- |
| Setup | Gato surge em 1 de 6 pontos marcados num raio de 800px |
| Objetivo | Acertar o gato **5 vezes** com qualquer ataque. Cada acerto o teleporta para outro ponto (anunciado por fumaça 0,5s antes) |
| Comportamento | O gato não causa dano e não morre. Golpes em área contam no máximo 1 acerto por teleporte |
| Tempo | 50s |
| Sucesso | 5 acertos. A Vovó Kunoichi aparece por 3s ("Obrigada, jovem!") e entrega o pergaminho |
| Flag extra | `cat_returned` |

### 3.5 Renegado de Capa Escura — `evt_rogue_cloak`

| Campo | Valor |
| :--- | :--- |
| Setup | Mini-chefe surge a 600px com banner próprio. HP = 900 · (1 + m/5) |
| Técnicas | Leque de 5 kunais (a cada 3s), clone falso que explode (a cada 8s) e teletransporte para trás do jogador ao cair a 50% e a 25% do HP |
| Objetivo | Derrotá-lo |
| Tempo | 75s. Se acabar, ele **foge** (o evento falha) |
| Sucesso | Renegado derrotado. Dropa o pergaminho **+ orbe de XP de chefe** |
| Flag extra | `rogue_defeated`, `rogue_no_damage` (sem levar dano das técnicas dele) |

### 3.6 Propostas futuras (fora do escopo inicial)

- **Defender o Santuário:** ficar dentro de uma zona por 20s enquanto hordas atacam.
- **Escolta do Mensageiro:** um NPC lento atravessa o mapa e precisa chegar vivo.

## 4. Estado da Run (flags e contadores)

O Diretor de Eventos e o sistema de combate escrevem flags e contadores **só durante a run**. Eles são lidos pelas condições de Cards Especiais e zeram ao fim da run.

| Chave | Tipo | Quem escreve |
| :--- | :--- | :--- |
| `events_completed` | contador | Diretor |
| `events_completed_by_type.<tipo>` | contador | Diretor |
| `events_failed` | contador | Diretor |
| `kill_circle_no_damage`, `pillars_fast`, `hound_captured`, `cat_returned`, `rogue_defeated`, `rogue_no_damage` | flag | Diretor |
| `low_hp_seconds` | segundos acumulados com HP ≤ 25% | Combate |
| `boss_kills`, `boss_kill_low_hp` (chefe derrotado com HP ≤ 30%) | contador / flag | Combate |
| `perfect_dodges` (esquiva até 150ms antes de um golpe que acertaria) | contador | Combate |
| `elite_burst` (3 elites em ≤ 20s) | flag | Combate |
| `no_dodge_streak_kills` (abates seguidos sem usar esquiva) | máximo da run | Combate |
| `genjutsu_kills` | contador | Combate |

## 5. Critérios de Aceite (gerais)

- Com seed fixa, a agenda e o sorteio são **deterministas**: o RNG é injetável, como em `rollUpgradeOptions`.
- O HUD mostra o objetivo, o progresso e o tempo sem sobrepor os botões mobile.
- Só 1 evento ativo. Nenhum evento começa com chefe vivo ou modal aberto.
- Sucesso, falha e expiração são testados unitariamente na lógica pura (sem Phaser).
- As flags do §4 são gravadas corretamente e zeradas ao iniciar uma nova run.

## 6. Decisões em Aberto

| # | Pergunta | Recomendação |
| :--- | :--- | :--- |
| E1 | A falha deve ter penalidade (ex.: elite extra)? | Não no início: o evento é opcional e risco/recompensa já existe no tempo gasto. |
| E2 | Eventos devem dar XP mesmo falhando? | Não. O sucesso dá o pergaminho e o Renegado dá XP de chefe. |
| E3 | Mostrar o evento no minimapa? | Sim, quando o minimapa existir (fora do escopo). Até lá, só a seta na borda. |
