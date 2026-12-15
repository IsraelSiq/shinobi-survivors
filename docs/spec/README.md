# Especificação Detalhada — Shinobi Survivors

Esta pasta detalha o [GDD de Patentes e Elementos](../gdd-patentes-elementos.md) em especificações prontas para implementação. O GDD continua sendo a fonte da **visão**; estes documentos são a fonte dos **números, regras e critérios de aceite**. Se houver conflito, vale o GDD e esta spec deve ser corrigida.

| Documento | Conteúdo |
| :--- | :--- |
| [`catalogo-jutsus.md`](catalogo-jutsus.md) | Regras gerais de cards/slots e catálogo completo de jutsus por tier (Aprendiz → Kage), fusões, habilidades especiais, invocações e Ultimates. |
| [`eventos-dinamicos.md`](eventos-dinamicos.md) | Agenda, tipos, regras de sucesso/falha, escala e recompensa dos Eventos Dinâmicos na run. |
| [`cards-especiais.md`](cards-especiais.md) | Pool de Cards Especiais (Poderes Oculares, Invocações, Jutsus Proibidos), raridades, pesos e tabela de condições raras. |
| [`../roadmap.md`](../roadmap.md) | Estado real da `main`: o que está pronto, o que falta, prioridades P0–P3 e divergências entre spec e código. |
| [`../backlog.md`](../backlog.md) | Backlog priorizado em épicos e histórias, com dependências e critérios de aceite. |

## Convenções

- **IDs** em `snake_case` com prefixo da escola/categoria, seguindo `src/game/types.ts` (`ninjutsu_fireball`, `passive_magnet`…). IDs novos propostos aqui são sugestões e podem ser ajustados na implementação, desde que a tabela seja atualizada junto.
- **Números de balanceamento** são valores iniciais para playtest, marcados como *(balancear)* quando o chute é mais incerto.
- **Decisões em aberto** ficam no fim de cada documento, com a opção recomendada. Nada marcado como "em aberto" deve ser implementado como definitivo.
- **Nv.** = nível do card da habilidade (1–10). **Lvl** = nível do personagem na run.
- Temática 100% original: nenhum nome, símbolo ou técnica de obra existente.
