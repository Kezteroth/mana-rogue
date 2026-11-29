# ManaRogue 0.2.25 — imágenes de personajes y sobres

Se añaden los perfiles de Iron Man y Ultron con las dos imágenes entregadas por el usuario. Los archivos JPEG se conservan sin modificaciones ni regeneración. El rostro de Ultron se encuadra mediante CSS dentro de los avatares circulares.

Se incorpora el avatar de Da Vinci creado previamente y el sobre C4 aprobado. Las nuevas portadas C2 y C3 siguen el formato del C1:

- C2: Darksteel Angel e Improvisation Capstone; subtítulo «Innovación y caos».
- C3: Chrome Dome y Vibranium Mining Mech; subtítulo «Legión mecánica».
- C4: Da Vinci; subtítulo «Ingenio renacentista».

Las imágenes son locales y aparecen mediante los renderizadores compartidos de selección, desafíos, duelo, tienda, información de sobres y apertura. Al reanudar una partida, el perfil se actualiza a la imagen del personaje por su nombre. Se conserva CONTENT_VERSION 0.2.17 y la firma de desarrollo; no se borra progreso.

No cambian el motor, las cartas, los tres catálogos de 50, la distribución de rarezas, las probabilidades, la economía ni los 51 mazos. La capa de presentación está en assets/content/arte-artifices-025.js y sus datos en assets/data/artifices-art-025.json.
