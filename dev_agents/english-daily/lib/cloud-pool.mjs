import { Pool } from 'pg';
export function cloudPool(env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  let url;
  try { url=new URL(env.DATABASE_URL); } catch { throw new Error('Invalid DATABASE_URL'); }
  if(!['postgres:','postgresql:'].includes(url.protocol))throw new Error('DATABASE_URL must use PostgreSQL');
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
  const pool=new Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true,...(env.DATABASE_CA?{ca:env.DATABASE_CA}:{})},max:5,connectionTimeoutMillis:15000,idleTimeoutMillis:30000});
  pool.on('error',()=>console.error(JSON.stringify({event:'database_connection_failed'})));
  return pool;
}
