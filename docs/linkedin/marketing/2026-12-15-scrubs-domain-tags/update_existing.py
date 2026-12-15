"""Apply the owner's reviewed caption changes to seven existing Scrubs posts.

The legacy creation packages remain frozen. A separate, hash-bound caption
revision records the current copy and preserves the original article attachment.
No post creation, image upload, deletion, advertising or website deployment.
"""
from pathlib import Path
import argparse
import copy
import hashlib
import json
import re
import subprocess
import sys
from urllib.parse import quote

sys.path.insert(0, '/Users/fe/Projects/flutter/MasteryExamPrep.com/scripts')
import linkedin_qbank_publish as publisher
import linkedin_publish as shared

HERE = Path(__file__).resolve().parent
ROOT = Path('/Users/fe/Projects/flutter/tokenizer-db')
OWNER = '542cbc02-d728-4717-867d-76518cc69b34'


def digest(value):
    return hashlib.sha256(value).hexdigest()


def content_digest(value):
    return digest(json.dumps(value, sort_keys=True, separators=(',', ':')).encode())


def check_post(post, state, caption, content):
    assert post['id'] == state['postUrn']
    assert post['author'] == shared.AUTHOR
    assert post['visibility'] == 'PUBLIC' and post['lifecycleState'] == 'PUBLISHED'
    assert shared.readback_commentary(post['commentary'].strip(), caption) == caption
    assert post.get('content') == content, 'Preserve the exact article and image'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--exam', required=True)
    parser.add_argument('--verify-only', action='store_true')
    args = parser.parse_args()
    manifest = json.loads((HERE / 'plan.json').read_text())
    assert manifest['editorialStatus'] == 'PASS' and manifest['owner'] == OWNER
    entry = next(x for x in manifest['entries'] if x['examId'] == args.exam)
    assert entry['reviewed'] is True
    caption_path = Path(entry['draftCaption'])
    assert shared.digest(caption_path) == entry['draftCaptionSha256']
    caption = caption_path.read_text().strip()
    assert len(caption) <= 3000
    assert caption.endswith('\n' + shared.domain_hashtag_line(entry['hashtags']))
    assert re.findall(r'https://\S+', caption)[0] == entry['primaryAppUrl']
    proof = manifest['browserProof']
    assert shared.digest(proof['path']) == proof['sha256']
    observed = json.loads(Path(proof['path']).read_text())
    assert any(x['examId'] == args.exam and x['url'] == entry['primaryAppUrl']
               and x['verifiedInReleasedClient'] for x in observed['entries'])
    path = Path(entry['canonicalPlan'])
    assert shared.digest(path) == entry['canonicalPlanSha256']
    path, plan = publisher.load_plan(path)
    publisher.require_review(path, plan)
    assert plan['examId'] == args.exam
    state_path = path.parent / 'publication.json'
    state = json.loads(state_path.read_text())
    assert state['postUrn'] == entry['postUrn']
    receipt_path = HERE / (args.exam + '-revision.json')
    canonical_revision = path.parent / 'caption-revision.json'
    if not args.verify_only:
        assert not receipt_path.exists() and not canonical_revision.exists(), (
            'Reconcile the existing revision; do not repeat an update')
    claim = ['python3', str(ROOT / 'scripts/workflow/queue_claim.py')]
    resource = 'website:Scrubs:' + args.exam
    subprocess.run(claim + ['acquire', '--resource', resource, '--owner', OWNER,
                           '--note', 'Existing LinkedIn domain hashtags and direct-app caption'],
                   check=True, stdout=subprocess.DEVNULL)
    try:
        with shared.transaction(plan['releaseKey']):
            client = publisher.ArticleClient(shared.KEY_FILE)
            if args.verify_only:
                revision = json.loads(receipt_path.read_text())
                assert revision['status'] == 'verified'
                assert revision['captionSha256'] == digest(caption.encode())
                assert revision == json.loads(canonical_revision.read_text())
                after, _ = client.request('GET', 'posts/' + quote(state['postUrn'], safe=''))
                check_post(after, state, caption, revision['originalContent'])
                image, _ = client.request('GET', 'images/' + quote(state['imageUrn'], safe=''))
                assert image['owner'] == shared.AUTHOR and image['status'] == 'AVAILABLE'
                publisher.verify(client, plan, copy.deepcopy(state))
                print(json.dumps({'examId': args.exam, 'status': 'live_verified',
                                  'permalink': state['permalink'], 'hashtags': entry['hashtags']}))
                return
            # The creation receipt still describes the exact current pre-edit copy.
            publisher.verify(client, plan, copy.deepcopy(state))
            original, _ = client.request('GET', 'posts/' + quote(state['postUrn'], safe=''))
            old_caption = publisher.artifact(plan, plan['postPath'])
            assert shared.digest(old_caption) == entry['originalPostSha256']
            check_post(original, state, old_caption.read_text().strip(), original['content'])
            assert original['content'] == {'article': publisher.article(plan, state['imageUrn'])}
            backup = path.parent / 'revisions/2026-12-15-domain-tags'
            backup.mkdir(parents=True, exist_ok=True)
            for name in ('plan.json', 'post.txt', 'editorial.json', 'review.json', 'publication.json'):
                source = path.parent / name
                if source.exists():
                    dest = backup / name
                    assert not dest.exists()
                    dest.write_bytes(source.read_bytes())
            payload = {'patch': {'$set': {
                'commentary': shared.encode_commentary(caption, entry['hashtags'])}}}
            revision = {
                'schemaVersion': 1, 'status': 'update_requested', 'owner': OWNER,
                'author': shared.AUTHOR, 'examId': args.exam, 'releaseKey': plan['releaseKey'],
                'postUrn': state['postUrn'], 'permalink': state['permalink'],
                'startedAtUtc': shared.now(), 'originalPostSha256': plan['postSha256'],
                'originalCaption': old_caption.read_text().strip(),
                'originalContent': original['content'],
                'originalContentSha256': content_digest(original['content']),
                'approvedCaption': caption, 'captionSha256': digest(caption.encode()),
                'captionFileSha256': shared.digest(caption_path), 'hashtags': entry['hashtags'],
                'primaryAppUrl': entry['primaryAppUrl'], 'browserProof': proof,
                'reviewFinding': entry['reviewFinding'], 'reviewedPlanSha256': shared.digest(HERE / 'plan.json'),
                'requestSha256': content_digest(payload), 'request': payload,
                'updatedFields': ['commentary'], 'newPosts': 0, 'imageUploads': 0,
                'deletions': 0, 'ads': 0, 'legacyCreationPackagePreserved': True,
            }
            shared.save(receipt_path, revision)
            # Final same-post concurrency guard after all local preparation.
            latest, _ = client.request('GET', 'posts/' + quote(state['postUrn'], safe=''))
            assert latest.get('commentary') == original.get('commentary')
            assert latest.get('content') == original.get('content')
            try:
                client.request('POST', 'posts/' + quote(state['postUrn'], safe=''),
                               payload, restli_method='PARTIAL_UPDATE')
            except Exception as exc:
                revision.update(status='update_response_unverified', error=str(exc))
                shared.save(receipt_path, revision)
                raise
            after, _ = client.request('GET', 'posts/' + quote(state['postUrn'], safe=''))
            check_post(after, state, caption, original['content'])
            image, _ = client.request('GET', 'images/' + quote(state['imageUrn'], safe=''))
            assert image['owner'] == shared.AUTHOR and image['status'] == 'AVAILABLE'
            revision.update(status='verified', verifiedAtUtc=shared.now(),
                            samePost=True, sameAttachment=True, captionVerified=True,
                            imageVerified=True, publicPublishedVerified=True,
                            postObservation={key: after.get(key) for key in
                                             ('id', 'author', 'visibility', 'lifecycleState', 'content')},
                            imageObservation={key: image.get(key) for key in ('id', 'owner', 'status')})
            shared.save(receipt_path, revision)
            shared.save(canonical_revision, revision)
            state = publisher.verify(client, plan, state)
            state.update(captionRevision={'path': 'caption-revision.json',
                                         'sha256': shared.digest(canonical_revision)},
                         activeCaptionSha256=revision['captionSha256'],
                         activeCaptionVerifiedAtUtc=revision['verifiedAtUtc'],
                         activeHashtags=entry['hashtags'], primaryAppUrl=entry['primaryAppUrl'])
            shared.save(state_path, state)
            print(json.dumps({'examId': args.exam, 'status': 'verified',
                              'permalink': state['permalink'], 'hashtags': entry['hashtags']}))
    finally:
        subprocess.run(claim + ['release', '--resource', resource, '--owner', OWNER],
                       check=True, stdout=subprocess.DEVNULL)


if __name__ == '__main__':
    main()
