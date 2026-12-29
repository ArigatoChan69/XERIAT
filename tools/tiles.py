import json,math,urllib.request as u,time
from pathlib import Path
from PIL import Image
def tile(x,y):
    return (x+180)/360*1024,(1-math.asinh(math.tan(math.radians(y)))/math.pi)*512
def images():
    for route in ['scenic','practical']:
        for c in json.load(open('.cache/'+route+'.json'))['routes'][0]['geometry']['coordinates']:
            x,y=map(int,tile(*c))
            path=Path(f'.cache/{x}-{y}.png')
            if not path.exists():
                for n in range(4):
                    try:
                        b=u.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/{x}/{y}.png',timeout=15).read()
                        path.write_bytes(b)
                        break
                    except OSError:
                        time.sleep(2)
            yield (x,y),path
if __name__=='__main__':print(len(dict(images())))
