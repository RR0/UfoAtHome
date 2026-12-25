"""Offline paired summaries. Usage: python3 analyze.py <archived data directory>."""
import json, random, statistics, sys, hashlib
from pathlib import Path
root=Path(sys.argv[1]); rng=random.Random(6177)
def pct(xs,q):
 s=sorted(xs); p=(len(s)-1)*q; a=int(p); return s[a]+(s[min(a+1,len(s)-1)]-s[a])*(p-a)
def stats(xs): return dict(n=len(xs),mean=statistics.mean(xs),median=statistics.median(xs),sd=statistics.stdev(xs) if len(xs)>1 else 0,p95=pct(xs,.95),min=min(xs),max=max(xs))
allcases=[]
for p in sorted((root/'final').glob('*.json')):
 if 'errors' in p.name: continue
 d=json.loads(p.read_text()); out={'case':d['name'],'comparisons':{}}
 for label,rows,a,b in [('default',d['defaults'],'baseline','candidate'),('optional',d['optional']['rows'],'candidate','components'),('update',d['optional']['updateRows'],'candidate','components')]:
  out['comparisons'][label]={}
  for metric in ['gpu','cpu']:
   delta=[r[b][metric]-r[a][metric] for r in rows]; boot=[statistics.mean(rng.choices(delta,k=len(delta))) for _ in range(10000)]
   out['comparisons'][label][metric]={'before':stats([r[a][metric] for r in rows]),'after':stats([r[b][metric] for r in rows]),'pairedDelta':stats(delta),'ci95':[pct(boot,.025),pct(boot,.975)],'rawDelta':delta}
 out['pngSHA256']={suffix:hashlib.sha256((p.parent/(p.stem+'-'+suffix+'.png')).read_bytes()).hexdigest() for suffix in ['baseline','candidate','components']}; allcases.append(out)
aggregate={}
for label in ['default','optional','update']:
 aggregate[label]={}
 for metric in ['gpu','cpu']:
  groups=[c['comparisons'][label][metric]['rawDelta'] for c in allcases]
  boot=[statistics.mean([statistics.mean(rng.choices(g,k=len(g))) for g in groups]) for _ in range(10000)]
  aggregate[label][metric]={'equalCaseMeanDelta':statistics.mean(map(statistics.mean,groups)),'ci95':[pct(boot,.025),pct(boot,.975)]}
print(json.dumps({'weights':'three fixed scenes, equal 1/3; paired within scene; no null weighting','bootstrap':'10000 independent within-case paired resamples, seed6177, percentile95%; exploratory, temporal dependence not modeled','cases':allcases,'aggregate':aggregate},indent=2))
