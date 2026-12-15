# Shinobi Survivors

Jogo *survivor-like* (*bullet heaven*) de temática shinobi 100% original para navegador, feito com TypeScript, Phaser 3 e Vite, com testes em Vitest.

## Estado atual

**MVP web jogável de sobrevivência por recorde**, recomendado para desktop com teclado. Roadmap completo, com histórico do ciclo, prioridades e critérios: [`docs/roadmap.md`](docs/roadmap.md).

| ✅ Pronto na `main` | ⏳ Ainda falta fazer |
| --- | --- |
| Loop completo: título → arena → sobrevivência → game over → recorde/reinício | **Controles de toque para esquiva e Ultimate** (hoje só joystick e cards aceitam toque) |
| Teclado: mover, esquiva, Ultimate, cards `1`–`3` | **Pausa por `Esc`** e `favicon.ico` |
| 6 patentes até Kage (Nv. 80), descoberta elemental automática, 10 Fusões Duplas e 10 Triplas | **Áudio** (trilha e efeitos sonoros): não há nenhum |
| Conjuração, status, passivas temporárias e Ultimate (neutra, elemental, fundida e Suprema) | **Vila Shinobi / meta-progressão** (Fase 7, aguardando design) e mais arenas (há 1) |
| 7 arquétipos de inimigos, 10 tiers de dificuldade e orçamento de spawn | **Bestas de Caudas e Lobo inimigo**: só assets, sem gameplay |
| 2 chefes com 4 ataques cada, 5 eventos dinâmicos e 8 Cards Especiais | **Arte**: idles lateral/costas e hit/death do herói; folhas `_full` de Kunoichi/Samurai/Lobo; Hit/Death e direções dos inimigos; VFX de inimigos |
| Arte 2D HD com 7 folhas `_full` ligadas ao jogo; câmera de mundo responsiva | **QA real**: FPS em GPU dedicada e celular, run natural até Kage, 9 Fusões Triplas restantes, geometria dos ataques dos chefes |
| Recordes locais, `?seed=`, `?debug=1`, CI (typecheck, testes e build) | **Publicação**: deploy permanente, PWA, Capacitor (Android/iOS) e Supabase (login, ranking, save na nuvem) |
| | **Débito técnico**: modularizar `GameScene.ts` (~5,7 mil linhas), dividir o bundle (~1,67 MB / 391 kB gzip), atualizar dependências de teste |

## Controles

- **Mover:** `WASD`, setas ou arraste na tela para usar o joystick virtual.
- **Esquivar com uma bomba de fumaça:** `Espaço` (ou `Shift`).
- **Ativar Ultimate carregada:** tecla `R` quando a barra atingir 100% (indicadores compactos de recarga ficam no canto inferior direito).
- **Escolher um card de melhoria ou especial:** clique ou toque no card, ou use `1` a `3` conforme as opções exibidas.
- **Recusar um Pergaminho Selado:** botão **Recusar** ou tecla `R` na tela de Cards Especiais.

No toque, só o joystick e os cards funcionam: esquiva e Ultimate exigem teclado. Não há tecla de pausa.

## Sobrevivência, Conjuração e Dificuldade Progressiva

Cada partida começa com a **Kunai Veloz**, que mira e dispara automaticamente. Ao fim da partida, os recordes de tempo, abates e nível, além do total de partidas, são salvos no `localStorage` do navegador sob a chave `shinobi_survivors_save_v1` (exceto no modo de depuração).

- **Sistema de conjuração (`src/game/casting.ts`):** habilidades possuem tempos separados de **conjuração**, **cooldown** e **recuperação**, com arco visual de selo ao redor do shinobi e interrupções seletivas (esquiva, controle e dano interrompem apenas habilidades vulneráveis; Ultimate e ataques básicos sob dano leve são protegidos). O card passivo **Selos Rápidos** reduz o tempo de conjuração com piso mínimo (nunca instantâneo e sem alterar cooldown).
- **Dificuldade progressiva (`src/game/difficulty.ts`):** 10 tiers no HUD (`DIF 1 • Patrulha` → `DIF 10 • Apocalipse`) escalam vida, dano, velocidade, defesa, orçamento de onda e densidade de inimigos.

## Patentes, Descoberta Elemental, Passivas Temporárias e Fusões

O nível do personagem determina a patente e o limite de slots de jutsus. Em **Genin**, **Jounin** e **Kage**, o shinobi realiza uma **descoberta natural automática de afinidade elemental** (sorteio determinístico seedado por run entre os 5 elementos básicos: **Fogo**, **Água**, **Terra**, **Raio** e **Vento** — sem escolha livre).

| Patente | Nível do personagem | Espaços para jutsus | Descoberta elemental |
| --- | ---: | ---: | --- |
| Aprendiz | 1 | 1 | — |
| Genin | 8 | 2 | 1º elemento (automático) |
| Chunin | 15 | 4 | — |
| Jounin | 25 | 5 | 2º elemento + Fusões Duplas |
| Anbu | 45 | 6 | Técnicas Anbu + bônus em Fusões Duplas |
| Kage | 80 | 7 (7º exclusivo para Fusão Tripla) | 3º elemento + Fusão Tripla (máx. 1 por run) |

### Status Centralizados e Passivas Temporárias (`src/game/status.ts` e `src/game/passives.ts`)

As passivas elementais e de escola são **ativadas temporariamente ao usar habilidades compatíveis** (com teto de acúmulos, renovação controlada e resistências/imunidades para chefes). Habilidades de fusão disparam simultaneamente as passivas dos elementos de origem sem liberar um 3º elemento antecipado.

