"""Private, deterministic build. The active pointer only changes after verification."""
import argparse
import hashlib
import json
import os
import re
import tempfile
import time
from pathlib import Path
from evidence import ROOT, SOURCE, load, audit, fields, save
from catalogue import summarize
from forecast import forecast
from context import investigate
from metrics import SPECS, scale


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path,data):
    path.write_text(json.dumps(data,sort_keys=True,allow_nan=False))


def verify(directory,key):
    if not re.fullmatch('[0-9a-f]{64}',key) or digest(directory/'manifest.json')!=key:
        raise ValueError('Revision mismatch')
    manifest=json.loads((directory/'manifest.json').read_text())
    for path,sha in manifest['outputs'].items():
        if digest(directory/path)!=sha:
            raise ValueError('Damaged artifact '+path)
    return manifest


def activate(root,key):
    verify(root/key,key)
    tmp=root/('head-'+str(os.getpid()))
    write(tmp,dict(key=key))
    os.replace(tmp,root/'head.json')


def run():
    os.umask(0o077)
    if not __debug__:
        raise ValueError('Assertions required')
    cli=argparse.ArgumentParser()
    cli.add_argument('--restore')
    cli.add_argument('--verify',action='store_true')
    cli.add_argument('--build-only',action='store_true')
    args=cli.parse_args()
    if args.restore:
        return activate(ROOT,args.restore)
    if args.verify:
        key=json.loads((ROOT/'head.json').read_text())['key']
        verify(ROOT/key,key)
        print('Verified',key)
        return
    start=time.monotonic()
    stage=Path(tempfile.mkdtemp(dir=ROOT))
    expected=['2371b42ca47ef211623a2603bfeec92170a9c00b454462a033887f815385630c', 'd06a4bff3f14d16276e9d4fa4f2edfca5f59b2df406b749f83f693d737ec8b2f', 'eeef0fa3813b05fdeea25cb83a6c9693dc20ba4a1ba0664696081056ded1f3fc', 'fd1680eb7eaf834a9f58936fc8f576623c9f44f2ffcdb627a057dbbb0e7bc269']
    if sorted(digest(f) for f in SOURCE.iterdir() if f.suffix in ('.json','.ndjson'))!=expected:
        raise ValueError('Source drift')
    members,rows=load()
    zeros=audit(stage,rows)
    fields(stage,zeros,SPECS)
    save(stage,'methods',(dict(metric=k,numerator=a,denominator=b,K=c,scale=scale(k)) for k,(a,b,c) in SPECS.items()))
    investigate(stage,rows)
    mid=time.monotonic()
    summarize(stage,members,rows)
    end=time.monotonic()
    forecast(stage,rows)
    done=time.monotonic()
    pins=json.loads((SOURCE/'pins.json').read_text())
    write(stage/'manifest.json',dict(version='4E.1',pins=pins,asOf='2027-01-01T07:00:00Z',
        method='season primary, empirical midrank, linear exposure prior',
        inputs={f.name:digest(f) for f in sorted(SOURCE.iterdir()) if f.suffix in ('.ndjson','.json')},
        code={p.name:digest(p) for p in Path(__file__).parent.glob('*.py') if not p.name.startswith('test')},
        outputs={str(p.relative_to(stage)):digest(p) for p in stage.rglob('*') if p.is_file()}))
    key=digest(stage/'manifest.json')
    verify(stage,key)
    if (ROOT/key).exists():
        verify(ROOT/key,key)
        import shutil
        shutil.rmtree(stage)
    else:
        stage.rename(ROOT/key)
    with (ROOT/'runs.ndjson').open('a') as f:
        print(json.dumps(dict(revision=key,calculatedUTC=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),
                              seconds=time.monotonic()-start)),file=f)
    if not args.build_only:
        activate(ROOT,key)
    print('Revision',key,'audit/context, normalize, forecast, total seconds',mid-start,end-mid,done-end,time.monotonic()-start)


if __name__=='__main__':
    run()
