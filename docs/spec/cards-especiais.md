# Cards Especiais e Tabela de Condições Raras

Detalha a seção 6 do [GDD](../gdd-patentes-elementos.md). Cards Especiais formam um **pool raro**, oferecido **só** pelo Pergaminho Selado dos [Eventos Dinâmicos](eventos-dinamicos.md). Eles nunca aparecem no level-up normal. Depois de adquirido, um Card Especial **evolui pelos cards normais** de level-up até o Nv. 10.

> **Estado na `main`** (ver [roadmap](../roadmap.md)): esta spec descreve o design completo; o código implementa um subconjunto.
> - O Pergaminho mostra **até 3** opções. **Recusar cura até 30 HP** (não concede +1 nível).
> - Catálogo atual com **8 especiais**: Olho Carmesim, Olho da Névoa e Olho Astral; Pacto do Sapo e Pacto da Serpente; Portões Internos e Selo do Ceifador; Tronco Explosivo. Os demais Olhos, o Pacto do Falcão, os outros Jutsus Proibidos e os cards de reserva especiais ainda não existem.
> - Sorteio atual: um Olho elegível pode entrar se passar no teste de chance (**14% + 3 p.p. por falha, teto de 35%**); as demais vagas são preenchidas com outros especiais em ordem aleatória. Os pesos por categoria (§2) e o viés por evento (§2.1) **não** estão implementados.
> - Modo Sábio = evolução do pacto no Nv. 10; não há medidor de Energia Natural.

## 1. Pergaminho Selado

1. Ao abrir, mostra **3 cards** sorteados do pool especial (§2), e o jogo pausa como no level-up.
2. O jogador escolhe 1 ou **Recusa**. Recusar converte o pergaminho em *Pergaminho de XP* (+1 nível imediato).
3. Card cujo slot está cheio (ocular, pacto, jutsu) **não** é sorteado. A vaga vai para outra categoria.
4. Se não houver cards especiais elegíveis, as vagas são preenchidas com **cards de reserva especiais**: *Pílula Dourada* (cura total), *Pergaminho de Evolução* (+1 Nv. em um jutsu equipado à escolha) e *Bolsa de Ryō Grande* (Vila Shinobi; inativo até ela existir).

## 2. Categorias, Slots e Pesos

| Categoria | Slot | Peso base no sorteio | Observação |
| :--- | :--- | :---: | :--- |
| **Poder Ocular** | Slot Ocular (1 por run) | — | Só entra no sorteio com a condição cumprida e passa no teste de chance (§3) |
| **Pacto de Invocação** | Slot de Pacto (1 por run) | 30 | Pactos com condição cumprida ganham peso ×2 |
| **Jutsu Proibido** | Slot de jutsu | 15 | Patente ≥ Chunin |
| **Reserva especial** | — | 55 | Preenchimento |

### 2.1 Viés por evento

O tipo de evento concluído aumenta o peso de uma categoria (×1,5):

| Evento | Categoria favorecida |
| :--- | :--- |
| Círculo de Abates | Jutsu Proibido |
| Pilares de Selo | Pacto do Sapo |
| Captura do Cão Ninja | Pacto do Falcão |
| Gato da Vovó Kunoichi | Pacto da Serpente |
| Renegado de Capa Escura | Poder Ocular (chance +5 p.p.) |

## 3. Poderes Oculares — Regra de Chance

O GDD diz que o poder ocular nunca é garantido. Por isso, ele funciona assim:

1. Cada Poder Ocular tem uma **condição** (§5). Até cumprir a condição, ele está **fora** do pool.
2. Com a condição cumprida, ele fica **elegível**. Em cada Pergaminho Selado, cada ocular elegível tem uma **chance base** (coluna "Chance") de entrar entre os 3 cards.
3. **Chance crescente:** cada pergaminho em que um ocular elegível não aparece soma **+3 p.p.** à chance dele, com teto de **35%**. A chance nunca chega a 100%, ou seja, nunca é garantido.
4. Se mais de um ocular passar no teste, entra só o de menor chance base (o mais raro). Os outros mantêm o bônus acumulado.
5. Escolher um ocular ocupa o **Slot Ocular** e tira os demais do pool pelo resto da run.
6. Depois de adquirido, o ocular evolui como **buff/passiva** pelos cards normais (Nv. 1 → 10).

