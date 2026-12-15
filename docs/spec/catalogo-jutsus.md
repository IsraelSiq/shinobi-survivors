# Catálogo de Jutsus por Tier

Detalha as seções 1 a 5 do [GDD](../gdd-patentes-elementos.md): regras de cards e slots, catálogo de jutsus por patente, fusões, habilidades especiais, invocações e Ultimates.

## 1. Regras Gerais de Cards

### 1.1 Tipos de card

| Tipo | Exemplo | Ocupa slot? | Teto |
| :--- | :--- | :--- | :---: |
| **Arma base** | Kunai Veloz | Não (sempre equipada) | Nv. 10 |
| **Jutsu ativo** (Taijutsu, Genjutsu, Ninjutsu, Elemental, Fusão, Especial) | Chute Furacão, Bola de Fogo | **Sim — slot de jutsu** | Nv. 10 |
| **Passiva** | Corpo de Aço, Ímã de Chakra | Slot de passiva *(ver decisão D1)* | Nv. 10 |
| **Buff** (bônus temporário/condicional evoluível) | Poderes Oculares | Slot especial (ver [Cards Especiais](cards-especiais.md)) | Nv. 10 |
| **Afinidade Elemental** (passiva do elemento) | Afinidade de Fogo → Queimadura | Não (vem da descoberta automática de elemento) | Nv. 10 |
| **Pacto de Invocação** | Pacto do Sapo | Slot de pacto (1 por run) | Nv. 10 → Modo Sábio |
| **Card de reserva** | Pílula de Chakra | Não (efeito imediato) | — |

### 1.2 Slots por patente

Valores do GDD. Os slots de passiva são uma **proposta** desta spec (decisão D1).

| Patente | Lvl | Slots de jutsu | Slots de passiva *(proposta)* |
| :--- | :--- | :---: | :---: |
| Aprendiz | 1–7 | 1 | 2 |
| Genin | 8–14 | 2 | 3 |
| Chunin | 15–24 | 4 | 4 |
| Jounin | 25–44 | 5 | 5 |
| Anbu | 45–79 | 6 | — |
| Kage | 80+ | 7 (7º exclusivo para Fusão Tripla) | — |

### 1.3 Regras de sorteio no level-up

1. Sempre são oferecidos **3 cards** (4 com o buff "Olho de Jade" Nv. 5, ver Cards Especiais).
2. **Compromisso:** um jutsu escolhido nunca sai da build. Não existe "remover" nem "trocar" na run.
3. Com slots de jutsu **livres**: o pool inclui jutsus novos do tier atual e de tiers anteriores, mais as evoluções dos jutsus já equipados.
4. Com slots de jutsu **cheios**: o pool só contém evoluções dos jutsus equipados, passivas e buffs. Mesma lógica para slots de passiva.
5. Itens no **Nv. 10** saem do pool.
6. Se o pool tiver menos de 3 cards válidos, completa com **cards de reserva**: *Pílula de Chakra* (cura 30% do HP), *Pergaminho de XP* (+50% da XP do nível atual) e *Bolsa de Ryō* (moedas para a Vila Shinobi; inativo até a Vila existir).
7. **Peso de oferta:** evoluções de itens já equipados têm peso 1,5× sobre itens novos, para evitar builds que nunca crescem. *(balancear)*
8. No level-up que **muda de patente**, Genin (Lvl 8), Jounin (Lvl 25) e Kage (Lvl 80) disparam automaticamente a descoberta elemental antes da oferta de cards; transições elegíveis também podem oferecer cards garantidos do novo tier (Anbu, Fusão Dupla ou Fusão Tripla).

### 1.4 Descoberta natural de elemento

- No **Lvl 8 (Genin)**, **Lvl 25 (Jounin)** e **Lvl 80 (Kage)**, o jogador descobre automaticamente um novo elemento básico (sorteio determinístico seedado por run entre os elementos ainda não descobertos, sem escolha livre).
- As passivas elementais são ativadas temporariamente ao usar habilidades compatíveis (`src/game/passives.ts`), e fusões disparam simultaneamente as passivas de seus elementos de origem.
- Não há modal de escolha nem adiamento (a janela "Lvl 8–10" foi substituída): `discoverNextElement` (`src/game/upgrades.ts`) realiza a descoberta imediatamente ao atingir o nível da patente e exibe o banner de afinidade descoberta (`GameScene.ts`).