| Origem | Passiva temporária | Jutsu inicial |
| --- | --- | --- |
| **Fogo** | **Queimadura** — DoT empilhável nos inimigos atingidos | Bola de Fogo |
| **Água** | **Fluxo Vital** — regeneração temporária de HP | Onda Torrencial |
| **Terra** | **Pele de Rocha** — redução temporária de dano recebido | Estacas de Rocha |
| **Raio** | **Eletrificação** — propagação elétrica limitada entre inimigos próximos | Raio em Cadeia |
| **Vento** | **Mobilidade Aérea** — bônus temporário de velocidade e esquiva | Lâmina de Vento |
| **Gelo** *(fusão Água + Vento)* | **Congelamento** — lentidão empilhável com chance de congelar (não é 6º elemento) | Fusão: Gelo |
| **Genjutsu** *(escola)* | **Confusão** — desorienta temporariamente inimigos comuns | Domínio da Névoa |
| **Taijutsu** *(escola)* | **Guarda Física** — resistência física temporária | Chute Furacão |

Sem exigir elemento, **Chute Furacão**, **Domínio da Névoa** e **Clone das Sombras** (que dispara shurikens giratórios) compõem as escolas neutras. **Corpo de Aço**, **Passo das Sombras**, **Ímã de Chakra** e **Selos Rápidos** não ocupam espaços de jutsu. O nível de cada card vai até **10**.

## Inimigos, Introdução Gradual, Orçamento de Spawn e Chefes

- **4 novos arquétipos + shinobis básicos (`src/game/enemies.ts`):** além de Ronin, Kunoichi e Samurai, o jogo conta com **Arqueiro Shinobi** (mantém distância ideal e dispara flechas telegrafadas), **Monge de Pedra** (tanque lento com impacto curto telegrafado), **Espectro** (emboscada com fase/teleporte curto) e **Corvo Espião** (aplica marca temporária no jogador que acelera inimigos próximos), integrados com spritesheets Anime 2D HD `_full` e fallback seguro.
- **Introdução gradual em 6 etapas e orçamento de spawn (`src/game/spawner.ts`):** os arquétipos se tornam **elegíveis** progressivamente (`0s` Shinobis básicos → `45s` Arqueiro → `90s` Monge → `135s` Espectro → `180s` Corvo → `225s` formações combinadas; a estreia depende do orçamento da onda, não é forçada no segundo exato), respeitando custos configuráveis por arquétipo e tetos simultâneos/por onda para evitar spam injusto.
- **Chefes em 4 etapas (`src/game/bosses.ts`):** **Oni Samurai** e **Mestre do Genjutsu** possuem 4 ataques especiais cada seguindo o ciclo **Preparação → Aviso visual (telegraph) → Execução → Recuperação com janela de vulnerabilidade** (`+30%` a `+40%` de dano recebido). Um chefe surge a cada 60 s, alternando entre os dois.

## Eventos Dinâmicos e Cards Especiais

Durante a partida, cinco eventos propõem objetivos com tempo limitado: **Círculo de Abates**, **Pilares de Selo**, **Captura do Cão Ninja**, **Gato da Vovó Kunoichi** e **Renegado de Capa Escura**. Concluir um evento derruba um **Pergaminho Selado** com até três **Cards Especiais** (ou recusa para recuperar até 30 HP):

- **Especial:** Tronco Explosivo (deixa um tronco com selo explosivo ao esquivar).
- **Invocações:** Pacto do Sapo e Pacto da Serpente (ativam o **Modo Sábio** no nível 10).
- **Jutsus Proibidos:** Portões Internos e Selo do Ceifador.
- **Poderes Oculares:** Olho Carmesim, Olho da Névoa e Olho Astral (elegíveis por condições raras na run, com chance progressiva de 14% até 35%).

## Como rodar localmente

```bash
npm ci
npm run dev
```

Abra [`http://localhost:5173`](http://localhost:5173). A CI usa Node.js 20.

### Parâmetros de URL

- [`?seed=123`](http://localhost:5173/?seed=123) fixa a semente do gerador usado em sorteios (descoberta elemental, eventos, cards e ondas).
- [`?debug=1`](http://localhost:5173/?debug=1) habilita atalhos de depuração: `L` (+1 nível), `E` (evento), `I` (invulnerabilidade), `U` (carrega Ultimate), `F` (prepara Jounin + Fusão Dupla), `K` (prepara Kage Nv. 80 + Fusão Tripla), `B` (invoca Chefe) e `N` (invoca Arqueiro, Monge, Espectro e Corvo). Partidas nesse modo não gravam recordes.

## Testes, build e CI

```bash
npm run typecheck
npm test
npm run build
```

O build é gerado em `dist/`. Para servi-lo localmente, execute `npm run preview` e abra [`http://localhost:4173`](http://localhost:4173).

O [workflow de CI](.github/workflows/ci.yml) executa `npm ci`, checagem de tipos, testes Vitest e build em pull requests e pushes para `main`.

## Documentação

- [Especificações em `docs/spec/`](docs/spec/README.md): [catálogo de jutsus](docs/spec/catalogo-jutsus.md), [eventos dinâmicos](docs/spec/eventos-dinamicos.md) e [Cards Especiais](docs/spec/cards-especiais.md).
- [Roadmap e encerramento do ciclo](docs/roadmap.md): o que está pronto, o que falta e prioridades.
- [GDD de Patentes e Elementos](docs/gdd-patentes-elementos.md), [Direção de Arte](docs/art-direction.md), [Animações de Inimigos](docs/art-enemies.md), [Backlog](docs/backlog.md) e [ADR da stack inicial](docs/adr/0001-stack-inicial.md).