## 4. Catálogo de Cards Especiais

### 4.1 Poderes Oculares

Nomes e poderes 100% originais.

| ID | Nome | Tipo | Nv. 1 | Por nível (Nv. 2–10) | Nv. 5 | Nv. 10 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ocular_crimson` | Olho Carmesim do Instinto | Buff | Quando um golpe vai acertar, o tempo desacelera para 30% por 0,25s (recarga de 12s) | −0,8s de recarga | A desaceleração também zera a recarga da esquiva | Esquiva perfeita contra-ataca com 3 kunais |
| `ocular_pale_moon` | Olho da Lua Pálida | Passiva | +8% de chance de crítico (crítico = 1,75× dano) | +1,5% crítico | Críticos revelam ponto fraco (+15% dano recebido por 3s) | Críticos em elites causam 3× dano |
| `ocular_jade` | Olho de Jade | Passiva | Abates têm 3% de chance de soltar orbe de cura (5 HP) | +0,5% chance, +1 HP | **+1 card oferecido** em todo level-up (4 em vez de 3) | Orbe de cura também restaura 10 de carga da Ultimate |
| `ocular_spiral` | Olho Espiral | Buff | A cada 10s, distorção que puxa os inimigos num raio de 180px | +15px de raio | Projéteis inimigos na distorção são devolvidos | Distorção vira buraco negro de 2s com dano contínuo |
| `ocular_void` | Olho do Vazio | Passiva | Executa inimigos comuns com HP ≤ 8% | +0,7% do limiar | Execuções têm 20% de chance de explodir em vazio (área) | Elites também podem ser executadas (limiar de 4%) |
| `ocular_white_storm` | Olho da Tempestade Branca | Buff | Esquiva perfeita dá +25% vel. de ataque por 3s | +1s de duração | Esquiva perfeita reduz 20% da recarga de todos os jutsus | Esquiva perfeita deixa um clone de vento por 3s |

### 4.2 Pactos de Invocação

Comportamento detalhado em [`catalogo-jutsus.md` §6](catalogo-jutsus.md#6-invocações-e-modo-sábio).

| ID | Pacto | Patente mínima |
| :--- | :--- | :--- |
| `summon_toad` | Pacto do Sapo | Genin |
| `summon_serpent` | Pacto da Serpente | Genin |
| `summon_falcon` | Pacto do Falcão | Genin |

### 4.3 Jutsus Proibidos

São ativos de altíssimo impacto, com custo. Ocupam slot de jutsu, evoluem até o Nv. 10 (custo reduz, efeito cresce) e só existe **1 Jutsu Proibido por run**.

| ID | Nome | Efeito (Nv. 1) | Custo / risco | Nv. 10 |
| :--- | :--- | :--- | :--- | :--- |
| `forbidden_blood_moon` | Selo da Lua de Sangue | Automático com HP ≥ 60%: consome 30% do HP atual e dá +80% de dano por 10s (recarga de 40s) | Perde 30% do HP | +120% de dano e roubo de vida de 5% durante o efeito |
| `forbidden_reaper_pact` | Pacto do Ceifador | Executa todos os inimigos na tela com HP ≤ 20% (recarga de 60s) | −5% de HP máximo **permanente na run** a cada uso | Limiar de 30% e custo de −2% |
| `forbidden_black_chakra` | Explosão de Chakra Negro | Explosão na tela inteira com 400% de dano da Kunai (recarga de 90s) | Jogador fica atordoado por 1,5s depois | Atordoamento de 0,5s e dano de 800% |
| `forbidden_split_soul` | Alma Dividida | Cria uma cópia do jogador com todos os jutsus por 12s (recarga de 75s) | Durante a cópia, o jogador recebe +50% de dano | 20s de cópia e +20% de dano recebido |

## 5. Tabela de Condições Raras

A **condição** é verificada pelas flags e contadores da run ([`eventos-dinamicos.md` §4](eventos-dinamicos.md#4-estado-da-run-flags-e-contadores)). **Chance** vale só para Poderes Oculares. Para os outros cards, a condição libera ou aumenta o peso.

| Card | Categoria | Condição para ficar elegível | Patente mín. | Chance base | Efeito da condição |
| :--- | :--- | :--- | :--- | :---: | :--- |
| Olho Carmesim do Instinto | Ocular | `low_hp_seconds ≥ 60` **e** `events_completed ≥ 1` | Genin | 10% | Libera |
| Olho da Lua Pálida | Ocular | `elite_burst` **e** `boss_kills ≥ 1` | Genin | 10% | Libera |
| Olho de Jade | Ocular | `events_completed ≥ 3` **e** `events_failed = 0` | Chunin | 8% | Libera |
| Olho Espiral | Ocular | `boss_kill_low_hp` (chefe derrotado com HP ≤ 30%) | Chunin | 7% | Libera |
| Olho do Vazio | Ocular | `no_dodge_streak_kills ≥ 300` | Chunin | 6% | Libera |
| Olho da Tempestade Branca | Ocular | `perfect_dodges ≥ 10` **e** `rogue_defeated` | Jounin | 5% | Libera |
| Pacto do Sapo | Pacto | `events_completed_by_type.evt_seal_pillars ≥ 1` | Genin | — | Peso ×2 |
| Pacto da Serpente | Pacto | `cat_returned` **e** `genjutsu_kills ≥ 200` | Genin | — | Peso ×2 |
| Pacto do Falcão | Pacto | `hound_captured` | Genin | — | Peso ×2 |
| Selo da Lua de Sangue | Proibido | `low_hp_seconds ≥ 30` | Chunin | — | Libera |
| Pacto do Ceifador | Proibido | `kill_circle_no_damage` | Chunin | — | Libera |
| Explosão de Chakra Negro | Proibido | `boss_kills ≥ 3` | Jounin | — | Libera |
| Alma Dividida | Proibido | `rogue_no_damage` | Jounin | — | Libera |

> **Sem condição, sem card:** os Jutsus Proibidos só entram no pool depois de cumprida a condição. Os Pactos estão sempre no pool a partir do Genin; a condição só dobra o peso.

## 6. Feedback ao Jogador

- Ao cumprir uma condição, aparece um toast discreto: "*Algo desperta em seus olhos…*" (ocular), "*Um selo proibido reage ao seu chakra…*" (proibido) ou "*Uma criatura observa você…*" (pacto). A condição exata **não** é revelada.
- O card especial tem moldura própria por categoria: ocular **dourada**, pacto **verde-jade** e proibido **carmesim**.
- *(Vila Shinobi, futuro)* Um "Códice" registra os cards especiais já vistos e revela as condições depois do primeiro desbloqueio.

## 7. Critérios de Aceite (gerais)

- Com RNG injetável, o sorteio do pergaminho é determinista e testável.
- Ocular sem condição cumprida **nunca** aparece. Com condição cumprida, a chance respeita o base + incremento + teto de 35%.
- Limites de 1 ocular, 1 pacto e 1 proibido por run são respeitados.
- Com os slots cheios, nenhum card de categoria bloqueada é sorteado.
- Os cards adquiridos entram no pool normal de evolução e param no Nv. 10.

## 8. Decisões em Aberto

| # | Pergunta | Recomendação |
| :--- | :--- | :--- |
| C1 | Permitir mais de 1 Poder Ocular por run (ex.: no Kage)? | Não no início. Reavaliar com o Kage implementado. |
| C2 | Recusar o pergaminho dá +1 nível? | Sim, para a recusa não parecer perda. |
| C3 | Revelar as condições no Códice da Vila? | Sim, depois do 1º desbloqueio (depende da Vila). |
