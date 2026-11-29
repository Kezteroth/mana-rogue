# Fichas de Mana Rogue v0.2.50

Este parche verifica las jugadas que crean fichas y corrige referencias a ilustraciones de otras cartas. Las imágenes importadas se guardan en el proyecto para que el APK las incluya y el duelo se pueda jugar sin conexión.

| Carta | Ficha del motor | Impresión identificada |
| --- | --- | --- |
| Coruscation Mage con Descendencia | `token_coruscation_mage` | [TBLB/17, copia 1/1](https://scryfall.com/card/tblb/17/coruscation-mage) |
| Resculpt | `mox41_tok_elem44` | [TSTX/2, Elemental azul y rojo 4/4](https://scryfall.com/card/tstx/2/elemental) |
| Rapid Hybridization | `mox41_tok_frog_lizard` | [TLCC/13, Rana Lagarto verde 3/3](https://scryfall.com/card/tlcc/13/frog-lizard) |
| Beast Within | `ct_beast_33` | [TLCC/8, Bestia verde 3/3](https://scryfall.com/card/tlcc/8/beast) |
| Generous Gift | `mox41_tok_elephant` | [TLCC/12, Elefante verde 3/3](https://scryfall.com/card/tlcc/12/elephant) |

Al pagar Descendencia, Coruscation Mage entra como 2/2 y crea una copia 1/1 que conserva su coste impreso y su habilidad de hacer daño. La copia aparece como ficha separada. Si las dos están en el campo, un hechizo que no sea de criatura dispara ambas habilidades. Se conserva la elección al guardar y se recupera la identidad de ficha en guardados anteriores que la habían registrado con el ID del 2/2. [Notas de Bloomburrow](https://magic.wizards.com/en/news/feature/bloomburrow-release-notes).

Rapid Hybridization intenta destruir la criatura sin regeneración y da la ficha a su controlador. Resculpt exilia el objetivo en la zona de su propietario y da la ficha a quien lo controlaba. Las dos fichas pueden entrar del lado rival. [Notas de Gatecrash](https://magic.wizards.com/en/news/feature/frequently-asked-questions-2013-01-21).

## Importación en Windows

1. Copia el contenido del ZIP acumulativo sobre la raíz de Mana Rogue.
2. Ejecuta `descargar-fichas.bat`. Descarga las caras completas desde Scryfall, comprueba nombre, colores, fuerza, resistencia y texto aplicables, y crea `ManaRogue-fichas-scryfall.zip` en la raíz con los archivos obtenidos.
3. Ejecuta `node tools/validar.cjs --fichas-estrictas` antes de compilar la versión con las imágenes. Si quedan fichas pendientes, muestra los IDs afectados.

La revisión por OCR inspeccionó las 123 definiciones de fichas de permanentes que existían en la v0.2.49. El parche reutiliza las impresiones locales que coinciden para Ejército Zombi, Lagarto 8/8 y Mutágeno, además de unificar referencias de imágenes repetidas. El registro `assets/content/fichas-050.js` incluye 16 impresiones o búsquedas pendientes de descargar, contando la nueva ficha de Descendencia. El APK de prueba detecta la ausencia de esos archivos y muestra el nombre de la ficha con sus estadísticas, cuando corresponde. Las búsquedas genéricas se consideran pendientes hasta que Scryfall devuelva una impresión compatible.

## Actualización v0.2.51

Stormsplitter crea copias temporales que usan la cara de la carta con el indicador «Ficha». Preacher of the Schism usa la impresión local del Vampiro blanco 1/1 con vínculo vital. Secure the Wastes tiene una definición propia de Guerrero blanco 1/1 y el importador busca la [impresión TPIP/5](https://scryfall.com/card/tpip/5/warrior). Con esa incorporación el importador registra 17 descargas pendientes.

Voldaren Bloodcaster y las tierras animadas por Earthbend conservan casos pendientes de revisión. Bloodbat Summoner anima una ficha de Sangre, mientras que Earthbend anima la tierra que elige el jugador. [Notas de Innistrad](https://media.wizards.com/2021/downloads/VOW_Release_Notes/EN_MTGVOW_ReleaseNotes_20211021.pdf).

## Actualización v0.2.52

Bumi's Feast Lecture anima la tierra elegida y muestra su propia carta en el campo. Nurturing Bristleback crea la ficha `token_dinosaur_plain33`, un Dinosaurio verde 3/3 sin arrollar. El importador busca su impresión en Scryfall y registra 18 imágenes pendientes de descarga. Dwarven Reinforcements usa la impresión Enano Berserker TKHM/12 incluida en el juego. Sigue pendiente revisar Voldaren Bloodcaster.

## Actualización v0.2.53

Voldaren Bloodcaster crea fichas de Sangre y puede transformarse al controlar al menos cinco en el momento del disparo y al resolverlo. Bloodbat Summoner convierte una Sangre elegida en una criatura Murciélago negra 2/2 con vuelo y prisa. El permanente conserva la ilustración de [Sangre TINR/21](https://scryfall.com/card/tinr/21/blood) incluida en el juego, sus tipos anteriores y su habilidad de descartar, girar y sacrificar para robar. La cara transformada de Voldaren usa una vista de reglas y estadísticas mientras se incorpora su [reverso oficial VOW/338](https://scryfall.com/card/vow/338/voldaren-bloodcaster-bloodbat-summoner). El importador sigue registrando 18 imágenes de fichas pendientes. [Ruling de Crimson Vow](https://magic.wizards.com/en/news/feature/innistrad-crimson-vow-release-notes-2021-11-10).

## Actualización v0.2.54

Se incorporaron 19 imágenes de fichas verificadas con Scryfall y el reverso VOW/338 de Bloodbat Summoner. Las 19 impresiones de la lista del importador están disponibles sin conexión.

El Zombi con Efímera corresponde a [TMID/5](https://scryfall.com/card/tmid/5/zombie). El reverso de Voldaren Bloodcaster corresponde a [VOW/338](https://scryfall.com/card/vow/338/voldaren-bloodcaster-bloodbat-summoner).

## Actualización v0.2.55

La ficha Zombi Pícaro de Gisa usa [TOTJ/15 de Scryfall](https://scryfall.com/card/totj/15/zombie-rogue). Las 20 impresiones del catálogo de importación cargan sin conexión. Las fichas copia de cartas variables muestran el arte de la carta copiada y señalan en pantalla que son fichas.

## Actualización v0.2.56

Maskwood Nexus muestra su ficha Cambiaformas azul 2/2 con cambiaformas de [Scryfall TDRC/4](https://scryfall.com/card/tdrc/4/shapeshifter). Las 21 impresiones del catálogo de fichas están disponibles sin conexión.
