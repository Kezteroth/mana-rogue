# Archivo histórico del prototipo

`test_engine_v0_2_16.cjs` conserva las pruebas antiguas de personajes y cartas ficticias para consulta. No forma parte de la suite vigente ni es ejecutable con el catálogo depurado. Su integración de campaña fue sustituida por `../test_roster_017.cjs` y `../test_roster_017_dom.cjs`, que cargan exclusivamente los recursos de producción y comprueban los 14 personajes y sus 42 mazos.

Las demás suites de reglas conservan algunas piezas sintéticas en `../rules-fixtures.json` para aislar daño, contadores, combate y disparos. Solo el cargador explícito `load-rules-fixtures.cjs` las incorpora a esos procesos de prueba. No se cargan en la aplicación, el validador, las pruebas de producción ni la APK.
