# Mana Rogue 0.2.42 · Fluidez integrada

El proyecto combina la fase visual de 0.2.41 con cambios de renderizado, guardado y consultas del motor. La compilación usa el mismo identificador de aplicación y la misma versión de contenido para poder importar partidas existentes.

## Duelo y efectos

- Las decisiones humanas se abren cuando el motor las solicita. Los efectos decorativos pueden terminar en paralelo con la siguiente acción legal. Se conservan las transiciones que explican la jugada.
- Cada lote de fichas tiene un sonido y las fichas de una misma pila comparten un destello. El motor conserva las fichas individuales y procesa sus disparos.
- `Pausa → Efectos` permite elegir Ligero, Normal o Completo. La precarga del duelo solicita ocho recursos esenciales. Las animaciones pendientes quedan asociadas al duelo que las creó.
- Se conserva el orden de los nodos que siguen en la misma zona. Los indicadores y los fragmentos de interfaz se escriben solo si cambia su valor. Las mediciones de layout se agrupan antes de aplicar estilos y los ajustes visuales se programan por fotograma. Una acción sin movimiento de cartas omite la captura de sus posiciones.

## Guardado y reglas

- La primera escritura migra la expedición, práctica e historial guardados. En adelante se escribe solo el registro que cambió. Un diario permite completar operaciones que afecten a más de un registro si se interrumpe una escritura.
- Los puntos de guardado incluyen selecciones pendientes. Al cargar una partida, el motor recibe una copia independiente del registro confirmado.
- La IA y el renderizador comparten consultas de fuerza, resistencia, palabras clave y permanentes solo durante una lectura síncrona. Las consultas se recalculan al empezar la siguiente lectura, lo que permite recoger cambios de control, contadores y efectos continuos. Los disparos avanzados se indexan por evento y mantienen el orden e identificadores originales.
- Se corrigieron los ocho mensajes del validador de la base mediante la representación de X en Primal Might, el registro de cambiaformas, las imágenes de las fichas y de Thran Dynamo y la configuración de Hulk como personaje jugable sin niveles de rival.

## Medir en un teléfono

Abre `Pausa → Rendimiento` y activa la medición. Repite un turno con varias fichas, un combate con varios bloqueos y una cadena que abra una selección. El panel muestra p95 de intervalo de fotogramas, toque a fotograma, renderizado, decisión de IA y cantidad de cartas medidas. El tiempo de toque a fotograma es una estimación basada en el clic y la oportunidad de repintado. El heap de JS aparece cuando el WebView expone el dato. Los registros son locales y se mantienen hasta cerrar la app o reiniciar la medición.

## Compilar en Windows

1. Extrae la carpeta `ManaRogue` y abre una terminal allí.
2. Ejecuta `node tools/validar.cjs` para revisar el catálogo.
3. Para actualizar una instalación previa, copia el `android/development.keystore` de tu proyecto original a la misma ruta de esta copia. La clave privada se conserva en tu proyecto original.
4. Con JDK y Android SDK 35 instalados, abre `compilar_apk.bat`. El compilador genera el APK firmado en la carpeta que contiene `ManaRogue`.

La prueba `node tests/test_fluidez_integrada.cjs` usa Playwright y Chrome. Reproduce la migración de dos ranuras, una selección guardada de Scorpion, la recuperación de una escritura parcial, un lote de doce fichas y una acción sin medición geométrica. Se compararon además 24 duelos completos con semilla fija entre versiones. El validador terminó sin errores. Falta medir consumo y latencia en un teléfono físico.
