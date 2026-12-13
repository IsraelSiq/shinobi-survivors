# Shinobi Survivors

Jogo *survivor-like* (*bullet heaven*) com temática **shinobi original** — Web primeiro, com caminho para Android e iOS via Capacitor.

## Stack

- **Engine / Linguagem:** TypeScript + Phaser 3 + Vite
- **Testes:** Vitest
- **Mobile (próxima fase):** Capacitor
- **Persistência:** `localStorage` no MVP → Supabase (PostgreSQL) na Fase 2

Decisões arquiteturais registradas em [`docs/adr/0001-stack-inicial.md`](docs/adr/0001-stack-inicial.md).

## Sistema de Combate (MVP)

- **Arma Base (Armamento):** **Kunai Veloz** com auto-mira e auto-disparo constante.
- **Taijutsu (Força Física):** **Chute Furacão** — onda física de curto alcance com alto dano e *knockback*.
- **Genjutsu (Ilusão / Área):** **Domínio da Névoa** — sem projétil; aura contínua ao redor do shinobi que dá dano e lentidão.
- **Ninjutsu (Projéteis Elementais):** **Bola de Fogo** (explosão em área) e **Raio em Cadeia** (salta entre inimigos).
- **Passivas & Mobilidade:** **Corpo de Aço** (+HP), **Passo das Sombras** (+velocidade e esquiva com bomba de fumaça), **Ímã de Chakra** (+raio de coleta de XP).

## Controles

- **Mover:** `WASD` / `Setas` ou **arraste na tela** (joystick virtual touch/mouse)
- **Esquiva (Bomba de Fumaça):** `Espaço` / `Shift` ou botão **Esquiva** no canto inferior direito
- **Escolher upgrade ao subir de nível:** clique no card ou teclas `1`, `2`, `3`

## Como rodar localmente

```bash
npm install
npm run dev
```

Build e testes:

```bash
npm test
npm run build
```