### 1.5 Curva padrão de evolução (Nv. 1 → 10)

Todo jutsu segue a curva abaixo, salvo quando a tabela do jutsu diz outra coisa. Cada nível dá **um** bônus da coluna, e os **marcos** (Nv. 5 e Nv. 10) mudam o comportamento.

| Nv. | Bônus padrão |
| :---: | :--- |
| 2 | +20% dano |
| 3 | +15% área/alcance |
| 4 | −10% recarga |
| **5** | **Marco I** (comportamento novo; ver tabela do jutsu) |
| 6 | +20% dano |
| 7 | +1 projétil/alvo/instância |
| 8 | −10% recarga |
| 9 | +20% dano, +15% área |
| **10** | **Marco II / Forma Final** (efeito visual próprio) |

Limites: recarga mínima de 40% do valor base, no máximo 12 projéteis por disparo. O Nv. 5 de cada fonte elemental é requisito para fusões (§4).

### 1.6 Afinidade Elemental (passivas)

| Card | Nv. 1 (GDD) | Por nível (Nv. 2–10) | Nv. 10 |
| :--- | :--- | :--- | :--- |
| `affinity_fire` Afinidade de Fogo | Queimadura: 3s de DoT = 30% do dano do golpe | +8% DoT | Inimigo que morre queimando explode (raio de 60px) |
| `affinity_water` Afinidade de Água | Fluxo Vital: regenera 0,5 HP/s, −8% recarga da esquiva | +0,25 HP/s, −2% esquiva | Esquiva deixa poça que cura 2 HP/s por 3s |
| `affinity_earth` Afinidade de Terra | Pele de Rocha: −8% dano recebido e escudo de 20 a cada 20s | +1,5% de redução, +5 de escudo | Escudo que quebra empurra os inimigos |
| `affinity_lightning` Afinidade de Raio | Sobrecarga: +8% vel. de ataque, 5% de chance de atordoar por 0,5s | +2% vel., +1% chance | Atordoamento salta para 1 alvo próximo |
| `affinity_wind` Afinidade de Vento | Corte Aéreo: +6% movimento, +8% alcance, +1 perfuração | +1,5% mov., +3% alcance (perfuração +1 no Nv. 5) | Projéteis ganham +1 ricochete |

## 2. Catálogo de Jutsus — Escolas Neutras

Neutro quer dizer sem elemento. Estes jutsus ficam disponíveis desde o tier indicado, para qualquer build.

