import fs from 'node:fs/promises';import path from 'node:path';import {createServer} from 'node:http';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {chromium} from '/opt/homebrew/lib/node_modules/playwright/index.mjs';
import {balancedSingleAnswerPositions,shuffledAnswers} from '/Users/fe/Projects/flutter/MasteryExamPrep.com/scripts/lib/public-answer-options.mjs';
const root='/Users/fe/Projects/flutter/PathToScrubs.com', build=path.join(root,'public'), out=process.argv[2], live=process.argv[3];await fs.mkdir(out,{recursive:true});
const plan=JSON.parse(await fs.readFile(path.join(root,'docs/public-samples/cpnre-vignette-initial-20261226.json')));const source=JSON.parse(await fs.readFile(path.join(root,plan.sourcePath)));const selected=plan.cases.map(c=>source.find(s=>s.id===c.caseId));const positions=balancedSingleAnswerPositions(selected.flatMap(c=>c.questions),plan.seed);
let n=0;const expectRows=selected.flatMap(c=>c.questions.map(q=>{const list=shuffledAnswers(q,`${plan.seed}:${c.id}:${q.id}`,positions.get(n++));return {caseId:c.id,questionId:q.id,correct:String.fromCharCode(65+list.findIndex(a=>a.isCorrect)),answers:list};}));
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.woff':'font/woff','.pdf':'application/pdf'};let server,base=live;
if(!live){server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');let f=path.join(build,decodeURIComponent(u.pathname));if(!f.startsWith(build))throw new Error('scope');if((await fs.stat(f)).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;}
const uri='/exams/cpnre/linked-cases/sample-cases/';const cases=[];
const browser=await chromium.launch({headless:true});let contexts=0;
try{
 for(const [width,height] of [[320,568],[390,844],[1280,900]])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height},colorScheme:theme}); contexts++;
  const page=await context.newPage(); const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(base+uri,{waitUntil:'networkidle'});assert.equal(response.status(),200);
  await page.evaluate(theme=>{document.documentElement.dataset.bsTheme=theme;},theme);
  assert.equal(await page.locator('h3[id^=case-]').count(),4);
  assert.equal(await page.locator('details.practice-answer').count(),16);assert.equal(await page.locator('.mastery-public-question-diagram').count(),2);
  assert(await page.locator('a[href*="#/topic-selection/cpnre-vignette"]').count()>0);
  const detail=page.locator('details.practice-answer');const renderedKeys=[];
  for(let i=0;i<16;i++){const el=detail.nth(i);await el.locator('summary').click();const text=await el.innerText();const found=text.match(/Best answer:\s*([A-D])/);assert(found, 'Missing displayed key');assert.equal(found[1],expectRows[i].correct);assert.equal((text.match(/[A-D] — (Correct|Incorrect):/g)||[]).length,4);renderedKeys.push({questionId:expectRows[i].questionId,caseId:expectRows[i].caseId,key:found[1]});}
  await page.waitForFunction(()=>document.querySelectorAll('.katex').length>0);
  const math=await page.locator('.katex').count();const ml=await page.locator('.katex .katex-mathml math').count();assert.equal(math,ml);assert.equal(await page.locator('.katex-error').count(),0);
  const diagramRows=[];
  for(let j=0;j<2;j++){
   const fig=page.locator('.mastery-public-question-diagram').nth(j), viewport=fig.locator('.mastery-public-question-diagram__viewport');
   await fig.scrollIntoViewIfNeeded();const metrics=await viewport.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,svgWidth:el.querySelector('svg').getBoundingClientRect().width,alt:el.getAttribute('aria-label'),theme:document.documentElement.dataset.bsTheme,labels:[...el.querySelectorAll('svg text')].map(t=>({text:t.textContent,fill:getComputedStyle(t).fill,fontSize:getComputedStyle(t).fontSize}))}));
   assert(metrics.alt && metrics.labels.length);assert.equal(metrics.theme,theme);
   const png=path.join(out,`${width}-${theme}-diagram${j}-left.png`);await page.screenshot({path:png});
   if(metrics.scrollWidth>metrics.width+1){
    await viewport.focus();await viewport.press('End');await viewport.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
    // Screenshot after each actual scroll endpoint.
    await page.screenshot({path:path.join(out,`${width}-${theme}-diagram${j}-right.png`)});
   }
   const raw=await fig.locator('a[href$=".svg"]').getAttribute('href');const data=await page.request.get(new URL(raw,base+uri).href);assert.equal(data.status(),200);assert.match(data.headers()['content-type'],/image\/svg/);const hash=crypto.createHash('sha256').update(await data.body()).digest('hex');assert(raw.includes(hash));
   diagramRows.push({metrics,raw,hash});
  }
  const firstmath=page.locator('.katex').first();await firstmath.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,`${width}-${theme}-math.png`)});
  assert((await page.evaluate(()=>document.documentElement.scrollWidth))<=width+2,'Page horizontal overflow');
  assert.deepEqual(errors,[]);
  cases.push({width,height,theme,renderedKeys,math,mathML:ml,diagramRows,pageErrors:errors});await context.close();
 }
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
const result={atUtc:new Date().toISOString(),base,route:uri,verifiedCases:4,verifiedQuestions:16,contextsClosed:contexts,browserClosed:true,serverClosed:!live,results:cases};await fs.writeFile(path.join(out,'report.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({verifiedCases:4,verifiedQuestions:16,contexts,diagramSurfaces:cases.length*2,math:cases.map(c=>c.math)}));
