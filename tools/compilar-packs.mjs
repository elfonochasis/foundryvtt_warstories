// Compila los compendios (tools/contenido.mjs) al formato LevelDB de Foundry. Uso: node tools/compilar-packs.mjs [carpeta]
import { compilePack } from "@foundryvtt/foundryvtt-cli";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PACKS, documentos } from "./contenido.mjs";

const destino = path.resolve(process.argv[2] ?? new URL("../packs", import.meta.url).pathname);
fs.rmSync(destino, { recursive: true, force: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "packs-"));
for (const pack of PACKS) {
  const docs = documentos(pack), origen = path.join(tmp, pack.name);
  fs.mkdirSync(origen);
  for (const d of docs) fs.writeFileSync(path.join(origen, `${d._id}.json`), JSON.stringify(d));
  await compilePack(origen, path.join(destino, pack.name), { log: false });
  console.log(`✔ ${pack.name}: ${pack.docs.length}`);
}
fs.rmSync(tmp, { recursive: true });
