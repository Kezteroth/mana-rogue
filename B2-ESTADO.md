# Estado del sobre B2

160/160 cartas programadas. Ninguna queda marcada como pendiente (`b2Pending`). Las imágenes son provisionales.

## Archivos

- `B2-ESPECIFICACION.txt`: lista fuente (nombre clave, coste, rareza, tipo y texto).
- `tools/generar_sobre.py`: lee la lista (y `B2-FICHAS.txt`) y genera `assets/content/b2.js` y las imágenes provisionales. Volver a ejecutarlo tras cambiar la lista: `python3 tools/generar_sobre.py B2`.
- `assets/content/b2-rules.js`: reglas por `rulesKey` (`MR.B2_RULES`) y fichas B2. Aquí se corrige un efecto sin tocar nombre ni imagen.
- `assets/js/engine-mecanicas.js` y `assets/js/engine-efectos.js`: intérprete y biblioteca genéricos (campos `mech`/`b2`, operaciones `{k:'mech'}`/`{k:'b2'}`).
- `tests/test_b2.cjs`: pruebas.

## Aproximaciones (comportamiento simplificado respecto al texto)

- El maná restringido de dos unidades pierde el sobrante si no se usa en el mismo pago.
- Rojo 23 se modela como 1 maná restringido neto.
- Azul 32: «copiar habilidad» se aplica como copiar el siguiente instantáneo o conjuro de este turno.
- Verde 27 revela al entrar en vez de al lanzarse.
- Verde 18: solo paga el controlador.
- Negro 26: el rival conserva automáticamente sus dos mejores cartas.
- Negro 18: el sacrificio forzado elige la criatura más débil.
- Verde 26: la destrucción por valor de maná elige de forma voraz.
- Rojo 14: la IA escoge qué atacantes reciben doble golpe.
- Cláusulas de batallas, lealtad o trasfondos no aplican (el juego no tiene esos tipos).
- El seguimiento de «sacrificaste» solo cuenta sacrificios hechos por efectos B2.
- Las copias de hechizos resuelven con los mismos objetivos.
- Negro 24 puede exiliar de cualquier cementerio.
- Azul 24: el retorno a la mano se limita a permanentes del rival.
- Verde 24: no implementa «asignar daño como si no estuviera bloqueada».
- Verde 21: no añade el tipo Alce (sí cambia fuerza/resistencia y quita habilidades).
- Algunos filtros «otro/otra» son aproximados.
