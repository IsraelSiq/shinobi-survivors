# Shinobi Survivors

Jogo *survivor-like* (*bullet heaven*) de temática shinobi para navegador, feito com TypeScript, Phaser 3 e Vite, com testes em Vitest.

## Controles

- **Mover:** `WASD`, setas ou arraste na tela para usar o joystick virtual (toque ou mouse).
- **Esquivar com uma bomba de fumaça:** `Espaço`, `Shift` ou botão **Esquiva** no canto inferior direito.
- **Escolher um card de melhoria ou especial:** clique ou toque no card, ou use `1` a `3` conforme as opções exibidas.
- **Escolher um elemento:** clique ou toque na opção, ou use `1` a `5` conforme as opções exibidas.
- **Recusar um Pergaminho Selado:** botão **Recusar** ou tecla `R` na tela de Cards Especiais.

## MVP — sobrevivência e combate

Cada partida começa com a **Kunai Veloz**, que mira e dispara automaticamente. Sobreviva a grupos de inimigos e ao Oni Chefe, colete orbes de XP e escolha melhorias ao subir de nível. Ao fim da partida, os recordes de tempo, abates e nível, além do total de partidas, são salvos no `localStorage` do navegador (exceto no modo de depuração).

## Fase 2 — patentes, elementos e jutsus

O nível do personagem determina a patente, que aumenta o número de espaços para equipar jutsus. Em Genin, Jounin e Kage, você escolhe um elemento que ainda não possui.

| Patente | Nível do personagem | Espaços para jutsus | Escolha de elemento |
| --- | ---: | ---: | --- |
| Aprendiz | 1 | 1 | — |
| Genin | 8 | 2 | Sim |
| Chunin | 15 | 4 | — |
| Jounin | 25 | 5 | Sim |
| Anbu | 45 | 6 | — |
| Kage | 60 | 7 | Sim |

Cada elemento concede um efeito passivo e permite que seu jutsu apareça entre as opções de melhoria, sujeito à disponibilidade de espaço:

| Elemento | Passiva | Jutsu |
| --- | --- | --- |
| Fogo | **Queimadura** — dano contínuo em inimigos incendiados | Bola de Fogo |
| Água | **Fluxo Vital** — regeneração de HP e recarga mais rápida da esquiva | Onda Torrencial |
| Terra | **Pele de Rocha** — redução de dano recebido e escudo recarregável | Estacas de Rocha |
| Raio | **Sobrecarga** — recarga mais rápida dos jutsus e chance de atordoar | Raio em Cadeia |
| Vento | **Corte Aéreo** — mais velocidade, alcance e perfuração da kunai | Lâmina de Vento |

Sem exigir elemento, **Chute Furacão** empurra inimigos próximos, **Domínio da Névoa** causa dano e lentidão em uma aura, e **Clone das Sombras** dispara kunais extras. **Corpo de Aço** aumenta o HP máximo, **Passo das Sombras** melhora a velocidade e a recarga da esquiva, e **Ímã de Chakra** amplia o raio de coleta de XP. Essas três passivas e a Kunai Veloz não ocupam espaços de jutsu. O nível de um card é separado do nível do personagem e tem limite de 10.

## Fase 3 — eventos dinâmicos e Cards Especiais

Durante a partida, cinco tipos de evento propõem objetivos com tempo limitado:

| Evento | Objetivo |
| --- | --- |
| Círculo de Abates | Derrotar 10 inimigos dentro do círculo. |
| Pilares de Selo | Destruir os três pilares. |
| Captura do Cão Ninja | Alcançar o cão em fuga. |
| Gato da Vovó Kunoichi | Alcançar o gato em fuga. |
| Renegado de Capa Escura | Derrotar o renegado. |

Concluir um evento deixa um **Pergaminho Selado** na arena. Ao coletá-lo, você pode escolher um de até três **Cards Especiais**, quando houver opções disponíveis, ou recusar o pergaminho para recuperar até 30 HP. Esses cards não ocupam espaços de jutsu. O primeiro nível de cada card especial só pode ser obtido pelo pergaminho; depois, a habilidade também pode aparecer nas melhorias ao subir de nível.

- **Especial:** Tronco Explosivo, que deixa um tronco com selo explosivo ao esquivar.
- **Invocações:** Pacto do Sapo e Pacto da Serpente. Ao chegar ao nível 10 do pacto, o **Modo Sábio** correspondente é ativado.
- **Jutsus Proibidos:** Portões Internos aumenta dano e velocidade ao custo de HP atual; Selo do Ceifador reduz o HP máximo e produz uma onda periódica que pode executar inimigos com pouca vida.
- **Poderes Oculares:** o **Olho Carmesim** torna-se elegível ao sobreviver a um golpe com 25% de HP ou menos; o **Olho da Névoa**, após 25 segundos seguidos sem sofrer dano; e o **Olho Astral**, após concluir dois eventos ou atingir o nível 25. Cumprir a condição não garante o card: a chance de aparecer um ocular elegível no pergaminho começa em 14% e aumenta a cada sorteio ocular sem sucesso, até 35%.

## Como rodar localmente

```bash
npm ci
npm run dev
```

Abra [`http://localhost:5173`](http://localhost:5173). A CI usa Node.js 20.

### Parâmetros de URL

- [`?seed=123`](http://localhost:5173/?seed=123) fixa a semente do gerador usado em sorteios como os de eventos e cards. Isso não torna toda a partida determinística.
- [`?debug=1`](http://localhost:5173/?debug=1) exibe informações de depuração e habilita, durante a partida, `L` para subir um nível, `E` para iniciar um evento (se nenhum estiver ativo) e `I` para alternar a invulnerabilidade. Partidas nesse modo não atualizam os recordes nem o total de partidas.

## Testes, build e CI

Após instalar as dependências com `npm ci`:

```bash
npm run typecheck
npm test
npm run build
```

O build é gerado em `dist/`. Para servi-lo localmente, execute `npm run preview` e abra [`http://localhost:4173`](http://localhost:4173).

O [workflow de CI](.github/workflows/ci.yml) executa a instalação pelo lockfile, a checagem de tipos, os testes Vitest e o build em pull requests e em pushes para `main`.

## Documentação

- [Especificações em `docs/spec/`](docs/spec/README.md): [catálogo de jutsus](docs/spec/catalogo-jutsus.md), [eventos dinâmicos](docs/spec/eventos-dinamicos.md) e [Cards Especiais](docs/spec/cards-especiais.md). As specs também contêm propostas e decisões em aberto; não são uma lista de tudo o que já está implementado.
- [GDD de Patentes e Elementos](docs/gdd-patentes-elementos.md) e [ADR da stack inicial](docs/adr/0001-stack-inicial.md).
