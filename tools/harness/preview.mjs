import {createServer} from 'node:http';
import {servePreview} from './preview-handler.mjs';

const port=Number(process.env.HARNESS_PORT||4206);
createServer((req,res)=>servePreview(req,res,req.url)).listen(port,'127.0.0.1',()=>console.log('하네스 모의 실행 http://127.0.0.1:'+port+'/'));
