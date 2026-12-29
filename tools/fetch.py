"""Two one-off OSRM requests. Keep the raw responses outside version control."""
import urllib.request as u, time, json, pathlib
cache=pathlib.Path('.cache')
cache.mkdir(exist_ok=True)
for name,via in [('practical',''),('scenic','101.711205,3.157968;')]:
    url='https://router.project-osrm.org/route/v1/driving/101.862138,2.442279;'+via+'102.237121,6.131528?steps=true&geometries=geojson&overview=full&annotations=nodes'
    path=cache/(name+'.json')
    if not path.exists():
        path.write_bytes(u.urlopen(u.Request(url,headers={'User-Agent':'Xeriat/0.1 github.com/ArigatoChan69/XERIAT'}),timeout=80).read())
        time.sleep(2)
    data=json.loads(path.read_bytes())
    r=data['routes'][0]
    print(name,r['distance'],r['duration'],data['waypoints'][0]['location'],data['waypoints'][-1]['location'])
    for l in r['legs']:
        print([(s['name'],s.get('ref'),round(s['distance']/1000,1)) for s in l['steps'] if s['distance']>5000])
