from pathlib import Path
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor
import hashlib,json,urllib.request,urllib.error,argparse
p=argparse.ArgumentParser();p.add_argument('--manifest',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
expected=json.loads(a.manifest.read_text());rows=expected.get('publicFileHashes',expected.get('files',expected))
def read(item):
 source,record=item;route='/'+source
 if route.endswith('/index.html'):route=route[:-10]
 if route=='/index.html':route='/'
 missing=source=='404.html';control=source=='_headers'
 if missing:route='/__scrubs-announcement-assembly-missing__/'
 request=urllib.request.Request('https://pathtoscrubs.com'+route,headers={'Cache-Control':'no-cache','User-Agent':'PathToScrubs-release-QA/1.0'})
 try:response=urllib.request.urlopen(request,timeout=30)
 except urllib.error.HTTPError as e:response=e
 with response:
  status=response.status;body=response.read();mime=response.headers.get_content_type()
 row={'sourcePath':source,'route':route,'httpStatus':status,'mime':mime,'expectedSha256':record['sha256']}
 if control:
  row['controlNotServed']=status==404;row['status']='PASS' if status==404 else 'FAIL';row['configurationProof']='cloud-version-comparison.json'
 else:
  row['liveSha256']=hashlib.sha256(body).hexdigest();row['bytes']=len(body);row['status']='PASS' if status==(404 if missing else 200) and row['liveSha256']==record['sha256'] else 'FAIL'
 return row
with ThreadPoolExecutor(max_workers=8) as pool:checks=list(pool.map(read,sorted(rows.items())))
report={'checkedAtUtc':datetime.now(timezone.utc).isoformat(),'origin':'https://pathtoscrubs.com','expectedManifest':str(a.manifest),'expectedManifestSha256':hashlib.sha256(a.manifest.read_bytes()).hexdigest(),'checks':checks,'fileCount':len(checks),'errors':[r for r in checks if r['status']!='PASS']}
report['status']='PASS' if not report['errors'] else 'FAIL';a.output.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'status':report['status'],'checks':len(checks),'errors':report['errors']}))
if report['status']!='PASS':raise SystemExit(1)
