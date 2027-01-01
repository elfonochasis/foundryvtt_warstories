import { registraDatos } from "./i18n.mjs";
/** Datos fijos de las reglas. Los textos de contenido van en parejas [español, inglés] y los lee tx(). */
export const ID = "warstories", RUTA = `systems/${ID}`;
export const esES = () => /^(es|ca|gl|eu|ast)/.test(globalThis.game?.i18n?.lang ?? "es");
/** Hash del texto español de un par [español, inglés]: su clave es «warstories.Par.<hash>» en lang/*.json. */
const hashPar = s => { let h = 0x811c9dc5; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const parTraducido = p => { const k = `warstories.Par.${hashPar(p[0])}`; return globalThis.game?.i18n?.has?.(k, false) ? game.i18n.localize(k) : null; };   // sin recurrir al inglés: el catalán, p. ej., sigue eligiendo el español del par
export const tx = v => (Array.isArray(v) && parTraducido(v)) || (Array.isArray(v) ? v[esES() ? 0 : 1] : v ?? "");
export const t = (k, d) => (d ? game.i18n.format(`WS.${k}`, d) : game.i18n.localize(`WS.${k}`));
export const icono = n => `${RUTA}/assets/iconos/${n}.svg`;
export const foto = n => `${RUTA}/assets/fotos/${n}.webp`;

export const ATTRS = {
  str: { l: ["Fuerza", "Strength"], a: ["FUE", "STR"], track: ["Heridas", "Wounds"], lv: [["Rasguño", "Nicked"], ["Corte", "Cut"], ["Tajo", "Gashed"]], tipo: "fis" },
  agi: { l: ["Agilidad", "Agility"], a: ["AGI", "AGI"], track: ["Cansancio", "Weariness"], lv: [["Cansado", "Tired"], ["Sin aliento", "Winded"], ["Agotado", "Exhausted"]], tipo: "fis" },
  int: { l: ["Inteligencia", "Intelligence"], a: ["INT", "INT"], track: ["Miedo", "Fear"], lv: [["Nervioso", "Nervous"], ["Asustado", "Panicked"], ["Aterrado", "Terrified"]], tipo: "men" },
  emp: { l: ["Empatía", "Empathy"], a: ["EMP", "EMP"], track: ["Moral", "Morale"], lv: [["Inseguro", "Unsure"], ["Desanimado", "Disheartened"], ["Sin esperanza", "Hopeless"]], tipo: "men" }
};
/** Uso de los éxitos de más, resumido de las páginas 62 a 66. */
export const SKILLS = {
  calisthenics: { at: "str", l: ["Calistenia", "Calisthenics"], x: ["Resultado impresionante, herir a un oponente o +1 al daño de la granada.", "Impressive result, hurt an opponent, or +1 grenade damage."] },
  closeCombat: { at: "str", l: ["Cuerpo a cuerpo", "Close Combat"], x: ["+1 al daño, mejorar iniciativa, desarmar, empujar 1 m, tumbar o agarrar.", "+1 damage, better initiative, disarm, push 1 m, knock prone or grapple."] },
  heavyWeapons: { at: "str", l: ["Armas pesadas", "Heavy Weapons"], x: ["+1 al daño, mejorar iniciativa, +1 a la próxima recarga, empujar 1 m, tumbar o +2 m de radio.", "+1 damage, better initiative, +1 to next loading, push 1 m, knock prone or +2 m blast."] },
  stamina: { at: "str", l: ["Aguante", "Stamina"], x: ["Un aliado a tu lado también lo consigue, o un asalto menos de fatiga.", "An ally beside you also succeeds, or one less round of fatigue tests."] },
  infiltrate: { at: "agi", l: ["Infiltración", "Infiltrate"], x: ["+1 a un ataque desde tu escondite, o un aliado también lo consigue.", "+1 to an attack from hiding, or an ally also succeeds."] },
  nimble: { at: "agi", l: ["Reflejos", "Nimble"], x: ["Anular éxitos del atacante o de supresión, o ceder un éxito a un aliado.", "Cancel attack or suppression successes, or pass a success to an ally."] },
  operate: { at: "agi", l: ["Conducir", "Operate"], x: ["Resultado impresionante, herir a un oponente o un dado para un artillero.", "Impressive result, hurt an opponent, or a bonus die for one gunner."] },
  rangedCombat: { at: "agi", l: ["Armas de fuego", "Ranged Combat"], x: ["Otro blanco declarado, +1 al daño, mejorar iniciativa o un Golpe de Suerte.", "Another declared target, +1 damage, better initiative or a Lucky Strike."] },
  insight: { at: "int", l: ["Conocimiento", "Insight"], x: ["+1 a una prueba futura que use lo que recuerdas, o a una orden basada en ello.", "+1 to a future test using what you recall, or to a Command based on it."] },
  perception: { at: "int", l: ["Percepción", "Perception"], x: ["Dos personajes más se benefician, más objetos o información útil del lugar.", "Two more characters benefit, more items, or useful information."] },
  survival: { at: "int", l: ["Supervivencia", "Survival"], x: ["Dos personajes más se benefician, más objetos o información útil del lugar.", "Two more characters benefit, more items, or useful information."] },
  tech: { at: "int", l: ["Técnica", "Tech"], x: ["Mejor resultado, dura más, menos tiempo o +1 al daño de artillería.", "Better outcome, lasts longer, less time, or +1 artillery damage."] },
  command: { at: "emp", l: ["Mando", "Command"], x: ["Otro estado o supresión fuera, un dado para otro aliado o una ventaja imprevista.", "Another Condition or Suppression removed, a die for another ally, or an unforeseen benefit."] },
  guts: { at: "emp", l: ["Agallas", "Guts"], x: ["Otro estado propio fuera, anular otro impacto de estrés o la supresión de un aliado.", "Remove another of your Conditions, cancel another stress hit or an ally's suppression."] },
  medicalAid: { at: "emp", l: ["Medicina", "Medical Aid"], x: ["Otro estado o punto de Resistencia, o una acción o asalto menos de tratamiento.", "Another Condition or Endurance point, or one less action or round of treatment."] },
  persuasion: { at: "emp", l: ["Persuasión", "Persuasion"], x: ["Va más allá de lo pedido, siembra dudas (estrés) o quita otro estado.", "Goes further than asked, sows doubt (stress) or removes another Condition."] }
};
export const skillsDe = a => Object.entries(SKILLS).filter(([, s]) => s.at === a);

/** Efectos (página 108). turno: se quita al acabar su siguiente turno. */
export const EFFECTS = {
  prone: { l: ["Cuerpo a tierra", "Prone"], i: "falling", d: ["-1 a quien te dispare, +1 a quien te ataque de cerca. Levantarse es una acción rápida.", "-1 to shoot you, +1 to hit you in close combat. Standing is a Fast Action."] },
  suppressed: { l: ["Suprimido", "Suppressed"], i: "bullet-impacts", turno: true, d: ["Pierdes la acción lenta y debes buscar cobertura. Se va tras sufrirlo un turno o con un Golpe de Suerte.", "Lose your Slow Action and seek cover. Ends after one turn or by spending a Lucky Strike."] },
  stunned: { l: ["Aturdido", "Stunned"], i: "knockout", turno: true, d: ["Sin acciones hasta que se pase.", "No Actions until it ends."] },
  slowed: { l: ["Ralentizado", "Slowed"], i: "boot-prints", d: ["Mitad de movimiento y pierdes la acción lenta o la rápida.", "Half movement and lose either your Slow or Fast Action."] },
  blinded: { l: ["Cegado", "Blinded"], i: "sight-disabled", d: ["-3 a las pruebas que dependan de la vista.", "-3 to sight-based tests."] },
  bleeding: { l: ["Desangrándose", "Bleeding Out"], i: "bleeding-wound", d: ["Pierdes 1 de Resistencia al empezar cada asalto. A 0, mueres en 1d6 asaltos sin estabilizar.", "Lose 1 Endurance at the start of each Round. At 0 you die in 1d6 Rounds unless stabilized."] },
  ablaze: { l: ["En llamas", "Ablaze"], i: "flame", d: ["Un ataque de fuego por turno. Se apaga con Reflejos, tuya o de un aliado.", "A fire attack each turn. Put out with a Nimble test, yours or an ally's."] },
  overwatch: { l: ["En guardia", "Overwatch"], i: "crosshair", d: ["Guardas tu acción lenta para actuar en el turno enemigo.", "Your Slow Action is held to act during an enemy's turn."] },
  engaged: { l: ["Trabado", "Engaged"], i: "crossed-swords", d: ["Enemigo a 1 m. Disparar: -1 con pistola, -3 con lo demás.", "Enemy within 1 m. Shooting: -1 with pistols, -3 with anything else."] },
  grappled: { l: ["Agarrado", "Grappled"], i: "grab", d: ["Para soltarte, prueba enfrentada de Calistenia o Cuerpo a cuerpo.", "Break free with an opposed Calisthenics or Close Combat test."] },
  infected: { l: ["Infectado", "Infected"], i: "virus", d: ["Sufres estados al ritmo de la infección hasta recibir tratamiento.", "Suffer Conditions at the infection's pace until treated."] },
  frostbite: { l: ["Congelación", "Frostbite"], i: "snowflake-1", d: ["El frío te quita Resistencia y cansa.", "Cold drains Endurance and causes Weariness."] },
  poisoned: { l: ["Envenenado", "Poisoned"], i: "poison-bottle", d: ["Inconsciente. Mueres en d6 días si el veneno era letal.", "Unconscious. Die in d6 days if the poison was lethal."] },
  starved: { l: ["Hambriento", "Starved"], i: "empty-metal-bucket", d: ["Desmayos. Mueres en 2d6 días y un mes sin comer.", "Falls unconscious periodically. Die in 2d6 days + 1 month without food."] },
  dehydrated: { l: ["Deshidratado", "Dehydrated"], i: "water-drop", d: ["Desmayos. Mueres en d6+2 días sin agua.", "Falls unconscious periodically. Die in d6+2 days without water."] },
  incapacitated: { l: ["Incapacitado", "Incapacitated"], i: "half-dead", d: ["Resistencia a 0: fuera de la escena hasta recuperar un punto.", "Endurance at 0: out of the scene until you regain a point."] },
  dead: { l: ["Caído", "Killed in action"], i: "dog-tag", d: ["", ""] }
};
export const HIT = [["leg", 1, 3], ["arm", 4, 5], ["torso", 6, 9], ["head", 10, 10]], LOCS = { head: ["Cabeza", "Head"], torso: ["Torso", "Torso"], arm: ["Brazo", "Arm"], leg: ["Pierna", "Leg"] };
export const VHIT = [["armament", 1, 2], ["body", 3, 5], ["locomotion", 6, 8], ["engine", 9, 10]], VLOCS = { armament: ["Armamento", "Armament"], body: ["Casco", "Main Body"], locomotion: ["Tren de rodaje", "Locomotion"], engine: ["Motor y depósito", "Engine/Fuel Tank"] };
export const FACES = { front: ["Frontal", "Forward"], sides: ["Lateral", "Sides"], rear: ["Trasero y superior", "Rear & Top"], under: ["Inferior", "Underside"] };

/** Categorías de arma: habilidad que usan. */
export const CATS = {
  pistol: { l: ["Pistola", "Pistol"], sk: "rangedCombat", i: "pistol-gun" }, rifle: { l: ["Fusil", "Rifle"], sk: "rangedCombat", i: "lee-enfield" }, shotgun: { l: ["Escopeta", "Shotgun"], sk: "rangedCombat", i: "winchester-rifle" },
  smg: { l: ["Subfusil", "Submachine gun"], sk: "rangedCombat", i: "thompson-m1" }, assault: { l: ["Fusil de asalto", "Assault rifle"], sk: "rangedCombat", i: "machine-gun-magazine" },
  mg: { l: ["Ametralladora", "Machine gun"], sk: "heavyWeapons", i: "machine-gun" }, rocket: { l: ["Lanzacohetes", "Rocket launcher"], sk: "heavyWeapons", i: "panzerfaust" }, flamer: { l: ["Lanzallamas", "Flamethrower"], sk: "heavyWeapons", i: "flamethrower-soldier" },
  mortar: { l: ["Mortero", "Mortar"], sk: "tech", i: "mortar" }, gun: { l: ["Cañón", "Cannon"], sk: "tech", i: "field-gun" }, mine: { l: ["Mina o carga", "Mine or charge"], sk: "tech", i: "land-mine" },
  grenade: { l: ["Granada", "Grenade"], sk: "calisthenics", i: "grenade" }, melee: { l: ["Cuerpo a cuerpo", "Melee"], sk: "closeCombat", i: "bayonet" }
};
/** Calidades (páginas 137 y 138). n: llevan valor. */
export const QUALITIES = {
  semi: { l: ["Semiautomática", "Semi-Automatic"], d: ["Permite fuego rápido: 3 balas, +1 dado.", "Allows Rapid Fire: 3 rounds, +1 die."] },
  auto: { l: ["Automática", "Automatic"], d: ["Permite ráfaga y fuego automático.", "Allows Burst and Full Auto."] },
  single: { l: ["Un disparo", "Single Shot"], d: ["Cada bala se carga a mano: acción gratuita en un cerrojo.", "Each round is loaded by hand: a Free Action for bolt actions."] },
  reliable: { l: ["Fiable", "Reliable"], d: ["Un percance simple cuesta 2 FUBAR.", "A simple Mishap costs 2 FUBAR."] },
  ap: { l: ["Perforante", "AP"], n: 1, d: ["Atraviesa protección pesada de valor igual o menor y resta dados a la salvación.", "Penetrates Heavy Protection of equal or lower value and reduces the save."] },
  blast: { l: ["Explosión", "Blast"], d: ["Daña a todos en el radio; hasta el doble, con -3 al daño.", "Damages everyone in the radius; up to double, at -3 damage."] },
  thrown: { l: ["Arrojadiza", "Thrown"], d: ["Se lanza con Calistenia.", "Thrown with Calisthenics."] },
  limited: { l: ["Alcance limitado", "Limited Range"], d: ["Sin alcance extremo.", "No Extreme Range."] },
  extended: { l: ["Alcance ampliado", "Extended Range"], d: ["El alcance extremo es cuatro veces el largo.", "Extreme Range is four times Long Range."] },
  dispersal: { l: ["Dispersión", "Dispersal"], d: ["A media distancia o más, -1 al ataque y al daño.", "At Medium range or farther, -1 Bonus and Damage."] },
  noise: { l: ["Silenciada", "Noise-Suppressed"], d: ["Los PNJ deben percibir el disparo.", "NPCs must test Perception to notice the shot."] },
  platform: { l: ["Soporte", "Platform"], d: ["Sin bípode, -2; sin trípode, -5.", "Without its bipod -2; without its tripod -5."] },
  crew: { l: ["Dotación", "Crew"], n: 1, d: ["-1 por cada ayudante que falte.", "-1 per missing crew member."] },
  blazing: { l: ["Incendiaria", "Blazing"], d: ["El blanco inflamable queda en llamas.", "A flammable target is set Ablaze."] },
  terrifying: { l: ["Aterradora", "Terrifying"], n: 1, d: ["La primera vez causa una prueba de estrés con tantos impactos como su valor.", "First use forces a Stress test with as many Auto-Hits as its value."] },
  spray: { l: ["Chorro", "Spray"], d: ["+1 al daño por segundo de combustible, hasta 6. Más de 3 usan las dos acciones. Afecta a 10 m.", "+1 damage per second of fuel, up to 6. More than 3 take both Actions. Affects 10 m."] },
  concussive: { l: ["Conmocionadora", "Concussive"], d: ["+2 al daño en espacios cerrados.", "+2 damage in enclosed spaces."] },
  dangerous: { l: ["Peligrosa", "Dangerous"], d: ["Un percance puede herir a quien la usa o a quien esté cerca.", "A Mishap may injure the user or bystanders."] },
  field: { l: ["Artillería de campaña", "Field Artillery"], d: ["Sin línea de visión. Un observador suma sus éxitos; +1 acumulado por corregir el tiro, hasta +3.", "No line of sight needed. A spotter adds successes; cumulative +1 per correction, up to +3."] },
  jab: { l: ["Golpe rápido", "Jab"], d: ["Puede ir a la cabeza sin el penalizador por apuntar a una zona.", "May target the Head without the Called Shot modifier."] },
  mine: { l: ["Mina", "Mine"], d: ["Oculta: Percepción para verla y Técnica para desactivarla.", "Hidden: Perception to spot, Tech to disarm."] },
  smoke: { l: ["Humo", "Smoke"], d: ["Llena una zona: -3 a la visibilidad 1d3 asaltos, luego -2 y luego -1.", "Fills a Zone: -3 visibility for 1d3 rounds, then -2, then -1."] },
  tech: { l: ["Técnica", "Tech"], d: ["Se usa con Técnica.", "Uses the Tech skill."] }
};
/** Modos de fuego: dados directos, dados de supresión. */
export const MODES = { ss: { l: ["Tiro a tiro", "Single shot"], d: 0 }, rf: { l: ["Fuego rápido", "Rapid Fire"], d: 1, s: 2 }, burst: { l: ["Ráfaga", "Burst"], d: 2, s: 3 }, fa: { l: ["Automático", "Full Auto"], d: 3, s: 4 } };
export const BANDS = { engaged: { l: ["Trabado", "Engaged"], m: 0 }, short: { l: ["Corto", "Short"], m: 0 }, medium: { l: ["Medio", "Medium"], m: -1 }, long: { l: ["Largo", "Long"], m: -2 }, extreme: { l: ["Extremo", "Extreme"], m: -3 }, out: { l: ["Fuera de alcance", "Out of range"], m: 0 } };
/** Munición de cañón (página 128). */
export const SHELLS = { ap: { l: ["Perforante (AP)", "Armor Piercing (AP)"] }, he: { l: ["Alto explosivo (HE)", "High Explosive (HE)"], dmg: 1, blast: 15, medioAP: true }, aps: { l: ["Subcalibrada (APS), Reino Unido", "Sabot (APS), UK"], ap: 1, medioAlcance: true }, wp: { l: ["Fósforo blanco (WP)", "White Phosphorous (WP)"], sinBlast: true, blazing: true }, pz40: { l: ["Panzergranate 40, Alemania", "Panzergranate 40, German"], ap: 1, limited: true } };
/** Cobertura (página 97): tipo, valor, puntos. */
export const COVERS = {
  none: { l: ["Sin cobertura", "No cover"], v: 0 }, prone: { l: ["Cuerpo a tierra contra explosión", "Prone vs. blast"], v: 3 }, bushes: { l: ["Valla ligera o arbustos", "Light fence or bushes"], v: 1, hp: 1 }, wood: { l: ["Tabique o puerta de madera", "Light wooden wall or door"], v: 2, hp: 3 },
  hedge: { l: ["Seto denso", "Dense hedgerow"], v: 3, hp: 2 }, alu: { l: ["Chapa de aluminio", "Aluminum siding or door"], v: 4, hp: 4 }, sandbag: { l: ["Saco terrero", "Sandbag"], v: 1, h: 1, hp: 1 }, stucco: { l: ["Muro de estuco y cemento", "Stucco and cement wall"], v: 2, h: 1, hp: 6 },
  heavywood: { l: ["Muro o puerta de madera maciza", "Heavy wooden wall or door"], v: 3, h: 1, hp: 5 }, sandbags: { l: ["Muro de sacos terreros", "Sandbag wall"], v: 4, h: 1, hp: 5 }, tree: { l: ["Tronco macizo", "Solid tree trunk"], v: 4, h: 1, hp: 6 }, brick: { l: ["Muro de ladrillo", "Brick and mortar wall"], v: 5, h: 1, hp: 8 },
  stone: { l: ["Muro de piedra", "Heavy stone wall"], v: 6, h: 1, hp: 7 }, concrete: { l: ["Muro de hormigón", "Concrete wall"], v: 8, h: 1, hp: 8 }, steel: { l: ["Estructura de acero", "Steel structure"], v: 10, h: 1, hp: 10 }, casemate: { l: ["Casamata", "Defensive casemate"], v: 12, h: 1, hp: 10 }
};
export const DIFFICULTY = { brutal: { l: ["Realismo brutal (+0)", "Brutal Realism (+0)"], n: 0 }, gritty: { l: ["Crudo, por defecto (+1)", "Default Gritty (+1)"], n: 1 }, heroic: { l: ["Heroico de Hollywood (+2)", "Hollywood Heroic (+2)"], n: 2 } };
/** Usos de Golpes de Suerte y FUBAR que no salen ya en una tarjeta (página 59). */
export const LUCKY = { react: ["Reaccionar: acción rápida para parar, esquivar, echarte al suelo o cubrirte", "React: a Fast Action to parry, dodge, hit the dirt or take cover"], suppression: ["Quitarte la supresión", "Remove your Suppression"], plot: ["Cambiar un detalle menor de la trama", "Change a minor plot point"], damage: ["Repetir una tirada de daño", "Re-roll a damage roll"], critical: ["Repetir un resultado crítico", "Re-roll a critical result"], hit: ["Impactos fortuitos al suprimir: 1d6 por éxito, impacta con 6", "Lucky suppression hits: 1d6 per success, hits on 6"] };
export const FUBAR = { push: [1, ["Forzar la tirada de un PNJ", "Push an NPC roll"]], dice: [1, ["Dos dados más para un PNJ", "Two extra dice for an NPC"]], react: [1, ["Un PNJ reacciona", "An NPC reacts"]], damage: [1, ["Repetir una tirada de daño", "Re-roll a damage roll"]], condition: [1, ["Imponer un estado, sin perder Resistencia", "Impose a Condition, without END loss"]], jam: [1, ["Arma encasquillada (2 si es fiable)", "Weapon jam (2 if Reliable)"]], calamity: [3, ["Avería grave que puede herir", "Calamitous malfunction that may injure"]], badluck: [1, ["Mala suerte: de 1 a 3 según su gravedad", "Bad luck event: 1 to 3 depending on severity"]], permanent: [1, ["Riesgo de lesión permanente tras un crítico (opcional)", "Risk of a Permanent Injury after a critical (optional)"]] };
export const NATIONS = { us: ["Estados Unidos", "United States"], uk: ["Reino Unido", "United Kingdom"], ger: ["Alemania", "Germany"], spn: ["España", "Spain"], bel: ["Bélgica", "Belgium"], ity: ["Italia", "Italy"], frh: ["Francia", "France"], com: ["Común", "Common"], can: ["Canadá", "Canada"], dut: ["Países Bajos", "Netherlands"], pol: ["Polonia", "Poland"], ire: ["Irlanda", "Ireland"], cwl: ["Commonwealth", "Commonwealth"] };
export const RANKS = { us: ["Private", "Private First Class", "Corporal", "Technician 5th Grade", "Sergeant", "Technician 4th Grade", "Staff Sergeant", "Technician 3rd Grade", "Technical Sergeant", "Master Sergeant", "Second Lieutenant", "First Lieutenant", "Captain", "Major", "Lieutenant Colonel", "Colonel"], uk: ["Private", "Lance Corporal", "Corporal", "Sergeant", "Staff Sergeant", "Platoon Sergeant Major", "Company Sergeant Major", "Regimental Sergeant Major", "Second Lieutenant", "First Lieutenant", "Captain", "Major", "Lieutenant Colonel", "Colonel"], ger: ["Schütze", "Oberschütze", "Gefreiter", "Obergefreiter", "Unteroffizier", "Unterfeldwebel", "Feldwebel", "Oberfeldwebel", "Leutnant", "Oberleutnant", "Hauptmann", "Major"] };
/** Coste de los avances (página 52). */
export const XP = { skill: 5, skillOver: 7, spec1: 5, spec2: 7, talent: 7 };

registraDatos({ RANKS });
