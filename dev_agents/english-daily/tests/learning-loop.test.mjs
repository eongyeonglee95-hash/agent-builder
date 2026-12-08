import test from 'node:test';
import assert from 'node:assert/strict';
import {unfinishedEntry,recallForDate,revisionPair,practiceWeek} from '../dist/learning-loop.mjs';
const record = date => ({id:`${date}:daily`,date,review:{next_practice:{question:'What did you notice today?'}}});
const entry = (date,extra={}) => ({date,topicId:'daily',answers:['I noticed a small change.','','',''],...extra});
test('return cue resumes the most recent unfinished writing, not an older abandoned draft',()=>{
 const first=entry('2026-12-05'),latest=entry('2026-12-07');
 assert.equal(unfinishedEntry({first,latest},'2026-12-08'),latest);
 latest.completed=true;assert.equal(unfinishedEntry({first,latest},'2026-12-08'),null);
 assert.equal(unfinishedEntry({today:entry('2026-12-08')},'2026-12-08'),null);
});
test('recall resurfaces due personal practice, holds today’s draft, and excludes future writing',()=>{
 const older=record('2026-12-01'),recent=record('2026-12-07'),future=record('2026-12-10');
 assert.equal(recallForDate([recent,older,future],{},'2026-12-08'),older);
 const recalls={[`2026-12-07:${older.id}`]:'I remembered the phrase.'};
 assert.equal(recallForDate([recent,older],recalls,'2026-12-08'),recent);
 recalls[`2026-12-08:${recent.id}`]='I tried it again.';
 assert.equal(recallForDate([older,recent],recalls,'2026-12-08'),recent);
 assert.equal(recallForDate([future],{},'2026-12-08'),null);
 assert.equal(recallForDate([older],{[`2026-12-07:${older.id}`]:' '},'2026-12-08'),older);
});
test('visible revision evidence uses saved personal revisions and immutable original, never an unsaved or identical rewrite',()=>{
 const saved=entry('2026-12-07',{assessmentSubmission:{answers:['I goes walking.','','','']},revision:'I go walking.',revisionSavedAt:'2026-12-07T12:00:00Z'});
 assert.equal(revisionPair(saved).before,'I goes walking.');
 assert.equal(revisionPair({...saved,revisionSavedAt:null}),null);
 assert.equal(revisionPair({...saved,revision:'I goes walking.'}),null);
});
test('seven-day practice counts calendar days and real content; duplicates and empty drafts add nothing',()=>{
 const a=entry('2026-12-07'),b=entry('2026-12-07'),blank=entry('2026-12-08',{answers:[' ','','','']});
 const days=practiceWeek({a,b,blank,future:entry('2026-12-09')},{'2026-12-08:2026-12-01:daily':'I tried the phrase.'},'2026-12-08');
 assert.equal(days.length,7);assert.equal(days[0].date,'2026-12-02');assert.equal(days.filter(d=>d.written).length,1);assert.equal(days.at(-1).recalled,true);assert.equal(days.at(-1).revised,false);
});
