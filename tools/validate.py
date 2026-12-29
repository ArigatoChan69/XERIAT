import json,math
for r in json.load(open('public/routes/manifest.json')):
    previous=None
    n=0
    while n*5<r['length']:
        p=json.load(open(f"public/routes/{r['name']}{n//2000}.json"))
        assert len(p)==2000 or (n+len(p))*5>=r['length']
        for row in p:
            assert all(map(math.isfinite,row))
            if previous:
                dx,dy,dz=[a-b for a,b in zip(row[:3],previous)]
                assert math.hypot(dx,dy)*111320<5.3 and abs(dz)<=.431
            previous=row
            n+=1
    assert r['steps'][0][0]==0 and all(0<=e[0]<=r['length'] for e in r['steps']+r['checkpoints']+r['events'])
    print(r['name'],n,'continuous samples')
