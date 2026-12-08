// Scheduling is a product heuristic, not a proficiency or mastery estimate.
const day = value => Math.floor(Date.parse(`${value}T12:00:00Z`) / 86400000);
const hasWriting = entry => entry.answers?.some(text => text.trim());
const joined = answers => (answers || []).filter(text => text.trim()).join('\n\n').trim();
export function unfinishedEntry(entries, date) {
  const latest = Object.values(entries).filter(entry => entry.date < date && hasWriting(entry))
    .sort((a,b) => b.date.localeCompare(a.date) || (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
  return latest && !latest.completed && !latest.assessmentSubmission ? latest : null;
}
export function recallForDate(history, recalls, date) {
  const candidates = history.filter(row => row.date < date && row.review?.next_practice?.question);
  // A started exercise stays put throughout the day, including after reload.
  const started = candidates.find(row => recalls[`${date}:${row.id}`]?.trim());
  if (started) return started;
  return candidates.map(row => {
    const practiced = Object.entries(recalls).filter(([key,text]) => key.endsWith(`:${row.id}`) && key.slice(0,10) < date && text.trim()).map(([key]) => key.slice(0,10)).sort();
    const last = practiced.at(-1) || row.date;
    const interval = [1,3,7,14][Math.min(practiced.length,3)];
    return {row, overdue:day(date)-day(last)-interval};
  }).filter(item => item.overdue >= 0).sort((a,b) => b.overdue-a.overdue || a.row.date.localeCompare(b.row.date) || a.row.id.localeCompare(b.row.id))[0]?.row || null;
}
export function revisionPair(entry) {
  const before = joined(entry.assessmentSubmission?.answers || entry.firstSubmission?.answers);
  const after = entry.revision?.trim();
  return before && after && entry.revisionSavedAt && before !== after ? {before,after,date:entry.date,topicId:entry.topicId} : null;
}
export function practiceWeek(entries, recalls, date) {
  const end = day(date);
  return Array.from({length:7},(_,i) => {
    const key = new Date((end-6+i)*86400000).toISOString().slice(0,10);
    const records = Object.values(entries).filter(entry => entry.date === key);
    return {date:key,written:records.some(hasWriting),revised:records.some(entry => Boolean(revisionPair(entry))),recalled:Object.entries(recalls).some(([id,text]) => id.startsWith(`${key}:`) && text.trim())};
  });
}