| ID | Nome | Escola | Tier | Comportamento (Nv. 1) | Marco I (Nv. 5) | Forma Final (Nv. 10) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `kunai` | Kunai Veloz | Armamento | Base | Auto-mira, 1 kunai a cada 0,7s | +1 perfuração em todas | **Tempestade de Aço**: leque de 8 kunais a cada 3º disparo | Existe (Nv. máx. 6 → 10) |
| `taijutsu_kick` | Chute Furacão | Taijutsu | Aprendiz | Onda curta, dano alto e knockback | Segunda onda atrasada em 0,3s | **Furacão Duplo**: ondas em 360° que atordoam por 0,4s | Existe (Nv. máx. 5 → 10) |
| `genjutsu_aura` | Domínio da Névoa | Genjutsu | Aprendiz | Aura com DoT e lentidão | Inimigos lentos recebem +15% dano | **Névoa Absoluta**: inimigos na aura perdem o alvo por 1s a cada 4s | Existe (Nv. máx. 5 → 10) |
| `ninjutsu_fireball` | Bola de Fogo | Ninjutsu (tag Fogo) | Aprendiz | Projétil que explode em área | Explosão deixa chão em chamas por 2s | **Grande Bola de Fogo**: 3 projéteis em leque | Existe *(ver D3)* |
| `ninjutsu_lightning` | Raio em Cadeia | Ninjutsu (tag Raio) | Aprendiz | Relâmpago que salta entre inimigos | +2 saltos e o dano não cai por salto | **Rede Elétrica**: o último alvo dispara uma nova cadeia | Existe *(ver D3)* |
| `armament_shuriken` | Shuriken Orbital | Armamento | Aprendiz | 2 shurikens orbitam o shinobi | +1 shuriken e órbita maior | **Anel de Lâminas**: 6 shurikens que às vezes se soltam como projéteis | Novo |
| `taijutsu_dash` | Investida do Tigre | Taijutsu | Genin | Dash automático em direção ao grupo mais denso, com dano na linha | Dash deixa onda de impacto no fim | **Presas Gêmeas**: dois dashes seguidos em X | Novo |
| `genjutsu_mirror` | Ilusão de Espelho | Genjutsu | Genin | A cada 6s, 3 inimigos ficam confusos por 2s e atacam outros inimigos | +2 alvos | **Salão de Espelhos**: confusão em área de 200px | Novo |
| `taijutsu_hundred` | Cem Punhos | Taijutsu | Chunin | Rajada de socos em cone curto (10 hits) | Último hit atordoa por 0,5s | **Mil Punhos**: cone em 360° e dobro de hits | Novo |
| `genjutsu_dread` | Selo do Pavor | Genjutsu | Chunin | Pulso faz inimigos fugirem por 1,5s; inimigos em fuga recebem +25% dano | Pulso aplica lentidão ao fim da fuga | **Pesadelo**: inimigos em fuga sofrem DoT | Novo |
| `taijutsu_meteor_heel` | Calcanhar Meteoro | Taijutsu | Anbu | Salto e queda com dano massivo em área (recarga de 8s) | Queda gera 4 ondas de choque | **Impacto Celeste**: cratera que atordoa por 1s | Novo |
| `genjutsu_pale_moon` | Lua Ilusória | Genjutsu | Anbu | Área de 260px congela inimigos no tempo por 2s (recarga de 14s) | Dano acumulado no congelamento explode ao fim (+30%) | **Eclipse**: atinge a tela inteira e dura 3s | Novo |

## 3. Catálogo de Jutsus — Elementais (Genin, Chunin, Anbu)

Um jutsu elemental só entra no pool depois que o elemento é escolhido. Os do tier **Genin** entram assim que o elemento é escolhido, os do **Chunin** a partir do Lvl 15 e os do **Anbu** a partir do Lvl 45. Todo jutsu elemental aplica a passiva do seu elemento.

### 3.1 Fogo

| ID | Nome | Tier | Comportamento (Nv. 1) | Marco I (Nv. 5) | Forma Final (Nv. 10) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `fire_ember_trail` | Rastro de Brasas | Genin | Shinobi deixa trilha de fogo por 2,5s | Trilha dura 4s | **Caminho Infernal**: a trilha explode ao expirar |
| `fire_flame_fan` | Leque de Chamas | Genin | Cone frontal de chamas a cada 2,5s | Cone mais largo e com +1 tick de dano | **Leque Duplo**: cone frontal e traseiro |
| `fire_flame_serpent` | Serpente de Chamas | Chunin | Projétil que serpenteia e atravessa tudo | Serpente persegue o alvo mais forte | **Serpentes Gêmeas** entrelaçadas |
| `fire_ember_rain` | Chuva de Brasas | Chunin | 6 brasas caem em pontos aleatórios perto do jogador | Brasas miram elites primeiro | **Chuva de Meteoros**: 12 brasas maiores |
| `fire_solar_crown` | Coroa Solar | Anbu | Anel de fogo que expande até 400px (recarga de 10s) | Anel volta para o centro (dano duplo) | **Sol Nascente**: núcleo persistente de 4s |

### 3.2 Água

