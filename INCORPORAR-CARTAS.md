# Añadir cartas sin diseñar marcos

Cada carta usa **una imagen completa** y **datos de reglas**. La misma imagen funciona en mano, tablero, miniatura, editor, tienda, sobres, cementerio y detalle. El contenedor aplica las animaciones y los gestos; la fuerza/resistencia modificada y los contadores son indicadores externos. No se recrean nombre, texto, maná ni marco sobre la imagen.

Los dos mazos exactos usan sus 33 imágenes oficiales completas de las ediciones solicitadas. Las otras 104 cartas inventadas del prototipo usan imágenes estáticas identificadas como DEMO; no se hacen pasar por impresiones oficiales.

## Importar por nombre o lista

Desde la carpeta del proyecto, con Python 3 y curl instalados:

```bash
python3 tools/importar_cartas.py "Grizzly Bears"
python3 tools/importar_cartas.py "Shock" --reuse f_chispazo --pack pk_F
python3 tools/importar_cartas.py --list mi-mazo.txt
```

La lista acepta el mismo formato de los mazos de David:

```text
1 Pantlaza, Sun-Favored (LCC) 4
4 Forest (LTR) 270
1 Headless Rider (PVOW) 118★ *F*
```

El importador descarga la imagen completa, trae nombre/edición/texto/tipos/coste/estadísticas, escribe el registro y comprueba el contenido. Las cantidades se informan para preparar el mazo; **no cambia los mazos existentes automáticamente**. `--pack` agrega una carta lista al catálogo del sobre indicado; las tierras básicas quedan fuera de los sobres. Recompensas ya adjudicadas no cambian.

Las cartas que ya existen en la misma impresión se detectan sin duplicarlas. Para actualizar una carta previamente importada usa `--force`; sus identificadores son estables. No edites a mano `assets/content/importadas.js`: se genera desde `assets/data/imported-cards.json`.

## Cómo se incorporan las reglas

- Las tierras básicas, criaturas sin habilidades y criaturas que solo tienen palabras clave reconocidas pueden quedar listas automáticamente.
- Una impresión nueva de una carta oficial que ya está implementada reutiliza sus reglas por nombre.
- `--reuse ID` reutiliza una implementación que ya existe, exigiendo el mismo coste y tipo. El ejemplo Shock reutiliza la operación de Chispazo: un maná rojo y dos daños a cualquier objetivo.
- `--rules reglas.json` aplica operaciones del motor. El archivo puede tener directamente las reglas para una carta o un objeto por nombre para una lista.

Ejemplo `reglas-shock.json`:

```json
{
  "tg": "any",
  "tx": "Hace 2 daños a cualquier objetivo.",
  "fx": [{ "k": "dmg", "n": 2, "w": "t" }]
}
```

```bash
python3 tools/importar_cartas.py "Shock" --rules reglas-shock.json --pack pk_F
```

Una imagen **no programa una habilidad**. Si la carta necesita una regla que el motor no soporta, queda como `needs_rules`: su imagen y sus datos ya están guardados, pero no entra en los sobres ni en el juego hasta completar su implementación. No se crean cartas visualmente oficiales con reglas adivinadas. Cartas de varias caras, costes híbridos/X/incoloro obligatorio, planeswalkers y otros tipos especiales requieren soporte adicional antes de habilitarse. El símbolo incoloro visual sí está disponible.

## Usar una imagen propia y datos locales

Crea un JSON como este, con un ID nuevo y estable:

```json
{
  "id": "mi_criatura_001",
  "name": "Mi criatura",
  "type": "creature",
  "cost": "1V",
  "el": "V",
  "sub": "Dinosaurio",
  "types": ["Dinosaurio"],
  "p": 2,
  "t": 2,
  "kw": [],
  "tx": "",
  "r": 1
}
```

```bash
python3 tools/importar_cartas.py --local-data mi-carta.json --image mi-carta.jpg --pack pk_pantlaza
```

Se admite JPEG, PNG o WebP. La imagen debe mostrar toda la carta; se conserva su proporción sin recortar. El importador la copia dentro del proyecto. La presentación no necesita ajustes para cada marco, edición o estilo de arte.

Los tipos permanentes soportados incluyen `creature`, `enchantment`, `artifact` y `land`. Los artefactos y encantamientos aparecen en una fila propia entre criaturas y tierras. El importador no ofrece un motor universal de habilidades de Magic.

## Archivos que importan

| Archivo/campo | Uso |
|---|---|
| `assets/art/cards/` | Imágenes completas de los dos mazos |
| `assets/art/cards/imported/` | Imágenes que incorpora el importador |
| `assets/data/imported-cards.json` | Fuente editable de nuevas cartas y estado de implementación |
| `assets/content/importadas.js` | Registro generado; index.html ya lo carga |
| `faceImage` | Ruta de la imagen completa usada en todas las vistas |
| `img` | Imagen opcional para retratos/ilustraciones; no construye la cara de la carta |
| `assets/content/card-faces.js` | Asociación de las cartas anteriores con sus imágenes completas |
| `GUIA-INCORPORACION.md` | Catálogo de operaciones, filtros y disparos del motor |

Después de importar, ejecuta `npm test` y recompila con `python3 build_apk.py`. El juego instalado permanece offline: las descargas solo ocurren al incorporar contenido durante el desarrollo.
