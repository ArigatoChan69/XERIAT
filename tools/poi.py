from pathlib import Path
import json
import urllib.parse
import urllib.request

query = """[out:json][timeout:60];(node[barrier=toll_booth](2.4,101.55,3.6,102.1);nwr[highway=services](2.4,101.55,6.2,102.3);nwr[amenity=fuel](2.4,101.55,6.2,102.3););out center;"""
path = Path(".cache/poi.json")
if not path.exists():
    url = "https://overpass.private.coffee/api/interpreter?" + urllib.parse.urlencode({"data":query})
    req = urllib.request.Request(url, headers={"User-Agent":"Xeriat/0.1 github.com/ArigatoChan69/XERIAT"})
    raw = urllib.request.urlopen(req,timeout=90).read()
    assert json.loads(raw)["elements"]
    path.write_bytes(raw)