| ID | Nome | Tier | Comportamento (Nv. 1) | Marco I (Nv. 5) | Forma Final (Nv. 10) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `water_jet` | Jato d'Água | Genin | Feixe curto que empurra e causa dano | Feixe atravessa e aplica lentidão | **Jato de Alta Pressão**: feixe longo e giratório |
| `water_bubbles` | Bolhas Protetoras | Genin | 3 bolhas orbitais que bloqueiam projéteis e estouram em dano | Bolhas regeneram 2x mais rápido | **Cúpula de Bolhas**: escudo que absorve 1 golpe a cada 6s |
| `water_tidal_wave` | Maremoto | Chunin | Onda larga na direção do movimento | Onda deixa poças de lentidão | **Tsunami**: 3 ondas em sequência |
| `water_prison` | Prisão d'Água | Chunin | Prende a elite/chefe mais próximo por 1,5s | Dano contínuo dentro da prisão | **Prisão Dupla**: 2 alvos e duração de 2,5s |
| `water_leviathan` | Leviatã das Marés | Anbu | Criatura de água atravessa a tela em linha reta (recarga de 12s) | Leviatã faz uma curva e volta | **Maré Viva**: deixa a arena alagada por 5s (lentidão global) |

### 3.3 Terra

| ID | Nome | Tier | Comportamento (Nv. 1) | Marco I (Nv. 5) | Forma Final (Nv. 10) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `earth_spikes` | Espinhos de Pedra | Genin | Estacas brotam sob 3 inimigos | Estacas ficam no chão como obstáculo por 2s | **Campo de Lanças**: anel de estacas ao redor |
| `earth_wall` | Muralha de Rocha | Genin | Ergue um muro que bloqueia inimigos por 3s | Muro em formato de "U" | **Fortaleza**: anel completo que explode ao cair |
| `earth_tremor` | Tremor | Chunin | Onda sísmica circular que atordoa por 0,3s | Atordoamento de 0,6s | **Terremoto**: 3 pulsos seguidos |
| `earth_golem_fist` | Punho do Golem | Chunin | Punho gigante esmaga a área mais densa | +1 punho | **Golem Desperto**: golem temporário por 6s |
| `earth_avalanche` | Avalanche da Montanha | Anbu | Rochas rolam da borda da tela até o jogador (recarga de 12s) | Rochas se fragmentam ao bater | **Deslizamento**: avalanche nas 4 direções |

### 3.4 Raio

| ID | Nome | Tier | Comportamento (Nv. 1) | Marco I (Nv. 5) | Forma Final (Nv. 10) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `lightning_spear` | Lança Trovejante | Genin | Linha perfurante instantânea no alvo mais distante | Lança deixa rastro elétrico | **Lança Celeste**: 3 lanças em leque |
| `lightning_static_field` | Campo Estático | Genin | Área ao redor que dá dano por tick e lentidão leve | Chance de atordoar por tick | **Gaiola de Raios**: o campo prende inimigos na borda |
| `lightning_claw` | Garra Relâmpago | Chunin | Dash elétrico curto que atravessa inimigos | Recarga reseta a cada abate | **Fúria Relâmpago**: 3 dashes encadeados |
| `lightning_thunder_drum` | Tambor do Trovão | Chunin | Raios caem do céu em 4 inimigos aleatórios | Raios miram elites | **Tempestade Ressoante**: 10 raios |
| `lightning_judgment` | Julgamento do Trovão | Anbu | Pilar de raio massivo no maior grupo (recarga de 10s) | Pilar persiste por 2s | **Céu Partido**: 5 pilares |

### 3.5 Vento

| ID | Nome | Tier | Comportamento (Nv. 1) | Marco I (Nv. 5) | Forma Final (Nv. 10) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `wind_blades` | Lâminas de Vento | Genin | 2 crescentes cortantes perfurantes | Crescentes voltam como bumerangue | **Ciclone de Lâminas**: 8 crescentes em 360° |
| `wind_gust` | Rajada | Genin | Cone que empurra forte e causa dano leve | Empurrão causa dano de colisão | **Vendaval**: rajada contínua de 2s |
| `wind_wandering_tornado` | Tornado Errante | Chunin | Tornado que vaga pela arena puxando inimigos | +1 tornado | **Tornado Colossal**: tamanho dobrado |
| `wind_vacuum_sphere` | Esfera de Vácuo | Chunin | Esfera puxa inimigos e corta | Esfera explode ao fim | **Implosão**: 3 esferas orbitais |
| `wind_thousand_cuts` | Mil Cortes do Céu | Anbu | Centenas de cortes na tela por 1,5s (recarga de 14s) | Duração de 2,5s | **Céu Cortante**: cortes aplicam sangramento |

