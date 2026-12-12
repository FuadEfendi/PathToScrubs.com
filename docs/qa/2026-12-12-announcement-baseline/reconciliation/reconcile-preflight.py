from pathlib import Path
from datetime import datetime,timezone
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from email.parser import BytesParser
from email.policy import default
import json,hashlib,urllib.request,tomllib,re,subprocess,xml.etree.ElementTree as ET
r=Path('/Users/fe/Projects/flutter/PathToScrubs.com');w=Path.cwd();q=r/'.local-qa/tasks/release/announcement-baseline-20261212/scrubs-announcement-baseline-20261212'
prior=json.loads((r/'docs/releases/2026-12-12-social-share/immediate-upload-guard.json').read_text())['publicFileHashes'];assert json.loads((q/'full-live-before.json').read_text())['status']=='PASS'
sha=lambda data:hashlib.sha256(data).hexdigest()
current={str(f.relative_to(w/'public')):{'sha256':sha(f.read_bytes()),'bytes':f.stat().st_size} for f in sorted((w/'public').rglob('*')) if f.is_file()}
def get(route):
 req=urllib.request.Request('https://pathtoscrubs.com'+route,headers={'Cache-Control':'no-cache','User-Agent':'PathToScrubs-release-QA/1.0'})
 with urllib.request.urlopen(req,timeout=25) as response:return response.read()
class Styles(HTMLParser):
 def __init__(self,raw):super().__init__();self.entries=[];self.feed(raw)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='link' and a.get('rel')=='stylesheet':self.entries.append((a.get('href'),self.get_starttag_text()))
def primary(raw):
 entries=[x for x in Styles(raw).entries if Path(x[0]).name.startswith('hb.')]
 assert len(entries)==1,entries
 return entries[0]
oldHome=get('/').decode();newHome=(w/'public/index.html').read_text();oldhref,_=primary(oldHome);newhref,_=primary(newHome);oldcss=oldhref.lstrip('/');newcss=newhref.lstrip('/')
assert oldcss in prior and newcss in current
old=get(oldhref);new=(w/'public'/newcss).read_bytes();pattern=rb'[^{}]*cheat-sheet-notes[^{}]*\{[^{}]*\}'
removed=re.findall(pattern,new);assert len(removed)==3,len(removed)
assert re.sub(pattern,b'',new)==old,'Unexplained CSS differences: STOP'
allowed={'index.html','sitemap.xml'}|{f'exams/{e}/{tail}' for e in ['ati-teas-7','hesi-a2','nln-nex','kaplan-knat'] for tail in ['index.html','free-practice-exam/index.html','updates/index.html']}
changed=[p for p in prior.keys()&current.keys() if prior[p]['sha256']!=current[p]['sha256']]
def inspect(p):
 route='/'+p
 if route.endswith('/index.html'):route=route[:-10]
 if p=='index.html':route='/'
 if p=='404.html':route='/__scrubs-announcement-assembly-missing__/'
 if p=='404.html':
  import urllib.error
  try:oldhtml=get(route).decode()
  except urllib.error.HTTPError as error:assert error.code==404;oldhtml=error.read().decode()
 else:oldhtml=get(route).decode()
 newhtml=(w/'public'/p).read_text();a,tagOld=primary(oldhtml);b,tagNew=primary(newhtml)
 assert a==oldhref and b==newhref,(p,a,b)
 identical=oldhtml.replace(tagOld,'<reviewed-site-css>')==newhtml.replace(tagNew,'<reviewed-site-css>')
 assert identical or p in allowed,'Unexplained non-task HTML change: '+p
 return {'path':p,'priorSha256':sha(oldhtml.encode()),'proposedSha256':sha(newhtml.encode()),'equalAfterKnownStylesheetLinkNormalization':identical,'taskPage':p in allowed}
