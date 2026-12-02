// Garante que os dados de teste locais (banco D1 e arquivos R2 simulados) fiquem
// FORA da pasta do projeto, em ../vemdestories-dados-locais.
//
// Por quê: o simulador da Cloudflare grava nesses arquivos o tempo todo. Se eles
// ficassem dentro do projeto, o Next acharia que o código mudou e recarregaria a
// página sem parar (o vídeo de capa, por exemplo, nunca conseguiria tocar).
//
// Roda sozinho antes de "npm run dev", "npm run seed" etc. Na primeira vez, se
// encontrar os dados no lugar antigo (.wrangler/state), move para o lugar novo.
import { existsSync, mkdirSync, renameSync, cpSync, rmSync } from "node:fs";
import { resolve } from "node:path";

export const LOCAL_STATE = resolve(process.cwd(), "..", "vemdestories-dados-locais");

const old = resolve(process.cwd(), ".wrangler", "state");

if (existsSync(resolve(old, "v3")) && !existsSync(resolve(LOCAL_STATE, "v3"))) {
  mkdirSync(LOCAL_STATE, { recursive: true });
  try {
    renameSync(resolve(old, "v3"), resolve(LOCAL_STATE, "v3"));
  } catch {
    // outra unidade de disco: copia e depois apaga
    cpSync(resolve(old, "v3"), resolve(LOCAL_STATE, "v3"), { recursive: true });
    rmSync(resolve(old, "v3"), { recursive: true, force: true });
  }
  console.log(`Dados de teste movidos para ${LOCAL_STATE}`);
} else {
  mkdirSync(LOCAL_STATE, { recursive: true });
}
