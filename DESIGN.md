# Diseño

**Escena.** El costado de un semioruga americano en 1944. Arriba a la izquierda, la fotografía de quien viaja en él. La chapa la corta en ángulo y sube por la derecha: ahí van la estrella pintada, los cigarrillos y las cruces de lápiz graso. Debajo, el nombre a plantilla. Nada de esto tapa la foto.

**Eje.** Cartel y corte diagonal. La hoja es una sola página con scroll vertical y un índice que se queda arriba.

## Datos que se ven

| Dato | Forma |
|---|---|
| Resistencia | La estrella de la invasión con su aro partido, la cifra dentro y una estrella pequeña por punto. La pintura se desconcha en cuatro grados según lo perdido, salvo bajo la cifra. Roja cuando queda 1. En los PNJ, un disco |
| Golpes de Suerte | Cigarrillos sin filtro ni marca, apoyados en la chapa. El que falta es una colilla |
| FUBAR | Cruces de lápiz graso |
| Munición | Cartuchos de latón, uno por bala. A partir de 40, una cinta |
| Blindaje | El carro visto desde arriba, con cada valor en su cara |
| Estados | Franjas rojas bajo cada atributo, y las cifras afectadas en rojo claro |

## Material

- **Color:** chapa `#4a5031`, fondo hondo `#23271a`, negro oliva `#14160f`, tiza `#efe9d6`, amarillo de plantilla `#f2b632`, latón `#cfa24a`, lápiz graso `#d8452e`, papel `#dcd3b8`, índigo del manual `#2d2a6e`.
- **Letra:** WS Estarcido (Stardos Stencil con el 4 cerrado, que se leía «4-») para nombres y cifras, League Gothic para títulos y Zilla Slab para el texto. Nada por debajo de 13 px.
- **Piezas:** la estrella, el disco y los cigarrillos se generan con `tools/pintura.py`, sin IA. El desgaste es una máscara, así que el color sale del CSS.
- **Fotografías:** de la Oficina de Información de Guerra y del Ejército de EE. UU., en la Biblioteca del Congreso. Si se importan las ilustraciones del manual, ocupan su sitio.
- **Papel:** solo para lo que se lee seguido: trasfondo, notas, chat y la hoja de alistamiento, que es un impreso con tinta índigo.

## Reglas

- La acción principal de cada fila es la única pieza clara: los dados del arma.
- El amarillo marca lo que se tiene o se puede usar ahora. El rojo, lo que va mal.
- Sin insignias nazis como adorno, sin emojis y sin arte generado con IA.
- El cuerpo del nombre se calcula con el ancho real de sus letras (`plates.mjs`), para que quepa cualquiera. Nunca baja de 32 px: si no cabe, pasa a otra línea.
- `tools/revisar.py` busca textos cortados, solapes y campos cortos en cada ventana a varios anchos. Tiene que dar 0 avisos en los dos idiomas.
- Los estados llevan texto además de color. Con movimiento reducido no hay animaciones.