## 4. Fusões

### 4.1 Fusões Duplas (Jounin — Lvl 25)

**Requisito do card de fusão:** 2º elemento escolhido **e** pelo menos 1 jutsu de cada elemento da combinação no **Nv. ≥ 5**.

**Regra de slot (proposta, decisão D4):** a fusão **ocupa um slot novo** de jutsu e os jutsus de origem continuam na build. O 5º slot do Jounin existe para isso. A fusão começa no Nv. 1 e soma +10% de dano para cada jutsu de origem no Nv. 10.

| ID | Fusão | Elementos | Comportamento (Nv. 1, do GDD) | Forma Final (Nv. 10) |
| :--- | :--- | :--- | :--- | :--- |
| `fusion_wood` | Madeira | Água + Terra | Raízes prendem (1s) e troncos esmagam hordas | **Floresta Viva**: árvore central que dispara raízes continuamente |
| `fusion_ice` | Gelo | Água + Vento | Estilhaços perfurantes com lentidão forte | **Espelhos de Cristal**: congela por 1s e o estilhaço ricocheteia |
| `fusion_storm` | Tempestade | Água + Raio | Feixes teleguiados em área | **Dilúvio Elétrico**: chuva que eletrifica poças |
| `fusion_steam` | Vapor | Água + Fogo | Nuvem escaldante persistente | **Caldeira**: nuvem segue o jogador e cresce com abates |
| `fusion_lava` | Lava | Fogo + Terra | Poças de magma de dano alto | **Rio de Magma**: poças conectadas em linha |
| `fusion_scorch` | Calor Abrasador | Fogo + Vento | Esferas incandescentes orbitais/disparadas | **Sóis Gêmeos**: 2 esferas grandes de explosão em cadeia |
| `fusion_plasma` | Plasma | Fogo + Raio | Disparo incendiário que atravessa linhas | **Canhão de Plasma**: feixe contínuo de 1,5s |
| `fusion_magnetism` | Magnetismo | Terra + Vento | Vórtice que puxa e detona | **Singularidade**: puxa a tela inteira por 1s |
| `fusion_blast` | Explosão | Terra + Raio | Ondas sísmicas com detonação em cadeia | **Reação em Cadeia**: cada morte detona de novo |
| `fusion_electric_typhoon` | Tufão Elétrico | Vento + Raio | Tornados eletrificados varrendo a arena | **Olho do Tufão**: tornado gigante centrado no jogador |

### 4.2 Fusões Triplas (Kage — Lvl 80)

**Requisito:** Kage (**Lvl 80**), 3º elemento descoberto automaticamente, uma Fusão Dupla no **Nv. ≥ 5** e um jutsu do 3º elemento no **Nv. ≥ 5**. Fica no 7º slot exclusivo do Kage. Só pode existir **1 Fusão Tripla por run**.

As 4 primeiras linhas vêm do GDD. As outras 6 são nomes **propostos** nesta spec.

| ID | Técnica | Elementos | Comportamento |
| :--- | :--- | :--- | :--- |
| `triple_dust` | **Poeira (Partícula)** | Fogo + Terra + Vento | Prisma geométrico de desintegração; altíssimo dano em área |
| `triple_glacial_cyclone` | Ciclone Glacial | Água + Vento + Raio | Ciclone que congela e eletrifica tudo que puxa |
| `triple_tectonic_eruption` | Erupção Tectônica | Fogo + Água + Terra | O chão racha e jorra vapor e magma em linhas radiais |
| `triple_seismic_meteor` | Meteoro Sísmico | Fogo + Terra + Raio | Meteoro carregado que cai com onda de choque elétrica |
| `triple_phoenix_bolt` | Fênix Relâmpago *(proposta)* | Fogo + Vento + Raio | Ave de plasma atravessa a arena em zigue-zague |
| `triple_boiling_tempest` | Tempestade Fervente *(proposta)* | Fogo + Água + Raio | Nuvem de vapor que descarrega raios contínuos |
| `triple_scalding_mist` | Névoa Escaldante *(proposta)* | Fogo + Água + Vento | Furacão de vapor que derrete e espalha queimadura |
| `triple_frozen_forest` | Floresta Glacial *(proposta)* | Água + Terra + Vento | Árvores de gelo brotam e estilhaçam em cadeia |
| `triple_storm_swamp` | Pântano Tempestuoso *(proposta)* | Água + Terra + Raio | Pântano eletrificado que prende e paralisa |
| `triple_iron_tempest` | Tempestade de Ferro *(proposta)* | Terra + Vento + Raio | Fragmentos metálicos magnetizados orbitam e são lançados |

