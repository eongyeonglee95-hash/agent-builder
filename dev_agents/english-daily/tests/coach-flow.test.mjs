import test from 'node:test';
import assert from 'node:assert/strict';
import {WritingArchive,validateSubmission} from '../lib/archive.mjs';
import {EnglishCoach} from '../lib/coach.mjs';

test('async storage completes Agent retrieval, stores one immutable review, and reuses it',async()=>{
 const archive=new WritingArchive(':memory:');let calls=0,deleted=0,charged=0;
 const vector=Array.from({length:512},(_,i)=>i===0?1:0);
 const review={summary:'Fixture feedback.',scores:null,strengths:['Fixture strength.'],corrections:[],next_practice:{focus:'Fixture',question:'What do you do after work?',hint:'I usually…'},comparison:{summary:'Earlier practice.',reference_ids:[],comparable:false},reading_context:{summary:'',reference_ids:[]}};
 const client={embeddings:{create:async req=>({data:(Array.isArray(req.input)?req.input:[req.input]).map((_,index)=>({index,embedding:vector}))})},beta:{agents:{sessions:{
  create:async request=>{
   calls++;
   const past=await request.toolHandlers.search_past_writing();assert.equal(past.sources.length,1);
   const history=await request.toolHandlers.get_learning_history();assert.equal(history.records.length,1);
   await request.toolHandlers.search_reading_articles();
   return{controller:{abort(){}},withResultCollection(){},async *[Symbol.asyncIterator](){yield{type:'agent.session.created',session:{id:'fixture-session'}};yield{type:'agent.session.turn.started',turn:{id:'fixture-turn'}};},async finalResult(){return{session_id:'fixture-session',turn_id:'fixture-turn',turn:{status:'completed'},output_text:JSON.stringify(review)}}};
  },delete:async()=>{deleted++;}
 }}}};
 try{
  const prior=validateSubmission({date:'2026-12-07',topicId:'daily',title:'Daily',answers:['I like taking a walk after work.','','','']});
  await archive.saveOriginal(prior);await archive.setEmbedding(prior.id,vector);await archive.saveReview(prior.id,review,'old-fixture');
  const coach=new EnglishCoach(archive,{},client);coach.authorizeUsage=async()=>{charged++;};
  const raw={date:'2026-12-08',topicId:'daily',title:'Daily',answers:['I enjoy walking in the morning before work.','','','']};
  const result=await coach.review(raw);assert.equal(result.history.length,2);assert.equal(result.review.scores,null);assert.ok(Array.isArray(result.readingSources));
  assert.deepEqual((await coach.review(raw)).review,result.review);assert.equal(calls,1);assert.equal(deleted,1);assert.equal(charged,1);
  await assert.rejects(coach.review({...raw,answers:['I changed my original after receiving feedback.','','','']}),/original_conflict/);
 }finally{await archive.close();}
});
