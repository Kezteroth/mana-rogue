# Propuestas de la entrega 5 · pendientes de tu visto bueno

Nada de esto está implementado. Cada propuesta cambia el equilibrio o el guardado, así que espera tu decisión. Al aprobar una, el agente la implementa con sus pruebas siguiendo `docs/PLAN-MEJORAS-UI-5-ENTREGAS.md`.

| # | Propuesta | Impacto en el equilibrio | Guardado | Esfuerzo | Recomendación |
|---|---|---|---|---|---|
| 1 | Ascensión 1–10 | Alto: endurece las expediciones a voluntad | Nuevo campo en el libro de partidas | Medio | Sí, tras el tutorial |
| 2 | Desafío diario offline | Nulo (modo aparte) | Registro en el Salón de la fama | Bajo | Sí |
| 3 | Medidor de combos de puntos | Nulo si no cambia la economía | Ninguno | Bajo | Sí |
| 4 | Logros locales (~20) | Nulo | Lista de logros en `localStorage` | Bajo | Sí |
| 5 | Tutorial interactivo | Nulo | Marca «tutorial visto» | Medio | Sí, prioridad alta |
| 6 | IA por niveles | Alto | Ajuste guardado | Medio | Sí, con Normal = la IA actual |
| 7 | Duelo libre más largo | Medio | Ninguno | Bajo | Elegir una opción |
| 8 | Migrar Duelos libres antiguos sin tierras | Nulo | Toca guardados antiguos | Bajo | Sí |
| 9 | `Run.useClassicDeck` sin tierras | Nulo (solo pruebas) | Ninguno | Muy bajo | Sí |

## 1. Ascensión 1–10
- **Qué:** ganar una expedición desbloquea el nivel siguiente. Cada nivel suma un modificador a los anteriores. Ejemplos: +2 vidas a los rivales; −15 % de oro; élites con una reliquia; jefe con +5 vidas; un aliento menos; tiendas un 10 % más caras; sobres con una carta menos; rivales con el mazo del nivel siguiente.
- **Equilibrio:** solo afecta a quien lo elige. El nivel 0 queda igual que hoy.
- **Guardado:** `run.ascension` (0 por defecto) y el máximo desbloqueado en el libro de partidas. Las partidas antiguas se leen como nivel 0.
- **Decisión:** ¿te sirve la lista de modificadores o prefieres otros?

## 2. Desafío diario offline
- **Qué:** una expedición con semilla derivada de la fecha local (por ejemplo `20261128`), con personaje y modificador fijos. Se juega una vez al día y su resultado (actos, turnos, puntos) va al Salón de la fama.
- **Equilibrio:** ninguno, es un modo aparte. Sin conexión no hay clasificación global: compites contigo mismo.
- **Decisión:** ¿se permite reintentar el mismo día o solo una partida?

## 3. Medidor de combos de puntos
- **Qué:** cuando ganas varios puntos (`pts`) en un mismo turno, aparece un contador «Combo ×N» con su propio efecto. Solo visual: la economía no cambia.
- **Decisión:** ¿quieres además una bonificación de puntos por combo? Eso sí cambiaría la economía.

## 4. Logros locales (~20)
- **Qué:** por ejemplo, ganar sin perder vidas, 10 criaturas en un duelo, completar el acto 3, ganar con cada color, un jefe en 6 turnos o menos. Aviso al conseguirlo y página de logros en el menú.
- **Equilibrio:** ninguno. Se guardan en `localStorage` (`mana-rogue-logros`).
- **Decisión:** ¿te parece bien esa lista o quieres otros?

## 5. Tutorial interactivo
- **Qué:** un primer Duelo libre guiado paso a paso: jugar tierra, lanzar criatura, atacar, bloquear y responder a la pila. Usa la pista contextual (`#hud-hint`), resalta zonas y bloquea lo que no toca en cada paso. Se puede repetir desde «Cómo se juega».
- **Equilibrio:** ninguno. Mazos fijos y semilla fija.
- **Recomendación:** es lo que más ayudaría a un jugador nuevo; conviene hacerlo antes que Ascensión.

## 6. IA por niveles (Aprendiz / Normal / Maestro)
- **Qué:**
  - **Normal** es la IA actual.
  - **Aprendiz** ataca y bloquea peor a propósito (elige al azar entre opciones buenas).
  - **Maestro** evalúa cada ataque y bloqueo con el simulador exacto de combate (`ui-combat-preview.js`, sobre un clon) y elige el mejor resultado.
- **Equilibrio:** alto. Maestro será notablemente más difícil.
- **Decisión:** ¿el nivel lo elige el jugador, o sube con los actos de la expedición?

## 7. Duelo libre más largo
- **Problema:** el Duelo libre usa 20 hechizos y un mazo de tierras aparte (formato Rush), y muchos duelos terminan hacia el turno 14–16 por biblioteca agotada.
- **Opciones:**
  - **a)** mazo principal de 30 cartas, repitiendo las comunes del personaje;
  - **b)** al agotar la biblioteca, el cementerio se baraja una vez como nueva biblioteca;
  - **c)** dejarlo así, con un aviso claro (el HUD ya marca la biblioteca con ≤ 3 cartas).
- **Recomendación:** a). Es la más simple y no cambia reglas.

## 8. Migración de Duelos libres antiguos sin tierras
- **Qué:** un Duelo libre guardado antes de que tuviera mazo de tierras se reanuda sin tierras. Al reanudar, si ningún jugador tiene tierras en ninguna zona, se le crea su mazo de tierras con `Run.practiceLands`, sin tocar las demás cartas.
- **Alternativa:** avisar y ofrecer empezar de nuevo.

## 9. `Run.useClassicDeck` sin tierras
- **Qué:** esta ayuda (solo la usan los tests) arma 20 hechizos sin tierras desde la reestructuración de la v0.2.41. Propuesta: que en modo clásico añada las tierras del personaje (`rushLandDecks[0]`) ajustando el tamaño del mazo.
- **Equilibrio:** ninguno; no se usa en el juego.
