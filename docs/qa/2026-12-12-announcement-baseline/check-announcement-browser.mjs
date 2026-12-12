import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
const [build,manifestFile,output,originArg]=process.argv.slice(2);assert(build&&manifestFile&&output);
const manifest=JSON.parse(await fs.readFile(manifestFile));await fs.mkdir(output,{recursive:true});
let pw;try{pw=await import('playwright');}catch{pw=await import(pathToFileURL('/opt/homebrew/lib/node_modules/playwright/index.mjs'));}
const root=path.resolve(build), report={checkedAtUtc:new Date().toISOString(),scope:'Updates pages, hub discovery, stable first-sample anchors, card inheritance; no app runtime or question semantic review',checks:[],screenshots:[],cleanup:{contextsClosed:0,browserClosed:false,serverClosed:false}};
const server=createServer(async(req,res)=>{try{let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);assert(f.startsWith(root+path.sep)||f===root);if((await fs.stat(f)).isDirectory())f=path.join(f,'index.html');const ext=path.extname(f);res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.json':'application/json'})[ext]??'application/octet-stream'});res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end('Missing');}});
let browser,context,base;
try{
 if(originArg)base=originArg;else{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));base='http://127.0.0.1:'+server.address().port;}
 browser=await pw.chromium.launch({headless:true});
 for(const width of [1280,390]){
  context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1});
  await context.route('https://www.googletagmanager.com/**',route=>route.fulfill({contentType:'text/javascript',body:''}));
  const page=await context.newPage();
  for(const exam of manifest.exams){
   const row={examId:exam.examId,width};
   try{
    const hub=new URL(exam.hubUrl).pathname,updates=new URL(exam.canonicalUpdateUrl).pathname,sample=new URL(exam.sampleUrl);
    await page.goto(base+hub,{waitUntil:'load'});assert.equal(await page.locator('nav[aria-labelledby="study-resources"] a[href="'+updates+'"]').innerText(),'Updates & Feedback');
    await page.goto(base+updates+'#'+exam.updateAnchor,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('h1').innerText(),exam.card.title);assert(await page.locator('#'+exam.updateAnchor).isVisible());
    assert.match(await page.locator('main').innerText(),/300 original/);assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'),exam.card.imageUrl);
    assert.equal(await page.locator('a[href="/app/#/quiz-setup/'+exam.examId+'"]').count(),1);
    assert.equal(await page.locator('a[href="mailto:support@pathtoscrubs.com"]').count(),1);
    const measure=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert(measure.scroll<=measure.viewport+2);
    if((width===1280&&exam.examId==='ati-teas-7')||(width===390&&exam.examId==='kaplan-knat')){const name=width+'-'+exam.examId+'-updates.png';await page.screenshot({path:path.join(output,name),fullPage:true});report.screenshots.push(name);}
    await page.goto(base+sample.pathname+sample.hash,{waitUntil:'load'});assert.equal(await page.locator(sample.hash).innerText(),'Question 1');assert(await page.locator(sample.hash).isVisible());assert.equal(await page.locator('#question-1').count(),1);
    row.status='PASS';row.updateAnchorVisible=true;row.hubLink=true;row.firstSampleAnchor=sample.hash;row.legacyAnchorPreserved=true;row.count=300;row.cardInherited=true;
   }catch(e){row.status='FAIL';row.error=e.message;}report.checks.push(row);
  }
  await context.close();context=undefined;report.cleanup.contextsClosed++;
 }
}catch(e){report.setupError=e.message;}
finally{
 if(context){await context.close();report.cleanup.contextsClosed++;}if(browser){await browser.close();report.cleanup.browserClosed=!browser.isConnected();}
 if(server.listening){server.closeAllConnections();await new Promise(ok=>server.close(ok));}report.cleanup.serverClosed=!server.listening;
 report.status=!report.setupError&&report.checks.length===8&&report.checks.every(c=>c.status==='PASS')&&report.cleanup.browserClosed&&report.cleanup.serverClosed?'PASS':'FAIL';
 await fs.writeFile(path.join(output,'announcement-browser.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,checks:report.checks.length,errors:report.checks.filter(c=>c.status!=='PASS'),cleanup:report.cleanup}));process.exitCode=report.status==='PASS'?0:1;
}
