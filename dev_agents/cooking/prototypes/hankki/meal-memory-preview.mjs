import {readFile} from 'node:fs/promises';
import {Store} from '../../lib/store.mjs';
import {MealMemory, memoryErrors} from '../../lib/meal-memory.mjs';
import {fixtureTime, memoryFixture, seedMemory} from '../../scripts/meal-memory-fixture.mjs';

export async function memoryPreview(port) {
  const store=new Store(':memory:');
  const newHousehold=new Store(':memory:');
  seedMemory(store, await memoryFixture());
  // Development questions always stay on this machine.
  const memory=new MealMemory({MEAL_MEMORY_MODEL_PORT:port});
  const html=await readFile(new URL('./meal-memory.html',import.meta.url));
  return async (request, pathname, send) => {
    if (pathname==='/meal-memory' && ['GET','HEAD'].includes(request.method)) {
      return send(200,request.method==='HEAD'?'':html,'text/html; charset=utf-8');
    }
    const json=(status,value)=>send(status,JSON.stringify(value),'application/json');
    if (request.method!=='POST') return json(405,{error:'not_allowed'});
    const {origin,host}=request.headers;
    if ((origin && origin!=='http://'+host) || !/^(127\.0\.0\.1|localhost):\d+$/.test(host) ||
        !request.headers['content-type']?.startsWith('application/json')) return json(403,{error:'not_allowed'});
    try {
      const chunks=[];let bytes=0;
      for await(const chunk of request){bytes+=chunk.length;if(bytes>4000)return json(413,{error:'too_large'});chunks.push(chunk)}
      const input=JSON.parse(Buffer.concat(chunks).toString());
      return json(200,await memory.ask(input?.household==='new'?newHousehold:store,input?.question,fixtureTime));
    } catch(error) {
      const code=error instanceof SyntaxError?'invalid_request':error.message;
      return json(memoryErrors[code] || 500,{error:memoryErrors[code]?code:'server_error'});
    }
  };
}
