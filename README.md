[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

# War Stories para Foundry VTT

> **No oficial.** Sistema hecho por un aficionado, sin relación con la editorial. *War Stories* y sus textos pertenecen a sus autores y editoriales; para jugar necesitas los manuales originales. El sistema lo recuerda al iniciar un mundo.

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/foundryvtt_warstories?label=versi%C3%B3n)](https://github.com/elfonochasis/foundryvtt_warstories/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/foundryvtt_warstories/total?label=descargas)](https://github.com/elfonochasis/foundryvtt_warstories/releases)

Sistema no oficial para *War Stories: A World War 2 RPG*, de Firelock Games, en **Foundry VTT v14**, compatible con v13. Interfaz y compendios en **español e inglés**. Hace falta el manual.

*Unofficial system for War Stories: A World War 2 RPG. Interface and compendiums in Spanish and English: it follows your Foundry language. You need the corebook to play.*

![Hoja de personaje](docs/capturas/personaje.jpg)

## Instalación

En Foundry VTT: **Configuración → Sistemas de juego → Instalar sistema** y pega la URL de manifiesto:

```
https://github.com/elfonochasis/foundryvtt_warstories/releases/latest/download/system.json
```

Cada commit en `main` publica una versión nueva y Foundry avisa de la actualización.

La [wiki](https://github.com/elfonochasis/foundryvtt_warstories/wiki) explica cómo se usa el sistema en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## La hoja

Una sola página con scroll e índice. El diseño está explicado en [`DESIGN.md`](DESIGN.md).

- **Clic** en una habilidad o en los dados de un arma para tirar. **Mayús+clic** tira sin diálogo.
- La estrella lleva la Resistencia. Los estados se marcan en su atributo y restan dados solos.
- Los cartuchos se gastan al disparar. Se pueden corregir con un clic.
- **Arrastra** armas, talentos y equipo a la barra de macros.

![Combate](docs/capturas/personaje-2.jpg)

La **hoja de alistamiento** crea personajes por arquetipo o por trayectoria, con todo al azar si quieres, y avisa de lo que falta por repartir.

![Alistamiento](docs/capturas/alistamiento.jpg)

## En la mesa

![Tarjetas de chat](docs/capturas/chat.jpg)

- **Pruebas:** reserva a la vista antes de tirar, especializaciones y talentos que se marcan solos, ayuda, equipo, forzar, Golpes de Suerte y FUBAR.
- **Disparar:** distancia medida entre fichas, modos de fuego, apuntar, supresión, campos de fuego, granadas con radio, lanzallamas, cañones y munición.
- **Daño:** localización, cobertura y blindaje, AP, heridas críticas con sus efectos, y repetir con un Golpe de Suerte.
- **Curar:** primeros auxilios, reanimar, estabilizar y descansar.
- **Iniciativa con cartas** del 1 al 10, dinámica o fija, con cartas secretas para los jugadores.
- **Cada asalto** se actualizan solos las acciones, hemorragias, aturdimiento, supresión y agonía.
- **Vehículos:** dotación por puestos, blindaje por caras, proyectiles, averías, maniobras y embestidas.

![Vehículo](docs/capturas/vehiculo.jpg)

## Puesto de mando

En los controles de token o con **Mayús+P**. Los jugadores ven el estado del pelotón. El DJ tiene además el fondo de FUBAR, peticiones de pruebas, estrés y fatiga, peligros, enfermedades, marcha con encuentros, batallas, experiencia y un generador de secundarios.

![Puesto de mando](docs/capturas/puesto.jpg)

## Compendios

102 armas, 43 objetos, 8 medallas, 64 especializaciones, 37 talentos, 10 personajes del manual, 22 vehículos, 12 combatientes, 19 tablas y una pantalla del DJ, en los dos idiomas. Solo se ven los del idioma de tu Foundry, salvo que actives los dos en los ajustes. Las descripciones son resúmenes: el texto completo está en el manual.

## Ilustraciones y páginas de tu manual

El sistema no reparte las ilustraciones ni los textos del libro. Si tienes el PDF en inglés, en **Configurar ajustes → War Stories → Importar de tu manual** se sacan de él, en tu ordenador:

- los arquetipos, retratos, armas, vehículos y enemigos, para las hojas y las fichas;
- las páginas, como diarios: reglas para todos y campaña solo para el DJ.

## Cómo resuelve el sistema lo que el manual deja abierto

- **Los dos niveles de una especialización se suman:** +1 y luego +2 dan +3.
- **Forzar gratis, «unos incluidos»:** repite también los 1, y un 1 final cuenta.
- **Cartas de iniciativa:** no se repiten hasta agotar las diez.
- **Reflejos rápidos:** se aplica el texto de la página 75, que obliga a quedarse la segunda carta.
- **Cañones:** se usan los valores de la página 122, no los de la 151.
- **PIAT:** AP 8, como en las páginas 95 y 122; la tabla de la 149 dice 7.
- **QF 17-Pounder:** la tabla no da su AP. Está a 0 hasta que lo cambies.
- **BESA:** los carros británicos la llevan, pero el manual no trae sus valores. Tiene los de la Browning M1919A4 y lo indica.
- **M1919A4:** sale dos veces con alcances distintos, y están las dos.
- **Golpe al riñón:** el talento aparece en una tabla sin descripción, y así está.
- **Enemigos corrientes:** siguen la regla rápida de las páginas 102 y 113. Se puede desactivar.
- **Edad, equipo civil y lesiones permanentes** los decidís en la mesa.

## Traducir

Todo el texto del sistema está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `system.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/foundryvtt_warstories/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

## Soporte y otros sistemas

En **Configurar ajustes → War Stories → Soporte y otros sistemas**, o en la sección **Soporte y comunidad** de la barra lateral:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_warstories/issues) o un correo con el diagnóstico ya relleno.
- **Más sistemas y módulos:** el [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con el manifiesto de cada uno.

## Desarrollo

```
npm install
npm run check    # archivos, iconos, textos y acciones que se citan
npm test         # reglas con los ejemplos del manual y una partida simulada
npm run textos   # genera lang/ desde tools/textos.tsv
npm run packs    # compila los compendios
```

El contenido está en `module/content/`, en parejas de español e inglés.

## Licencia

Código bajo MIT. *War Stories* es de Firelock Games. Proyecto de aficionados, gratuito y sin relación con la editorial. Fotografías, iconos y tipografías, en [`assets/CREDITOS.md`](assets/CREDITOS.md).
