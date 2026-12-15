# GDD — Progressão de Patentes e Fusões Elementais

Sistema de evolução durante a run de **Shinobi Survivors**, mantendo temática shinobi 100% original.

## 1. Escada de Patentes (Ranks) e Limite de Jutsus

O jogador começa apenas com a arma base (**Kunai**) e escolhe novos jutsus nos cards de level-up — **uma vez escolhido, o jutsu permanece na build até o fim da run**. Conforme sobe de patente, o limite de slots aumenta e entram jutsus daquele tier no pool:

| Nível | Patente | Limite de Jutsus | Desbloqueios |
| :--- | :--- | :---: | :--- |
| **1–7** | **Aprendiz** | 1 | Arma base (Kunai) + escolas iniciais (Taijutsu, Genjutsu, Ninjutsu básico) |
| **8–14** | **Genin** | 2 | **Descoberta natural automática** do **1º Elemento** → libera jutsus e passiva temporária do elemento |
| **15–24** | **Chunin** | 4 | Libera jutsus elementais avançados (tier Chunin) |
| **25–44** | **Jounin** | 5 | **Descoberta natural automática** do **2º Elemento** → libera **Fusão Dupla** (disparando as duas passivas temporárias) |
| **45–79** | **Anbu** | 6 | Libera 7 técnicas de elite (Anbu) e potencializa as Fusões Duplas ativas (+25% dano) |
| **80+** | **Kage** | 7 | **Descoberta natural automática** do **3º Elemento** (exclusivo no Nv. 80) → libera **Fusão Tripla** no 7º slot (máx. 1 por run) |

*\*A curva de XP foi calibrada para tornar o Nv. 80 alcançável em run longa, mantendo o 3º elemento estritamente exclusivo de Kage.*

### Regra de Evolução de Cards
- **Teto de evolução:** habilidades ativas, passivas e buffs podem ser evoluídos até o **nível 10** (máximo de 10 cards por habilidade/passiva/buff).

## 2. Os 5 Elementos Base e Passivas Temporárias

As passivas não são bônus passivos permanentes: elas são **ativadas temporariamente ao conjurar habilidades compatíveis**, com limite de acúmulo e resistências de chefes (`src/game/status.ts` e `src/game/passives.ts`). **Gelo** permanece como fusão (**Água + Vento**), nunca como 6º elemento; **Genjutsu** (Confusão em inimigos comuns) e **Taijutsu** (Guarda Física temporária) permanecem como escolas.

| Elemento | Passiva temporária | Efeito em combate |
| :--- | :--- | :--- |
| **Fogo** | **Queimadura** | Inimigos atingidos sofrem dano contínuo (DoT) empilhável até o teto de acúmulos. |
| **Água** | **Fluxo Vital** | Regeneração temporária de HP ativada ao usar habilidades de Água/fusões com Água. |
| **Terra** | **Pele de Rocha** | Redução temporária de dano recebido ao usar habilidades de Terra/fusões com Terra. |
| **Raio** | **Eletrificação** | Marca inimigos atingidos e propaga arcos elétricos limitados a alvos próximos. |
| **Vento** | **Mobilidade Aérea** | Bônus temporário de velocidade de movimento e esquiva ao usar habilidades de Vento. |

## 3. Fusões Duplas (Jounin — Nível 25)

Ao escolher o 2º elemento no nível 25, o jogador pode continuar evoluindo jutsus dos dois elementos separados **ou** desbloquear a fusão correspondente:

| Combinação | Fusão | Comportamento em combate |
| :--- | :--- | :--- |
| **Água + Terra** | **Madeira** | Raízes e troncos brotam do chão, prendendo e esmagando hordas. |
| **Água + Vento** | **Gelo** | Estilhaços/espelhos congelantes com dano perfurante e lentidão forte. |
| **Água + Raio** | **Tempestade** | Feixes e chuva de relâmpagos teleguiados em área. |
| **Água + Fogo** | **Vapor** | Nuvem escaldante ao redor/no mapa que derrete inimigos continuamente. |
| **Fogo + Terra** | **Lava** | Poças de magma persistentes que causam dano alto em quem pisa. |
| **Fogo + Vento** | **Calor Abrasador** | Esferas incandescentes orbitais/disparadas com dano explosivo concentrado. |
| **Fogo + Raio** | **Plasma** | Disparo elétrico incendiário que atravessa linhas de inimigos. |
| **Terra + Vento** | **Magnetismo** | Vórtice que puxa inimigos e projéteis metálicos para o centro e detona. |
| **Terra + Raio** | **Explosão** | Ondas sísmicas explosivas que detonam alvos próximos em cadeia. |
| **Vento + Raio** | **Tufão Elétrico** | Tornados eletrificados que percorrem a arena varrendo inimigos. |

