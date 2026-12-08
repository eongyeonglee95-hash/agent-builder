import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';

// Cloud containers need no file outside this app. Local shared credentials remain supported.
export function loadEnvironment(root, processEnvironment=process.env) {
  const result={};
  for(const file of ['../.env.local','.env','.env.local']) {
    const path=resolve(root,file);
    if(existsSync(path))Object.assign(result,parseEnv(readFileSync(path,'utf8')));
  }
  return{...result,...processEnvironment};
}
