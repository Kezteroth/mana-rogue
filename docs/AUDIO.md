# Audio y Música Adaptativa Offline — Mana Rogue (Entrega 4)

## 1. Arquitectura verificada (`assets/js/ui-audio.js`)
- **Desbloqueo tras primer toque (`unlock()`):** El audio musical nunca arranca antes del primer gesto del usuario (`pointerdown` o `keydown`), cumpliendo las políticas de WebView/Android y navegadores.
- **Fundido cruzado real (`setScene(sceneName, { fadeSec })`):** Usa dos `GainNode` en WebAudio con rampa lineal (`linearRampToValueAtTime`, 1,2 s por defecto) entre la pista saliente y la entrante, deteniendo la fuente anterior al finalizar el fundido.
- **Capa de tensión en duelo (`setTension(on)`):** Se activa automáticamente desde `ui-duel.js` cuando el duelo entra en fase de combate o cuando las vidas del jugador bajan a ≤ 5.
- **Fanfarrias (`playFanfare('victory' | 'defeat')`):** Atenúa brevemente la música (*ducking* de 900 ms) y dispara un arpegio sintetizado de victoria o derrota al cerrar el duelo.
- **Mezclador de 4 canales (`renderMixerHTML()`):** General, Música, Efectos e Interfaz (`mana-rogue-vol-*`). La fila **Música** se habilita automáticamente en cuanto existe al menos una pista cargada en memoria. Respeta `UI.sfx.on` (silenciado) y pausa automática en segundo plano (`visibilitychange`).

## 2. Catálogo offline (`assets/audio/music/`)
Actualmente se incluye la pista de prueba silenciosa **`_test_silence.ogg`** (3,5 KB, Vorbis mono 22,05 kHz, generada localmente con `ffmpeg` `anullsrc`, dominio público/CC0) para validar el fundido cruzado en pruebas automatizadas.

Para activar la banda sonora completa offline (≤ 12 MB en total, formato `.ogg`), coloca las pistas definitivas en `assets/audio/music/` con estos nombres de escena:

| Escena (`setScene`) | Archivo esperado | Uso |
|---|---|---|
| `menu` | `assets/audio/music/menu.ogg` | Menú principal |
| `map_act1` | `assets/audio/music/map_act1.ogg` | Mapa Acto 1 |
| `map_act2` | `assets/audio/music/map_act2.ogg` | Mapa Acto 2 |
| `map_act3` | `assets/audio/music/map_act3.ogg` | Mapa Acto 3 |
| `duel` | `assets/audio/music/duel.ogg` | Duelo estándar |
| `duel_tension` | `assets/audio/music/duel_tension.ogg` | Capa de tensión (combate / vida ≤ 5) |
| `elite` | `assets/audio/music/elite.ogg` | Combate Élite |
| `boss` | `assets/audio/music/boss.ogg` | Combate Jefe |
| `shop` | `assets/audio/music/shop.ogg` | Tienda / Mercader |
| `rest` | `assets/audio/music/rest.ogg` | Descanso / Santuario |
| `victory` | `assets/audio/music/victory.ogg` | Pantalla de victoria (opcional) |
| `defeat` | `assets/audio/music/defeat.ogg` | Pantalla de derrota (opcional) |
