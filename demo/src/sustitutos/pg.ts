import { root } from '../base';
// Lo usa scripts/sembrar.mjs, que carga los mismos datos de demostración que la versión local.
class Client { constructor(_?: string) {} async connect() {} async end() {} async query(t: string, v?: unknown[]) { return { rows: await root(t, v) }; } }
export default { Client };
