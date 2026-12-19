// Keep data.js as the editorial source. Omit the four News-only tables from the initial script, and
// move each Timeline event's body text (about 33 KB gzip) into a script the Timeline tab loads on open.
import {readFileSync, writeFileSync} from 'node:fs';
import {loadData} from './build-seo.mjs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir=new URL('../docs/js/',import.meta.url),full=readFileSync(new URL('data.js',dir),'utf8'),d=loadData(),names=['reception','media','voices','voiceThemes'];
const start=full.indexOf('  const reception = '),end=full.indexOf('  const comments = ',start),block=full.slice(start,end);
assert.deepEqual([...block.matchAll(/^  const (\w+) = /gm)].map(m=>m[1]),names,'News-only declarations have moved');
// The Overview, the masthead and the swimlane read only an event's date, kind, track and title.
const tStart=full.indexOf('  const timeline = '),tEnd=full.indexOf('  const toplines = ',tStart);
assert.ok(tStart>0&&tEnd>tStart&&tEnd<start,'the timeline declaration has moved');
assert.ok(d.timeline.every(e=>typeof e.body==='string'),'every timeline event needs a body');
const lean=d.timeline.map(({body,...rest})=>rest);
const core=(full.slice(0,tStart)+'  const timeline = '+JSON.stringify(lean)+';\n\n'+full.slice(tEnd,start)+full.slice(end))
  .replace('regional, reception, media, voices, voiceThemes, comments','regional, comments');
// The Discourse tab's linked index (tools/build-discourse-index.mjs) rides in the same lazy file.
const {items:discourse,groupLabels,themeLabels}=JSON.parse(readFileSync(new URL('../sources/discourse/index.json',import.meta.url),'utf8'));
const extra='Object.assign(window.FERC_DATA,'+JSON.stringify({...Object.fromEntries(names.map(n=>[n,d[n]])),discourse,discourseLabels:{groups:groupLabels,themes:themeLabels}})+');\n';
// Bodies are matched to events by position and by title, so a stale cached pair fails loud.
const bodies='(function(){var t=window.FERC_DATA.timeline,b='+JSON.stringify(d.timeline.map(e=>[e.title,e.body]))+
  ';if(t.length!==b.length)throw Error("timeline-data.js does not match core-data.js");'+
  'b.forEach(function(x,i){if(t[i].title!==x[0])throw Error("timeline-data.js does not match core-data.js");t[i].body=x[1];});})();\n';
const ctx=vm.createContext({window:{}});vm.runInContext(core,ctx);for(const n of names)assert.ok(!(n in ctx.window.FERC_DATA));
assert.ok(ctx.window.FERC_DATA.timeline.every(e=>!('body' in e)),'core-data.js still carries timeline bodies');
vm.runInContext(extra,ctx);vm.runInContext(bodies,ctx);assert.ok(ctx.window.FERC_DATA.discourse.length,'empty discourse index');for(const [key,value] of Object.entries(d)){
 // A timeline event gets its body last, so compare events with sorted keys; order elsewhere (tracks) is meaningful.
 const encode=v=>JSON.stringify(v,(k,x)=>typeof x==='function'?x.toString():key==='timeline'&&x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
 assert.equal(encode(ctx.window.FERC_DATA[key]),encode(value),'Payload differs for '+key);
}
for(const [n,t] of [['core-data.js',core],['news-data.js',extra],['timeline-data.js',bodies]]){const url=new URL(n,dir);if(process.argv.includes('--check'))assert.equal(readFileSync(url,'utf8'),t,n+' needs rebuilding');else writeFileSync(url,t);}
console.log('Verified initial, News and Timeline data against data.js.');
