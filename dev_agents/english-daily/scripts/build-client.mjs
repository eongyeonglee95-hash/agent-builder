import { build } from 'esbuild';
await build({stdin:{contents:'export { createClient } from "@supabase/supabase-js";',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',minify:true,outfile:'dist/vendor/supabase.js',legalComments:'linked'});
console.log('Built the local Supabase browser bundle.');
