# Plantilla Operativa y Checklist de Incorporación de Cartas — Mana Rogue

Estándar obligatorio para incorporar, corregir o auditar cualquier carta en Mana Rogue (basado en `Prompt-de-incorporacion-Mana-Rogue.md`, `guia-de-cartas-MR.md` y Comprehensive Rules vigentes 2026-11-06).

## 1. Ficha Técnica de Carta

- **ID canónico de reglas:** `<id>` (1 por Oracle ID; nunca crear segundo ID de reglas para un arte o sobre distinto)
- **Impresiones / Alias:** `<set>-<num>` · sobres donde aparece · rareza por sobre (`C/U/R/M`) · alias antiguos si aplica
- **Nombre oficial completo:** `<Cara frontal // Cara trasera o Aventura>`
- **Coste y tipos oficiales:** `<coste en S/M/N/F/V>` · `<supertipos — tipos — subtipos>` · `<P/R>`
- **Texto Oracle verificado:** *(copiado de Gatherer / imagen real, nunca de memoria)*
- **Fuentes consultadas:** Gatherer + CR (`número de regla exacto`) + notas de edición si aplica

## 2. Descomposición Cláusula por Cláusula

| Cláusula | Naturaleza | Ventana / Zona | Coste / Blancos (CR 608.2b) | Estado en `this.s` | UI / IA |
| :--- | :--- | :--- | :--- | :--- | :--- |
| *(cláusula 1)* | Reemplazo (CR 614) / Disparo (CR 603) / Activada / Estática | *(ej. pila, ETB, paso final)* | *(coste antes de prioridad; filtro exacto de blanco)* | *(solo JSON-serializable)* | *(selector `this.ask`, cancelación, heurística IA)* |

## 3. Distinción Obligatoria de Estado

- **Declarado en datos:** `<campos en content/*.js>`
- **Implementado en motor:** `<archivo y línea exacta en js/engine*.js>`
- **Verificado en prueba de duelo:** `[ ] Sí` / `[ ] Pendiente`
- **Brechas conocidas (si aplica):** `<excepciones documentadas del motor 1v1>`

## 4. Checklist de Validación (3 Pruebas Mínimas Obligatorias en Flujo Real)

- [ ] **Identidad única:** Verificado que no duplica un Oracle ID existente; si reemplaza un ID viejo, registrado en `MR.CARD_ALIASES`.
- [ ] **Política de sobres:** Si es exclusiva de Rush o auxiliar, marcada con `exclusive: true` / bandera auxiliar y ausente de `pk_aleatorio`, `pk_staples` y `pk_mono_*`.
- [ ] **Prueba positiva:** Lanzamiento/activación normal desde mano/campo pasando por pila, prioridad y resolución con efecto exacto.
- [ ] **Prueba negativa:** Coste insuficiente, blanco ilegal o revalidación fallida al resolver (CR 608.2b), cancelación de selector (`this.ask`) y condición `intervening-if` falsa.
- [ ] **Prueba de interacción:** Interacción con IA, múltiples copias, cambios de zona, fin de turno sin reiniciar fases y guardado/carga (`JSON.stringify` / `Duel.restore` + `Run.migrate`).
