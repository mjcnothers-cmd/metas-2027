import { localRepo } from './local-repo';
import type { Repo } from './repo';

/** Os dados ficam apenas neste dispositivo (armazenamento local do navegador). Sem servidores externos. */
export const repo: Repo = localRepo;