## 5. Habilidades Especiais

Ocupam slot de jutsu e seguem a regra de compromisso.

| ID | Nome | Tier | Comportamento (Nv. 1) | Marco I (Nv. 5) | Forma Final (Nv. 10) | Variações elementais (a partir do Jounin) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `special_shadow_clone` | Clone das Sombras | Genin | 1 clone por 8s que copia a Kunai com 40% do dano | 2 clones | **Legião**: 4 clones, que copiam também 1 jutsu aleatório | Fogo: explode ao sumir. Raio: paralisa por 0,6s ao sumir. Água: deixa área de lentidão. Terra: provoca inimigos (taunt). Vento: dash cortante ao surgir |
| `special_substitution` | Substituição com Selo Explosivo | Genin | A esquiva deixa um tronco que atrai inimigos por 1,2s e explode | Raio da explosão +40% | **Armadilha Perfeita**: 2 troncos e a recarga da esquiva cai 25% | Sem variação (aplica a passiva elemental na explosão) |

Na build, a variação elemental do clone é um **card de evolução extra** ("Clone de Fogo" etc.), que só aparece quando o Clone está no Nv. ≥ 5 e o jogador tem aquele elemento. Ele não ocupa slot e permite só 1 variação por run.

## 6. Invocações e Modo Sábio

Os pactos vêm dos [Cards Especiais](cards-especiais.md). Ocupam o **Slot de Pacto** (1 por run; decisão D5) e evoluem pelos cards normais de level-up até o Nv. 10.

### 6.1 Energia Natural

> **Estado na `main`:** o Modo Sábio é o bônus permanente do Pacto do Sapo ou da Serpente no Nv. 10. O medidor abaixo, a tecla `E` e o Pacto do Falcão ainda não existem (ver [roadmap](../roadmap.md)).

- **Medidor de Energia Natural** de 0 a 100, que só existe com o pacto no Nv. 10.
- Enche **+20/s parado** e +5/s andando sem ter levado dano nos últimos 3s. Esvazia 10 ao levar dano.
- Cheio: ativa o **Modo Sábio** por 15s, depois recarrega por 30s. Ativa automaticamente, ou manualmente na tecla `E` *(decisão D6)*.

### 6.2 Pactos

| ID | Pacto | Comportamento (Nv. 1–9) | Marco I (Nv. 5) | Modo Sábio (Nv. 10) |
| :--- | :--- | :--- | :--- | :--- |
| `summon_toad` | Pacto do Sapo | Sapo que salta no maior grupo a cada 7s (dano de queda + língua que puxa) | Sapo dispara jato d'água de óleo (lentidão) | **Modo Sábio do Pântano**: +40% dano, +50% área de ataques físicos, regenera 2% HP/s |
| `summon_serpent` | Pacto da Serpente | Serpente que persegue e envenena (DoT acumulável) | Veneno acumula até 5x | **Modo Sábio da Serpente**: +30% movimento, todos os ataques envenenam, imunidade a lentidão |
| `summon_falcon` | Pacto do Falcão | Falcão que mergulha em elites e as marca (+20% dano recebido) | 2 mergulhos seguidos | **Modo Sábio do Céu**: +40% alcance, +25% chance de crítico, projéteis teleguiados |

## 7. Ultimate (Golpe Carregado)

É separada do Modo Sábio, como diz o GDD. Todo shinobi tem uma Ultimate desde o Lvl 1, e ela não ocupa slot.

