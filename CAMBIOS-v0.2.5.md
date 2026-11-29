# Mana Rogue 0.2.5

Las cartas se muestran con una imagen completa por cara. Mano, tablero, editor, recompensas, sobres, cementerio y detalle comparten esa imagen y los contenedores animables. Se elimina el montaje dinámico de marcos, costes y texto sobre la cara. Los cambios de fuerza/resistencia y los contadores se indican aparte.

Los dos mazos usan las 33 imágenes oficiales exactas; las otras 104 cartas ficticias tienen imágenes estáticas identificadas como DEMO. Encantamientos y artefactos tienen miniaturas en una fila entre criaturas y tierras. Se añade soporte de permanente artefacto en el motor y en las reglas de importación.

La reliquia de Grimgrin ahora da undying a los Zombis. Se respetan los contadores y las muertes simultáneas; las fichas no regresan. Unbreathing Horde suma sus contadores propios al de resiliencia. La reliquia conserva su ID para los guardados existentes.

Descendants’ Path fue probado con Bronzebeak y un Dinosaurio de otro color: funciona por tipo, no por color. Se añade explicación visible cuando no hay un tipo compartido o la carta revelada no es criatura; el avatar no cuenta como criatura en el campo.

Nuevo importador: descarga imágenes y datos por nombre/edición/lista, o copia una imagen local con JSON. Reutiliza reglas existentes, admite reglas explícitas y aparta cartas cuyas habilidades no están soportadas. Consulta el catálogo vivo y valida cuando Node está disponible. No cambia automáticamente mazos existentes. La guía rápida es INCORPORAR-CARTAS.md.

151 pruebas pasan, con las baterías de 480 duelos; pruebas DOM/controladores de imágenes, filas, habilidades y animaciones de mano a campo. Dos importaciones online reales comprobadas en una copia aislada. Sin benchmark de rendimiento ni prueba física Android. APK código 7, versión 0.2.5, misma firma.
