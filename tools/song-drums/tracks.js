// Every song ORBIT ships, as JSON, for the two Python steps.
global.window={}; require('../../js/tracks-manifest.js'); const a=window.ORBIT_TRACKS; require('../../js/songs-ai.js'); const b=window.ORBIT_TRACKS;
const seen={}; [...b,...a].forEach(t=>{ if(!seen[t.id]) seen[t.id]=t; });
console.log(JSON.stringify(Object.values(seen).map(t=>({id:t.id,title:t.title,style:t.style,bpm:t.bpm,first:t.first,lead:t.lead||0,bars:t.bars,duration:t.duration,file:t.file,sections:t.sections,made:t.made||'beat',backbeat:t.backbeat,sub:t.sub}))));