htmlChanged=[p for p in changed if p.endswith('.html')]
with ThreadPoolExecutor(max_workers=8) as pool:htmlProof=list(pool.map(inspect,sorted(htmlChanged)))
otherChanged=set(changed)-set(htmlChanged)-{'sitemap.xml','css/hb.css.map'}
assert otherChanged==set(),otherChanged
newFiles=sorted(current.keys()-prior.keys());removedFiles=sorted(prior.keys()-current.keys());assert set(newFiles)==set([newcss]+[f'exams/{e}/updates/index.html' for e in ['ati-teas-7','hesi-a2','nln-nex','kaplan-knat']]);assert removedFiles==[oldcss]
assert not any('nha-ccma' in p for p in current),'Draft CCMA became public'
namespace={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
def sitemap(data):return {node.find('s:loc',namespace).text:ET.tostring(node) for node in ET.fromstring(data).findall('s:url',namespace)}
priorMap=sitemap(get('/sitemap.xml'));nextMap=sitemap((w/'public/sitemap.xml').read_bytes());expectedNew={'https://pathtoscrubs.com/exams/'+e+'/updates/' for e in ['ati-teas-7','hesi-a2','nln-nex','kaplan-knat']};assert nextMap.keys()-priorMap.keys()==expectedNew;assert not priorMap.keys()-nextMap.keys();allowedAncestors={'https://pathtoscrubs.com/exams/'+e+'/' for e in ['ati-teas-7','hesi-a2','nln-nex','kaplan-knat']}
for url in priorMap:
 if priorMap[url]!=nextMap[url]:
  assert url in allowedAncestors,'Unexpected existing sitemap change: '+url
  oldNode=ET.fromstring(priorMap[url]);newNode=ET.fromstring(nextMap[url]);oldDate=oldNode.find('s:lastmod',namespace);newDate=newNode.find('s:lastmod',namespace)
  assert oldDate is not None and newDate is not None and newDate.text=='2026-12-12T00:00:00+00:00'
  oldDate.text=newDate.text;assert ET.tostring(oldNode)==ET.tostring(newNode),'Non-date sitemap change: '+url
app=json.loads((q/'app-preflight.json').read_text());builtApp={p[4:]:v for p,v in current.items() if p.startswith('app/')};assert builtApp==app['stagedSnapshotBefore']
auth=tomllib.loads((Path.home()/'Library/Preferences/.wrangler/config/default.toml').read_text());base='https://api.cloudflare.com/client/v4/accounts/3201f11e884e769b9f7510d86a6841f5/workers/'
def cloud(suffix,jsonResult=True):
 req=urllib.request.Request(base+suffix,headers={'Authorization':'Bearer '+auth['oauth_token']})
 with urllib.request.urlopen(req,timeout=25) as response:raw=response.read();mime=response.headers.get('Content-Type')
 if not jsonResult:return raw,mime
 parsed=json.loads(raw);assert parsed['success'];return parsed['result']
settings=cloud('scripts/pathtoscrubs-com/settings');domains=[x for x in cloud('domains') if x.get('service')=='pathtoscrubs-com'];sub=cloud('scripts/pathtoscrubs-com/subdomain')
assert settings['compatibility_date']=='2026-12-05' and settings.get('compatibility_flags',[])==[]
assert settings['bindings']==[{'name':'ASSETS','type':'assets'}]
assert len(domains)==1 and domains[0]['hostname']=='pathtoscrubs.com' and sub['enabled']is False and sub['previews_enabled']is False
raw,mime=cloud('services/pathtoscrubs-com/environments/production/content/v2',False);message=BytesParser(policy=default).parsebytes(('Content-Type: '+mime+'\r\nMIME-Version: 1.0\r\n\r\n').encode()+raw);parts=[x for x in message.walk() if not x.is_multipart()];assert len(parts)==1;assert sha(parts[0].get_payload(decode=True))==sha((q/'worker-dry-run/index.js').read_bytes())
latest=max(json.loads(subprocess.check_output(['./node_modules/.bin/wrangler','deployments','list','--json'],text=True)),key=lambda x:x['created_on']);before=json.loads((q/'cloud-deployment-before.json').read_text());assert latest['id']==before['id'],'Unexpected cloud deployment'
version=json.loads(subprocess.check_output(['./node_modules/.bin/wrangler','versions','view',latest['versions'][0]['version_id'],'--json'],text=True));assets=version['resources']['script_runtime']['assets'];assert assets['raw_headers']==(w/'static/_headers').read_text();assert assets['html_handling']=='auto-trailing-slash' and assets['not_found_handling']=='404-page' and assets['raw_run_worker_first']is True
report={'status':'PASS','checkedAtUtc':datetime.now(timezone.utc).isoformat(),'priorSourceSha':'363df0212fbb34122a37ea3b97e54d424f7b4009','proposedSourceSha':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),'priorLiveAllFilesExact':True,'priorLiveProof':'full-live-before.json','priorFileCount':len(prior),'proposedFileCount':len(current),'newFiles':newFiles,'removedFiles':removedFiles,'htmlChanges':htmlProof,'otherChangedFiles':['sitemap.xml','css/hb.css.map'],'sitemapOnlyFourUpdatesAdded':True,'inheritedCommittedCSS':{'sourceCommit':'58bfe84','sourceDiff':'8 peer lines for details.cheat-sheet-notes/walkthrough; palette unchanged','priorStylesheet':oldcss,'proposedStylesheet':newcss,'exactOnlyThreeReviewedNoteRulesAdded':True,'compiledRules':[x.decode() for x in removed]},'draftCCMAExcluded':True,'appAll97FilesUnchanged':True,'workerCompiledCodeUnchanged':True,'cloudDeploymentUnchanged':{k:latest[k] for k in ['id','versions','created_on']},'cloudSettings':{'compatibilityDate':settings['compatibility_date'],'bindings':settings['bindings'],'domains':[x['hostname'] for x in domains],'workersDev':sub['enabled'],'previewURLs':sub['previews_enabled'],'assets':assets},'proposedPublicFileHashes':current}
(q/'preflight-reconciliation.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'status':'PASS','priorFiles':len(prior),'proposedFiles':len(current),'newUpdates':4,'knownInheritedCSSOnly':True,'unchangedAppFiles':97,'workerUnchanged':True}))
