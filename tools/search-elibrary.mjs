// eLibrary's general search, for finding filings on dockets the sweep does not track yet. It loads the search
// page in a real Chrome and posts to the page's own API. Unquoted words are ORed (990 hits for large load);
// quote a phrase to get a usable list. Usage:
//   node tools/search-elibrary.mjs OUT.json 2026-11-13 2026-11-20 '"large load"' [page-size]
import {createRequire} from "node:module";
import {writeFile} from "node:fs/promises";
const {chromium}=createRequire(import.meta.url)("playwright");
const [out,start,end,text,size="100"]=process.argv.slice(2);
if(!out||!text||![start,end].every(s=>/^\d{4}-\d\d-\d\d$/.test(s))){console.error('Usage: node tools/search-elibrary.mjs OUT.json START END "text" [page-size]');process.exit(2);}
const browser=await chromium.launch({channel:"chrome",chromiumSandbox:true});
try{
  const page=await browser.newPage();
  let api="";
  page.on("request",r=>{if(/\/api\//.test(r.url())&&!api){api=r.url().split("/api/")[0];}});
  await page.goto("https://elibrary.ferc.gov/eLibrary/search",{waitUntil:"domcontentloaded"});
  await page.waitForTimeout(6000);
  console.error("api base",api||"(none seen)");
  const base=api||"https://elibrary.ferc.gov/eLibrarywebapi";
  const all=[];let total=null;
  for(let cur=1;cur<=30;cur++){
    const body={searchText:text,searchFullText:true,searchDescription:true,dateSearches:[{dateType:"filed_date",startDate:start,endDate:end}],availability:null,affiliations:[],categories:[],libraries:[],accessionNumber:null,eFiling:false,docketSearches:[{docketNumber:"",subDocketNumbers:[]}],resultsPerPage:+size,curPage:cur,classTypes:[],sortBy:"",groupBy:"NONE",idolResultID:"",allDates:false};
    const res=await page.evaluate(async([u,b])=>{const r=await fetch(u,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(b)});const t=await r.text();return {status:r.status,t};},[base+"/api/Search/AdvancedSearch",body]);
    if(res.status!==200){console.error("status",res.status,res.t.slice(0,400));process.exitCode=1;break;}
    const j=JSON.parse(res.t);
    if(cur===1){console.error("keys",Object.keys(j),"hits",j.totalHits??j.TotalHits);total=j.totalHits??j.TotalHits;}
    const hits=j.searchHits||j.SearchHits||j.DataList||[];
    if(cur===1&&hits[0])console.error("hit keys",Object.keys(hits[0]));
    all.push(...hits);
    if(!hits.length||all.length>=(total??0))break;
    await page.waitForTimeout(2000);
  }
  await writeFile(out,JSON.stringify({text,start,end,total,hits:all},null,1));
  console.log(text,"total",total,"got",all.length);
  if(total==null||all.length<total){console.error("incomplete: got "+all.length+" of "+total);process.exitCode=1;}
}finally{await browser.close();}
