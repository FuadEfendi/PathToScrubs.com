"""Guarded same-post CTA revisions; no creation, deletion, image upload or ads."""
from pathlib import Path
import argparse,copy,datetime,hashlib,json,subprocess,sys
from urllib.parse import quote
sys.path.insert(0,'/Users/fe/Projects/flutter/MasteryExamPrep.com/scripts')
import linkedin_qbank_publish as publisher
import linkedin_publish as shared
Q=Path(__file__).resolve().parent;R=Path('/Users/fe/Projects/flutter/tokenizer-db')
OWNER='542cbc02-d728-4717-867d-76518cc69b34'
sha=lambda b:hashlib.sha256(b).hexdigest()
save=lambda p,x:p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
parser=argparse.ArgumentParser();parser.add_argument('--exam',required=True);parser.add_argument('--landing-fields',action='store_true');args=parser.parse_args()
manifest=json.loads((Q/'plan.json').read_text());assert manifest['editorialStatus']=='PASS'
entry=next(x for x in manifest['entries'] if x['examId']==args.exam);assert entry['reviewed']
caption=Path(entry['draftCaption']);assert sha(caption.read_bytes())==entry['draftCaptionSha256']
body=caption.read_text().strip();assert body.split('https://',1)[1].split()[0]=='pathtoscrubs.com/app/#/topic-selection/'+args.exam
proof=manifest['browserProof'];assert sha(Path(proof['path']).read_bytes())==proof['sha256']
record_path=Q/(args.exam+'-revision.json');assert not record_path.exists(),'Reconcile the recorded attempt; no blind repetition'
claim=['python3',str(R/'scripts/workflow/queue_claim.py')]
subprocess.run(claim+['acquire','--resource','website:Scrubs:'+args.exam,'--owner',OWNER,'--note','Guarded existing LinkedIn primary-app CTA revision'],check=True,stdout=subprocess.DEVNULL)
try:
 with shared.transaction('qbank:scrubs:'+args.exam+':direct-app-caption-2026-12-15'):
    path=Path(entry['canonicalPlan']);assert sha(path.read_bytes())==entry['canonicalPlanSha256']
    path,plan=publisher.load_plan(path);publisher.require_review(path,plan)
    state_path=path.parent/'publication.json';state=json.loads(state_path.read_text());assert state['postUrn']==entry['postUrn']
    client=publisher.ArticleClient(shared.KEY_FILE);publisher.verify(client,plan,copy.deepcopy(state))
    original,_=client.request('GET','posts/'+quote(state['postUrn'],safe=''))
    original_caption=publisher.artifact(plan,plan['postPath']);assert sha(original_caption.read_bytes())==entry['originalPostSha256']
    backup=path.parent/'revisions/2026-12-15-direct-app';backup.mkdir(parents=True,exist_ok=True)
    for name in ['plan.json','post.txt','editorial.json','review.json','publication.json','production-source.json']:
        f=path.parent/name
        if f.exists():
            dest=backup/name
            if dest.exists():assert dest.read_bytes()==f.read_bytes()
            else:dest.write_bytes(f.read_bytes())
    fields={'commentary':shared.encode_commentary(body,plan['hashtags'])}
    if args.landing_fields:fields.update(contentLandingPage=entry['primaryAppUrl'],contentCallToActionLabel='LEARN_MORE')
    payload={'patch':{'$set':fields}}
    revision={'schemaVersion':1,'examId':args.exam,'owner':OWNER,'releaseKey':plan['releaseKey'],'postUrn':state['postUrn'],'permalink':state['permalink'],'startedAtUtc':now(),'status':'update_requested','primaryAppUrl':entry['primaryAppUrl'],'newCaptionSha256':sha(body.encode()),'originalPostSha256':entry['originalPostSha256'],'originalContent':original.get('content'),'originalContentSha256':sha(json.dumps(original.get('content'),sort_keys=True).encode()),'requestSha256':sha(json.dumps(payload,sort_keys=True).encode()),'updatedFields':list(fields),'newPosts':0,'deletions':0,'imageUploads':0,'ads':0}
    save(record_path,revision)
    try:client.request('POST','posts/'+quote(state['postUrn'],safe=''),payload,restli_method='PARTIAL_UPDATE')
    except Exception as exc:
        revision.update(status='update_response_unverified',error=str(exc));save(record_path,revision);raise
    after,_=client.request('GET','posts/'+quote(state['postUrn'],safe=''))
    assert after['author']==shared.AUTHOR and after['visibility']=='PUBLIC' and after['lifecycleState']=='PUBLISHED'
    assert shared.readback_commentary(after['commentary'].strip(),body)==body
    assert after.get('content')==original.get('content'),'Preserve original article/image attachment'
    if args.landing_fields:
        assert after.get('contentLandingPage')==entry['primaryAppUrl'] and after.get('contentCallToActionLabel')=='LEARN_MORE'
    # Promote the exact reviewed caption only after same-post live verification.
    original_caption.write_bytes(caption.read_bytes());plan['postSha256']=sha(original_caption.read_bytes())
    plan['primaryAppUrl']=entry['primaryAppUrl'];plan['primaryAppVerification']=proof
    save(path,plan)
    evidence={'status':'PASS','postSha256':plan['postSha256'],'imageSha256':plan['card']['imageSha256'],'captionReviewed':True,'imageReviewed':True,'sourceLinksReviewed':True,'primaryAppRouteReviewed':True,'browserProof':proof,'finding':entry['reviewFinding'],'samePostAndAttachment':True,'originalPackage':'revisions/2026-12-15-direct-app/'}
    editorial=path.parent/'editorial.json';save(editorial,evidence)
    publisher.review_plan(path,plan,OWNER,editorial)
    state.update(planSha256=sha(path.read_bytes()),postSha256=plan['postSha256'],primaryAppUrl=entry['primaryAppUrl'])
    if args.landing_fields:state.update(contentLandingPage=entry['primaryAppUrl'],contentCallToActionLabel='LEARN_MORE')
    state=publisher.verify(client,plan,state);save(state_path,state)
    revision.update(status='verified',verifiedAtUtc=now(),samePost=True,sameAttachment=True,captionVerified=True,landingFieldsVerified=args.landing_fields,canonicalPlanSha256=sha(path.read_bytes()))
    save(record_path,revision);save(path.parent/'direct-app-caption-revision.json',revision)
    print(json.dumps({'examId':args.exam,'status':'verified','permalink':state['permalink'],'landingFieldsVerified':args.landing_fields}))
finally:
 subprocess.run(claim+['release','--resource','website:Scrubs:'+args.exam,'--owner',OWNER],check=True,stdout=subprocess.DEVNULL)
