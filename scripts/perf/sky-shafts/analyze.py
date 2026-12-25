"""Summarise matched observations. No assumption of independent frames within a sweep."""
from pathlib import Path
import json
from statistics import mean, stdev
from random import Random
import sys

def summary(xs):
    a=sorted(xs)
    return dict(mean=mean(xs),sd=stdev(xs),p95=a[(95*len(a)-1)//100],maximum=max(xs))

def pairs(rows,field):
    a=[row["off"][field] for row in rows]
    b=[row["on"][field] for row in rows]
    d=[x-y for x,y in zip(b,a)]
    r=Random(4701)
    boot=sorted(mean(r.choices(d,k=len(d))) for _ in range(5000))
    return dict(off=summary(a),on=summary(b),delta=summary(d),bootstrap=[boot[125],boot[4874]])

def analyze(d):
    assert d['info']['initial']==d['final']
    assert not d['gl'] and not d['lost'] and not d['restored']['changed']
    result={k:pairs(d['rows'],k) for k in ['cpu','gpu']}
    if 'movement' not in d:
        assert not d['compare']['native']['changed']
        return result
    assert not d['compare']['native']['nonfinite'] and d['compare']['shadow']['changed']
    result['refresh']=summary([row['refresh']['gpu'] for row in d['rows']])
    motion=d['movement']
    groups=motion['batches']
    batches=[{} for _ in range(len(groups)//2)]
    result['movement']={}
    for mode in ('on','off'):
        byMode=[b for b in groups if b['mode']==mode]
        intervals=[]
        for b in byMode:
            s=b['samples']
            intervals.extend(y['at']-x['at'] for x,y in zip(s,s[1:]))
            batches[b['pair']][mode]={k:mean(i[k] for i in s) for k in ('gpu','cpu')}
        result['movement'][mode]=dict(intervals=summary(intervals),above50=sum(i>50 for i in intervals),
           refreshes=[b['updates'] for b in byMode],gpu=summary([i['gpu'] for b in byMode for i in b['samples']]))
    for k in ('gpu','cpu'):
        result['movement'][k]=pairs(batches,k)
    if 'playback' in d:
        assert not d['playback']['gl']
        result['player']={}
        batches=[{'off':{},'on':{}} for _ in range(len(d['playback']['batches'])//2)]
        for mode in ('on','off'):
            selected=[b for b in d['playback']['batches'] if b['mode']==mode]
            stats=result['player'][mode]={}
            stats['invalid']=sum(i.get('invalid',0) for b in selected for i in b['samples'])
            stats['frames']=[len(b['samples']) for b in selected]
            stats['updates']=[b.get('updates',0) for b in selected]
            for k in ('cpu','gpu','interval'):
                allValues=[]
                for b in selected:
                    s=b['samples']
                    values=([y['at']-x['at'] for x,y in zip(s,s[1:])] if k=='interval' else
                            [i[k] for i in s if k in i])
                    if values:
                        batches[b['pair']][mode][k]=mean(values)
                    allValues.extend(values)
                if allValues:
                    stats[k]=summary(allValues)
                    stats[k]['above50']=sum(x>50 for x in allValues)
        for k in ('cpu','gpu','interval'):
            if all(k in b[m] for b in batches for m in ['off','on']):
                result['player'][k]=pairs(batches,k)
    return result

folder=Path(sys.argv[1])
print(json.dumps({f.stem:analyze(json.loads(f.read_text())) for f in sorted(folder.glob('*.json')) if f.stem!='summary'},indent=2))
