# ADR 0001: Stack Inicial do Shinobi Survivors

- **Status:** Aprovada
- **Data:** 2026-12-13

## Contexto

O projeto é um jogo *survivor-like* (*bullet heaven*) com temática shinobi original, focado primeiro em um MVP jogável no navegador com caminho planejado para Android e iOS.

## Decisão

1. **Linguagem e Engine 2D:** **TypeScript + Phaser 3 + Vite**
   - Entrega rápida de loop 2D, física arcade, câmera, sprites, partículas e áudio no navegador.
   - Tipagem estrita facilita evolução de mecânicas (Taijutsu, Genjutsu, Ninjutsu) e testes unitários da lógica pura com Vitest.
2. **Mobile (Android e iOS):** **Capacitor**
   - Empacota o mesmo build web (`dist/`) para Android e iOS sem reescrever o jogo.
   - O MVP já nasce com joystick virtual touch ao lado dos controles de teclado.
3. **Persistência / Banco de Dados:** **`localStorage` no MVP → Supabase (PostgreSQL) na Fase 2**
   - Fase 1 mantém custo zero e funcionamento 100% offline (recordes, tempo máximo, kills, runs).
   - Fase 2 adiciona autenticação, cloud save e ranking global com Supabase sem acoplar o loop do jogo.

## Estado na `main`

- **Entregue:** TypeScript + Phaser 3 + Vite, testes com Vitest, build estático em `dist/` e recordes em `localStorage`.
- **Ainda não entregue:** Capacitor (Android/iOS), Supabase (autenticação, cloud save, ranking), PWA/offline instalável e áudio. Continuam como direção, não como funcionalidade. O joystick virtual existe, mas esquiva e Ultimate por toque estão pendentes. Ver [roadmap](../roadmap.md).

## Alternativas Consideradas

- **Canvas 2D puro:** menor bundle, mas exige reimplementar câmera, física, grupos/pools e gerenciamento de cenas.
- **Godot 4:** excelente export nativo mobile, porém build web mais pesada (~20–30 MB) e iteração inicial menos direta para web-first.
- **Firebase:** alternativa viável para backend, preterida em favor de PostgreSQL/Supabase pela flexibilidade relacional para rankings e telemetria.