- **Carga:** de 0 a 100. +1 por abate, +8 por elite, +25 por chefe e +1 a cada 200 de dano causado. Não carrega durante o Modo Sábio.
- **Ativação:** tecla `R` quando a barra atingir 100%. O jogador fica invulnerável por **1,4 s** a partir do início da conjuração (`GameScene.tryUltimate`). Não há botão de toque para a Ultimate.
- **Efeito:** definido pelo **elemento principal**, que é o elemento com mais níveis somados (desempate: o escolhido primeiro).

| Elemento principal | Ultimate | Efeito |
| :--- | :--- | :--- |
| Nenhum (Aprendiz) | **Tempestade de Kunais** | 60 kunais em espiral |
| Fogo | **Inferno do Dragão Rubro** | Dragão de fogo que circula a tela por 3s |
| Água | **Maré do Abismo** | Onda que cobre a tela, com dano alto e reset de HP do escudo/regeneração |
| Terra | **Queda da Montanha** | Montanha cai no centro e atordoa a tela por 1,5s |
| Raio | **Mil Trovões** | Raio em todos os inimigos visíveis |
| Vento | **Lâmina do Horizonte** | Corte horizontal que atravessa o mapa inteiro |
| Fusão Dupla Nv. 10 | Versão fundida da Ultimate (+50% dano e visual da fusão) | — |
| Fusão Tripla Nv. 10 | **Ultimate Suprema** (+80% dano, cor dourada), com prioridade sobre a fundida | — |

## 8. Modelo de Dados Sugerido

Este é um esboço para orientar a implementação. Ele **não** substitui as decisões da sessão que implementa a Fase 2 no PR #1.

```ts
type CardKind = 'weapon' | 'jutsu' | 'passive' | 'buff' | 'affinity' | 'pact' | 'reserve';
type Element = 'fire' | 'water' | 'earth' | 'lightning' | 'wind';
type Rank = 'aprendiz' | 'genin' | 'chunin' | 'jounin' | 'anbu' | 'kage';

interface CardDefinition {
  id: string;
  name: string;
  kind: CardKind;
  school?: 'armamento' | 'taijutsu' | 'genjutsu' | 'ninjutsu' | 'especial' | 'fusao';
  elements?: Element[];      // 1 = elemental, 2 = fusão dupla, 3 = fusão tripla
  minRank: Rank;
  maxLevel: 10;
  requires?: { cardId: string; minLevel: number }[];  // ex.: fusões
  specialOnly?: boolean;     // só aparece via Cards Especiais
  describe: (nextLevel: number) => string;
}
```

## 9. Decisões em Aberto

| # | Pergunta | Recomendação |
| :--- | :--- | :--- |
| D1 | As passivas têm slots próprios ou dividem o "Limite de Jutsus"? | Slots próprios (tabela §1.2). Dividir com 1 slot no Aprendiz trava o começo da run. |
| D2 | O jogador escolhe ou pode adiar o 1º elemento (janela Lvl 8–10)? | **Resolvida na `main`:** substituída pela descoberta natural automática (sorteio seedado por run) exatamente nos níveis 8 (Genin), 25 (Jounin) e 80 (Kage), sem modal de escolha. |
| D3 | Bola de Fogo e Raio em Cadeia (MVP) continuam neutros no Aprendiz? | Continuam no Aprendiz com *tag* de elemento. Se o jogador escolhe esse elemento, eles ganham a passiva. |
| D4 | A fusão ocupa slot novo ou consome os jutsus de origem? | Ocupa slot novo, mais simples e coerente com o compromisso. |
| D5 | O pacto de invocação ocupa slot de jutsu? | Não: tem Slot de Pacto próprio (1 por run), porque vem de evento raro. |
| D6 | O Modo Sábio ativa sozinho ou manualmente? | Automático no mobile e opcional no desktop (configuração). |
| D7 | Valores dos slots Anbu/Kage ("6*", "6–7*") | Anbu 6, Kage 6 + 1 slot exclusivo da Fusão Tripla. |
| D8 | Duração alvo da run para alcançar Kage (**Lvl 80**) | Ver backlog SS-140: na curva `xpForLevel` atual (`src/game/upgrades.ts`), o Lvl 80 exige ~126 mil de XP acumulado (e o Lvl 25, ~10,2 mil); calibrado para run longa mantendo o 3º elemento exclusivo de Kage. |