## 4. Fusões Triplas (Kage — Nível 80)

No **nível 80**, ao descobrir automaticamente o 3º elemento, o jogador desbloqueia a **Fusão Tripla** suprema no 7º slot exclusivo (máximo de 1 por run):

- **Fogo + Terra + Vento → Poeira (Partícula):** feixe/zona geométrica de desintegração massiva com altíssimo dano em área.
- **Demais combinações de 3 elementos → Técnica Suprema Kage:** combina os efeitos dos 3 elementos escolhidos (ex: *Água + Vento + Raio → Ciclone Glacial*; *Fogo + Água + Terra → Erupção Tectônica*; *Fogo + Terra + Raio → Meteoro Sísmico*).

## 5. Habilidades Especiais, Invocação, Modo Sábio e Ultimate

- **Clone das Sombras & Variações Elementais:** habilidade escolhível via card (fica na build até o fim). A partir de **Jounin**, pode ser combinada com elementos para criar variações (ex: Clone Explosivo de Fogo, Clone Elétrico que paralisa ao sumir, Clone de Água que cria área de lentidão).
- **Substituição com Selo Explosivo:** habilidade escolhível via card que deixa um tronco com selo explosivo ao esquivar, atraindo e detonando inimigos próximos.
- **Jutsu de Invocação → Modo Sábio (Nível 10):** pactos de invocação (ex: Sapo, Serpente, Falcão) entram como cards de habilidade e evoluem a cada novo card. Ao atingir o **nível máximo (10)**, a invocação libera o **Modo Sábio**, ligado à absorção de **Energia Natural** (com identidade própria de cada criatura).
- **Ultimate (Golpe Carregado):** separada do Modo Sábio; carrega durante o combate (abates/dano) e, ao ativar, dispara um golpe devastador alinhado à build/elemento principal do jogador.

## 6. Eventos Dinâmicos na Run & Cards Especiais

Durante a partida, surgem eventos/missões opcionais no mapa, como:
- Eliminar alvos dentro de um **círculo específico** no mapa;
- Destruir uma quantidade de **pilares/selos** que aparecem na arena;
- Encontrar e capturar/derrotar alvos especiais (ex: **Cão Ninja**, **Gato da Vovó Kunoichi**, **Renegado de Capa Escura**).

### Recompensa: Cards Especiais
Concluir um evento abre a oportunidade de receber **Cards Especiais** (pool raro), que podem incluir:
- **Poderes Oculares:** agem como **habilidades passivas e buffs** evoluíveis pelos cards (até 10 níveis). Para que um poder ocular passe a ter *chance rara* de aparecer (nunca garantido), o jogador precisa cumprir condições específicas na run (ex: sobreviver com HP crítico + derrotar chefe/evento).
- **Jutsus de Invocação:** pactos de criaturas evoluíveis até o Modo Sábio.
- **Jutsus Proibidos:** técnicas raras de altíssimo impacto e risco/recompensa (ex: dano massivo com custo temporário de HP ou recarga longa).

## 7. Combate Avançado: Conjuração, Chefes em 4 Etapas e Orçamento de Spawn

- **Conjuração (`src/game/casting.ts`):** tempos independentes de conjuração, cooldown e recuperação por categoria de habilidade, com interrupções seletivas e card passivo **Selos Rápidos** (piso mínimo, nunca instantâneo).
- **Chefes em 4 etapas (`src/game/bosses.ts`):** **Oni Samurai** e **Mestre do Genjutsu** executam 4 ataques especiais cada no ciclo **Preparação → Telegraph exato → Execução → Recuperação com janela de vulnerabilidade** (`+30%` a `+45%` de dano recebido).
- **Arquétipos e Orçamento de Spawn (`src/game/enemies.ts` e `src/game/spawner.ts`):** 4 novos arquétipos (**Arqueiro Shinobi**, **Monge de Pedra**, **Espectro** e **Corvo Espião**) introduzidos gradualmente em 6 etapas sobre a base de shinobis básicos, com tabela configurável de custos e tetos simultâneos/por onda.

## 8. Meta-progressão — Vila Shinobi *(Em definição)*

Sistema de progressão entre runs (estruturas da vila, desbloqueio de shinobis/armas base e economia de moedas) a ser detalhado em próxima rodada de design.

> **Estado na `main`:** não implementado. Hoje só existem recordes locais (`localStorage`); o design aguarda definição com o Israel. Ver [roadmap](roadmap.md).
