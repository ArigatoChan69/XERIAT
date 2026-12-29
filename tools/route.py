"""Generate ODbL route packs in metres plus simplified map and advance cues."""
from tiles import Image,images,tile
import numpy as np,json,math
from pathlib import Path
def save(path,obj):
    Path(path).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
dem={key:Image.open(p).convert('RGB') for key,p in dict(images()).items()}
def height(lon,lat):
    x,y=tile(lon,lat)
    a,b,c=dem[int(x),int(y)].getpixel((int(x*256)%256,int(y*256)%256))
    return a*256+b+c/256-32768
def smooth(a,span):
    w=np.hanning(span*2+1)
    return np.convolve(np.pad(a,span,mode='edge'),w/w.sum(),'valid')
def make(name):
    r=json.load(open(f'.cache/{name}.json'))['routes'][0]
    coords=np.array(r['geometry']['coordinates'])
    lon,lat=coords.T
    dy=np.diff(lat)*110800
    dx=np.diff(lon)*111320*np.cos(np.radians(lat[1:]))
    distance=np.r_[0,np.hypot(dx,dy).cumsum()]
    length=round(r['distance'])
    distance*=length/distance[-1]
    s=np.arange(0,length+10,5)
    x,y=[np.interp(s,distance,v) for v in (lon,lat)]
    alt=np.array([height(*c) for c in coords])
    z=smooth(np.interp(s,distance,alt),65)
    for a in (z,z[::-1]):
        for i in range(1,len(a)):a[i]=min(a[i],a[i-1]+.43)
    # OSM nodes are not spaced uniformly. Smooth bearing before offsetting lanes.
    hdg=smooth(np.unwrap(np.arctan2(np.gradient(x)*np.cos(np.radians(y)),np.gradient(y))),4)
    hdg[-3:]=hdg[-4]
    cur=np.clip(np.gradient(hdg)/5,-.092,.092)
    bearing=np.cumsum(cur*5)
    steps=[]
    d=0
    for leg in r['legs']:
        for t in leg['steps']:
            m=t['maneuver']
            if t['distance']>0:
                steps.append([round(d),t['name'] or ('Akses kampus' if d==0 else ''),t.get('ref',''),m['type'],m.get('modifier','')])
            d+=t['distance']
    save(f'data/routes/{name}.geojson',dict(type='Feature',properties=dict(license='© OpenStreetMap contributors, ODbL 1.0',meters=length,seconds=r['duration']),geometry=r['geometry']))
    road=np.stack([x.round(6),y.round(6),z.round(2),hdg.round(5),cur.round(6)],axis=1)
    for i in range(0,len(s),2000):save(f'public/routes/{name}{i//2000}.json',road[i:i+2000].tolist())
    pts=[]
    for e in json.load(open('.cache/poi.json'))['elements']:
        pos=e.get('center',e)
        if 'lat' not in pos: continue
        t=e['tags']
        typ='fuel' if 'amenity' in t else 'toll' if 'barrier' in t else 'rest'
        dist=(lon-pos['lon'])**2+(lat-pos['lat'])**2
        i=np.argmin(dist)
        if dist[i]**.5*111000<dict(fuel=145,toll=55,rest=300)[typ]:
            pts.append([int(distance[i]),typ,t.get('name',t.get('brand','')),e['type']+'/'+str(e['id'])])
    pts.sort()
    save('data/routes/'+name+'-poi.json',pts)
    print(name,len(pts),[p[:3] for p in pts if p[1]!='fuel'])
    events=[]
    for p in pts:
        if 'Nissan' in p[2] or 'Seremban (C)' in p[2] or 'Arah Barat' in p[2]:continue
        if not any(abs(p[0]-q[0])<(10000 if p[1]=='fuel' else 600) and p[1]==q[1] for q in events) and p[0]>500: events.append(p)
    checkpoints=[[0,'Politeknik Port Dickson'],[34000,'Seremban'],[60000,'E2 • Utara–Selatan'],[98700 if name=='scenic' else 95500,'Kuala Lumpur']]
    for lat0,label in [(3.242,'Gombak'),(3.35,'Kuala Lumpur–Karak'),(3.49,'Bentong'),(3.8,'Raub'),(4.18,'Kuala Lipis'),(4.85,'Gua Musang'),(5.54,'Kuala Krai'),(5.78,'Machang'),(6.075,'Kota Bharu')]:
        checkpoints.append([int(np.where(y>=lat0)[0][0]*5),label])
    checkpoints.append([length-350,'Istana Jahar'])
    print(checkpoints)
    return dict(name=name,length=length,seconds=r['duration'],map=road[::100,:3].tolist()+[road[-1,:3].tolist()],events=events,steps=steps,checkpoints=checkpoints)
save('public/routes/manifest.json',[make(n) for n in ['scenic','practical']])
