/** Tablas de campaña (páginas 168 a 174), en forma breve: «español|inglés». */
const p = s => s.trim().split("\n").map(l => l.trim().split("|"));
export const FEATURES = p(`Terreno pantanoso con setos y caminos embarrados|Marsh with hedgerows and muddy paths
Campos de cultivo ondulados y setos altos|Rolling fields with tall hedgerows
Bosque ligero y colinas suaves|Light woods and rolling hills
Bosque denso y oscuro|Dense, dark woods
Colinas empinadas y barrancos rocosos|Steep hills and rocky gullies
Campos inundados con cráteres de artillería|Flooded fields pocked with craters
Valle de río poco profundo, con vados y lagunas|Shallow river valley with fords and small lakes
Iglesia u otro templo, con patio tapiado|Church or other religious building with a walled yard
Campo de cráteres enormes llenos de agua o arena|Huge craters filled with water or sand
Aldea pequeña y desierta|Small deserted village
Naves industriales acribilladas|Bullet-scarred industrial buildings
Granja grande con patio y cobertizos|Farm complex with yard and outbuildings
Praderas o matorral con hierba alta y establos|Meadows or scrub with long grass and sheds
Llanura abierta hasta donde alcanza la vista|Open plain as far as the eye can see
Casona rural abandonada|Derelict country house
Bosque ligero y ondulaciones|Light woodland and gentle hills
Dos tanques enemigos parados en un campo, al parecer intactos|Two enemy tanks parked in a field, seemingly intact
Restos de un campamento reciente|Signs of a recent camp
Aldea intacta, como si no hubiera guerra|Village untouched by the war
Campo abierto con un par de edificios solitarios|Open fields with a couple of lone buildings
Pueblo arrasado y quemado|Ravaged, burned settlement
Pueblo en ruinas con columnas de humo|Ruined town with trails of smoke
Vehículos accidentados y abandonados|Abandoned vehicle crash
Vallas caídas y ganado suelto|Broken fences and loose livestock
Tanque quemado que aún humea|Burned-out tank, still smoldering
Estación de tren con vagones y sin locomotoras|Train depot with cars but no engines
Restos de un avión aliado|Wreck of an Allied aircraft
Bosquecillo aplanado por las explosiones|Copse flattened by explosions
Río pequeño bloqueado por un barco hundido|Small river blocked by a sunken boat
Zona arrasada por bombardeo aéreo|Area devastated by air bombardment
Bosque con arroyos y terreno irregular|Woods with streams and uneven ground
Colinas altas peladas y valles húmedos|High bare hills and wet valleys
Mansión antigua con jardines descuidados|Old residence with overgrown gardens
Casa vieja, limpia y habitada|Old house, clean and lived in
Pueblo habitado y lleno de refugiados|Small town swollen with refugees
Población totalmente abandonada|Completely abandoned settlement`);
export const ENCOUNTERS = p(`Todo parece desierto. DJ: un perro delatará al grupo en mal momento.|Seems deserted. GM: a barking dog gives the PCs away at a bad time.
Un ciervo, cerdo o gallina sale disparado, con mucho ruido.|A deer, pig or chicken bolts, making plenty of noise.
Caballos sueltos, quizá ensillados y sin jinete.|Loose horses, maybe saddled, no rider in sight.
Muchos civiles muertos. Puede que haya supervivientes.|Many dead civilians. There might be survivors.
Señales de combate: vehículos dañados y un tanque quemado.|Signs of a fight: damaged vehicles and a burned-out tank.
Incendios que devoran lo que haya aquí.|Blazing fires consume whatever is here.
Con Percepción, un búnker enemigo. 1-2 vacío, 3-4 dotación mínima, 5-6 al completo.|On a Perception test, an enemy bunker. 1-2 abandoned, 3-4 skeleton crew, 5-6 full complement.
Vecinos escondidos que os observan. ¿Hay soldados entre ellos?|Locals hide and watch. Are there soldiers among them?
Aliados discuten si matar a 1d6 prisioneros; un soldado raso se opone.|Friendly troops debate killing 1d6 prisoners; a Private objects.
Alguien malherido: 1-2 un joven enemigo y su novia, 3-4 un anciano que pide morir, 5-6 un vecino.|Someone badly wounded: 1-2 a young enemy and his girlfriend, 3-4 an old man begging for death, 5-6 a local.
Pasa un buen coche con insignias enemigas.|A fine car with enemy insignia drives through.
Una mujer dice ser de la Resistencia y pregunta por el plan. 1-3 es verdad, 4-6 colabora con el enemigo.|A woman claims to be Resistance and asks about the plan. 1-3 true, 4-6 a collaborator.
Los vecinos quieren linchar a un colaboracionista, que pide ayuda.|Locals want to lynch a collaborator, who cries for help.
Un ruido, y aparecen refugiados aterrados que piden agua y comida.|A noise, then terrified refugees begging for food and water.
Civiles muertos: 1-3 fusilados, los supervivientes piden ayuda; 4-6 bombardeados, os insultan.|Dead civilians: 1-3 shot, survivors beg for help; 4-6 bombed, survivors curse the PCs.
Soldados enemigos muertos y uno vivo: 1-2 delira, 3-4 grita para atraer a otros, 5-6 hablará a cambio de vivir.|Dead enemies, one alive: 1-2 raving, 3-4 shouting to draw others, 5-6 will talk to be spared.
Un padre os ruega que pongáis a salvo a sus dos hijos.|A father begs the PCs to take his two children to safety.
Un maestro, cura o policía esconde o guía a los vecinos. DJ: hay enemigos cerca, y quizá quieran ayudar.|A teacher, vicar or officer shelters or leads the locals. GM: enemies nearby may be trying to help.
Vecinos que hacen señas al huir: 1-2 que os vayáis, 3-4 que hay enemigos, 5-6 que ayudéis.|Locals wave as they run: 1-2 go away, 3-4 enemies near, 5-6 come and help.
¡Fuego entrante! 1-2 bombarderos propios, 3-4 artillería propia, 5-6 artillería enemiga.|Incoming fire! 1-2 friendly dive bombers, 3-4 friendly artillery, 5-6 enemy artillery.
Un avión humeante se estrella aquí. 1-3 aliado, 4-6 enemigo.|A smoking aircraft crash-lands here. 1-3 friendly, 4-6 enemy.
Pasan aviones. 1-3 cazas propios, 4-6 enemigos.|Aircraft overhead. 1-3 friendly fighters, 4-6 enemy.
Enorme explosión al otro lado. Solo queda un cráter.|A huge explosion on the far side. Only a crater remains.
Un tanque enemigo solo: 1-2 averiado con su dotación, 3-4 abandonado, 5-6 operativo a la espera.|A lone enemy tank: 1-2 broken down with crew, 3-4 abandoned, 5-6 operational and waiting.
Un vecino avisa de una ejecución de civiles en un pueblo cercano.|A local warns of civilians about to be executed in a nearby village.
Se oye un combate que habrá acabado cuando lleguéis.|Sounds of a fight that will be over by the time the PCs arrive.
Gran fuerza enemiga de paso: 1-3 infantería, 4-5 mixta, 6 blindados. Si os ven, mandan un pelotón.|A large enemy force passing: 1-3 infantry, 4-5 combined, 6 armor. If spotted, a platoon investigates.
Zona machacada. DJ: hay munición sin explotar.|Battered ground. GM: unexploded ordnance lies here.
Soldados propios muertos: 1-3 de otra unidad, 4-5 de vuestro regimiento, 6 conocíais a alguno.|Dead friendly soldiers: 1-3 another unit, 4-5 your regiment, 6 you knew one by name.
Una escuadra enemiga en posición: 1-2 os embosca, 3-4 lucha sin llegar a morir, 5-6 quiere rendirse.|An enemy squad dug in: 1-2 will ambush, 3-4 fights but not to the death, 5-6 ready to surrender.
Posición enemiga: 1-2 control, 3-4 radio o radar, 5-6 antiaérea o artillería.|Enemy emplacement: 1-2 checkpoint, 3-4 radio or radar, 5-6 anti-aircraft or artillery.
Un tanque o semioruga enemigo a lo lejos. ¿Va solo?|An enemy tank or halftrack in the distance. Is it alone?
Patrulla enemiga, avanzadilla de una fuerza mayor.|Enemy patrol, the advance party of a larger force.
Vecinos a cubierto. DJ: hay un francotirador, y os lo dirán si sabéis su idioma.|Locals in cover. GM: a sniper is here; they will say so to anyone who speaks their language.
Campo y caminos minados, contra carros y contra personas.|Roads and fields sown with anti-tank and anti-personnel mines.
Truena la artillería enemiga desde una posición cercana.|Enemy artillery thunders from a nearby emplacement.`);
export const SCAVENGE = p(`Cepillos y peines|Hairbrushes and combs
Cuaderno de colorear y ceras|Coloring book and crayons
Olla de hierro vieja|Old iron pot
Marco vacío|Empty picture frame
Sombrero de señora elegante|Fashionable ladies' hat
Linterna rota|Broken flashlight
Caballete y pinturas|Easel and paints
Neceser con maquillaje|Makeup bag
Balón desinflado|Deflated football
Osito de peluche|Teddy bear
Bufanda de colores|Colorful scarf
Saco de dormir|Sleeping bag
Yoyó de madera|Wooden yo-yo
Cenicero ornamentado|Ornate ashtray
Paquete de medias|Packet of stockings
Peluca rubia larga|Long blonde wig
Espada de juguete|Toy wooden sword
Maletín con calcetines y ropa interior|Case of socks and underwear
Cochecito de bebé antigás|Gas-proof baby buggy
Máquina de coser rota|Broken sewing machine
Trofeo deportivo abollado|Battered sports trophy
Caja metálica con canicas|Metal box of marbles
Herramientas de zapatero|Cobbler's tools
Batín de seda|Silk dressing gown
Vestido de novia sucio y precioso|Dirty but beautiful wedding dress
Lata de galletas rancias|Tin of stale biscuits
Maquinilla de cortar el pelo|Hair clippers
Baraja de cartas|Deck of cards
Edredón rosa sucio|Dirty pink eiderdown
Alfombra de piel de oveja o lana|Sheepskin or wool rug
Caja de madera con fruta|Wooden box of fruit
Bomba sin explotar|Unexploded bomb
Parrilla portátil|Mobile grill
Collar de perro y correa|Dog collar and leash
Yugo y cubos de madera|Yoke and wooden buckets
Ovillo de cuerda|Ball of string
Pelota|Bouncing ball
Tebeo infantil (idioma a elección del DJ)|Children's comic (GM decides language)
Chistera polvorienta|Dusty top hat
Silla plegable|Folding chair
Farol lleno de aceite|Oil lantern, full
Balón de fútbol|Football
Rompecabezas|Jigsaw puzzle
Hucha con monedas|Money box with a few coins
1d6 botellas de cerveza|1d6 bottles of beer
Gato de coche|Car jack
Bastón ornamentado|Ornate walking stick
Saco de patatas|Bag of potatoes
Palanca de neumáticos|Tire iron
Lata de carne|Can of spam
Gorro de lana|Woolen hat
Peluquín negro|Black toupee
Paraguas|Umbrella
Reloj de mesa ornamentado|Ornate carriage clock
Bandera blanca casera con sangre|Blood-stained homemade white flag
Máquina de escribir|Typewriter
Marionetas|Marionettes
Carta de amor de un soldado|A soldier's love letter
Avión de juguete|Toy plane
Muñeco paracaidista «Rupert» u «Oscar»|“Rupert” or “Oscar” paradummy
Tumba reciente con cruz y chapas|Fresh grave with a cross and dog tags
Botas de cuero resistentes|Sturdy leather boots
Caja con rollos de película|Box of film reels
Caja de velas|Box of candles
Bote de café molido|Jar of ground coffee
Sonajero|Baby's rattle
Ollas y sartenes|Pots and pans
Tetera de cerámica|Ceramic teapot
Saco de carbón|Sack of coal
Barril grande vacío|Large empty barrel
Panfletos enemigos|Enemy pamphlets
Rollo de alambre de espino|Roll of barbed wire
Biblia (idioma a elección del DJ)|Bible (GM decides language)
Muñeca|Doll
Abrelatas|Can opener
Candelabro de plata|Silver candelabra
Novela clásica (idioma a elección del DJ)|Classic novel (GM decides language)
Pitillera de plata abollada|Dented silver cigarette case
Perro desnutrido|Malnourished dog
Espejito de mano|Hand mirror
Estuche de violín|Violin case
Pipa ornamentada y tabaco|Ornate pipe and tobacco
1d6 botellas de licor|1d6 bottles of liquor
Caja de herramientas oxidada|Rusted toolbox
Fonógrafo y discos|Phonograph and records
Jarrón precioso|Beautiful vase
Manta gruesa de lana|Heavy woolen blanket
Caña de pescar y aparejos|Fishing rod and tackle
Hogaza de pan pasable|Loaf of fresh enough bread
2d6 huevos frescos|2d6 fresh eggs
Campanilla|Hand bell
Jersey de pelo de perro|Dog hair sweater
Unos cuantos patos|A few ducks
Lona grande|Wide tarpaulin
Telescopio antiguo|Old telescope
Pico|Pickaxe
Bote de azúcar|Jar of sugar
Botes de pintura|Pots of paint
1d6 tarros de mermelada o miel|1d6 jars of jam or honey
Navaja automática|Switchblade
Estatuilla de marfil|Ivory statuette
1d6 conejos o similares, despellejados|1d6 skinned rabbits or the like
Mochila grande|Large backpack
Caja de avena|Box of oats
Navaja plegable|Folding pocketknife
Espada antigua|Antique sword
Cepo para osos|Bear trap
Tira dos veces en esta tabla|Roll twice on this table
Despertador de cuerda|Wind-up alarm clock
Cadena de bicicleta|Bicycle chain
Tableta de chocolate incomestible|Inedible chocolate bar
Tableta de chocolate|Chocolate bar
Copa de champán|Champagne glass
Flauta|Flute
Gallinas vivas|Live chickens
Cerdo|Pig
Oveja o corderos|Sheep or lambs
Lupa|Magnifying glass
Pastilla de jabón|Bar of soap
Palo de golf y 1d6 pelotas|Golf club and 1d6 balls
Álbum de una familia rica|A wealthy family's photo album
Lata de huevo en polvo|Can of powdered eggs
Cepillo y pasta de dientes|Toothbrush and paste
Red de pesca|Fishing net
Seis metros de cuerda|20 feet of rope
Silla y brida viejas|Old saddle and bridle
Rueda de queso|Wheel of cheese
Zippo grabado|Engraved Zippo
Fusta|Horse whip
Poncho de cuero impermeable|Wet weather leather poncho
Tijeras de sastre|Tailor's scissors
Agujas de punto y lana|Knitting needles and wool
1d6 tarros de sidra fuerte|1d6 jars of strong cider
Cadenas y candados con llave|Chains and padlocks with keys
Hervidor de hierro|Iron kettle
Bicicleta doblada|Bent bicycle
Bicicleta en buen estado|Working bicycle
Prismáticos sucios|Grimy binoculars
Saxofón|Saxophone
Objeto de arte dorado|Golden objet d'art
Silbato|Whistle
Vendas|Bandages
1d6 dosis de morfina|1d6 doses of morphine
Tira dos veces en esta tabla|Roll twice on this table
Navaja de afeitar|Cut-throat razor
1d6 pares de calcetines de lana|1d6 pairs of woolen socks
Cuchillo de trinchar|Carving knife
Corneta rota|Broken bugle
Corneta sucia que suena|Dirty, working bugle
Reloj de bolsillo|Pocket watch
Caja de cerillas|Box of matches
Abrigo grueso de lana|Heavy woolen coat
Cubertería de plata|Silver cutlery
Sartén vieja|Old frying pan
Tubo de hierro|Iron pipe
Alfombra oriental|Oriental rug
Caja de leche con 1d6 cócteles molotov|Milk crate with 1d6 Molotov cocktails
Lechera con leche fresca|Churn of fresh milk
Jaula con tres palomas|Cage with three pigeons
Juego de plumas estilográficas|Set of fountain pens
Generador de gasolina con ruedas|Wheeled petrol generator
Maletín de médico|Doctor's bag
Mapas con posiciones enemigas|Maps marked with enemy positions
1d6 bengalas|1d6 flares
Caja de abrojos|Box of caltrops
Caja con munición variada|Box of assorted ammo
Ametralladora rota (elige el DJ)|Broken machine gun (GM decides)
Ametralladora que funciona (elige el DJ)|Working machine gun (GM decides)
Casco enemigo impecable|Enemy helmet, excellent condition
Casco enemigo abollado|Enemy helmet, battered
Bolsa de agua caliente|Hot-water bottle
Escopeta vieja con 1d6 cartuchos|Old shotgun with 1d6 cartridges
Escopeta rota|Broken shotgun
Cuchillo de caza|Hunting knife
Hacha pequeña|Small wood ax
Medalla antigua (elige el DJ)|Old medal (GM decides)
Fusil roto (elige el DJ)|Broken rifle (GM decides)
Fusil que funciona (elige el DJ)|Working rifle (GM decides)
Carpeta con información enemiga|Folder of enemy intelligence
Tira tres veces en esta tabla|Roll three times on this table
Fajo de dinero|Stash of cash
Hacha de leña|Wood ax
Guantes de boxeo|Boxing gloves
Reloj de pulsera|Wristwatch
Medio paquete de cigarrillos|Half a pack of cigarettes
Ristra de petardos|String of firecrackers
Caja de puros|Box of cigars
Violín gastado que suena|Weather-beaten, working violin
Petaca de plata|Silver hip flask
Caja de buen vino|Crate of fine wine
Caja con 1d6 granadas enemigas|Box with 1d6 enemy grenades
Mechero muy caro|Very expensive lighter
Cartera de cuero|Leather wallet
Pico de trinchera|Trench pickaxe
Radio improvisada|Jury-rigged radio
Canoa abollada pero estanca|Battered but waterproof canoe
Coche o camión con algo de combustible|Working car or truck with some fuel
Coche o camión destrozado|Wrecked car or truck
Juego de té de plata|Silver tea set
Subfusil roto (elige el DJ)|Broken submachine gun (GM decides)
Subfusil que funciona (elige el DJ)|Working submachine gun (GM decides)
Cuadro magnífico o libro antiguo|Stunning painting or antique book
Diario de un oficial enemigo|Enemy officer's journal
Moto con algo de combustible|Working motorcycle with some fuel
Moto destrozada|Broken motorcycle
Puños americanos viejos|Old knuckle-dusters
Cartel de propaganda enemiga|Enemy propaganda poster
Pistola rota (elige el DJ)|Broken pistol (GM decides)
Pistola que funciona (elige el DJ)|Working pistol (GM decides)
Guerrera enemiga con alguna información|Enemy jacket with scraps of info
Joyas caras|Expensive jewelry
Bandera (elige el DJ)|Flag (GM decides)
Bandera enemiga|Enemy flag
Arma enemiga emblemática en pésimo estado|Iconic enemy weapon in terrible condition
Arma enemiga emblemática impecable y un cargador|Iconic enemy weapon in pristine condition, +1 mag
Tira cuatro veces en esta tabla|Roll four times on this table`);
/** Tira de n d6 leídos como cifras: 0 → 11, 6 → 21… */
export const cifras = (i, n) => { let s = ""; for (let k = n - 1; k >= 0; k--) s += 1 + Math.floor(i / 6 ** k) % 6; return Number(s); };
