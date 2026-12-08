import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadEnvironment } from '../lib/environment.mjs';
import { cloudPool } from '../lib/cloud-pool.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const pool=cloudPool(loadEnvironment(root));
try {
  const client=await pool.connect();
  try {
    await client.query('CREATE SCHEMA IF NOT EXISTS english_daily; CREATE TABLE IF NOT EXISTS english_daily.schema_migrations (name text PRIMARY KEY,hash text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now());');
    for(const name of (await readdir(new URL('../supabase/migrations/',import.meta.url))).filter(n=>/^\d+_[a-z0-9_]+\.sql$/.test(n)).sort()){
      const sql=await readFile(new URL(`../supabase/migrations/${name}`,import.meta.url),'utf8');
      const hash=createHash('sha256').update(sql).digest('hex');
      const previous=(await client.query('SELECT hash FROM english_daily.schema_migrations WHERE name=$1',[name])).rows[0];
      if(previous){if(previous.hash!==hash)throw new Error('migration_changed');continue;}
      await client.query('BEGIN');
      try {
        await client.query(sql.replace(/^\s*BEGIN;/i,'').replace(/COMMIT;\s*$/i,''));
        await client.query('INSERT INTO english_daily.schema_migrations(name,hash) VALUES($1,$2)',[name,hash]);
        await client.query('COMMIT');
      }catch(error){await client.query('ROLLBACK');throw error;}
      console.log(`Applied ${name}`);
    }
  }finally{client.release();}
}catch(error){console.error(error.message==='migration_changed'?'An applied migration changed; create a new migration.':'Cloud migration failed. Check database access and Supabase roles.');process.exitCode=1;}
finally{await pool.end();}
