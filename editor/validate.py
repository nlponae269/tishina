"""Offline integrity checks for the editor catalogue and HTML wiring."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
cat=json.loads((root/'editor/catalog.json').read_text())
ids=set()
for a in cat['objects']:
    assert a['id'] not in ids,a['id']
    ids.add(a['id'])
    if a['kind'] in ('model','car'):
        assert (root/'res/mdl'/ (a['key']+'.json')).is_file(),a
        if a['kind']=='model':
            assert (root/'res/mdl'/ (a['key']+'.bin')).is_file(),a
    if a['kind']=='fbx':
        assert (root/'garages/assets/models'/ (a['key']+'.fbx')).is_file(),a
    if a.get('thumb'):
        assert (root/a['thumb']).is_file(),a
for t in cat['textures']:
    assert t['id'] not in ids,t['id']
    ids.add(t['id'])
    assert (root/t['path']).is_file(),t
html=(root/'world-editor.html').read_text()
js=(root/'editor/main.js').read_text()
html_ids=set(re.findall(r'id="([^"]+)"',html))
refs=set(re.findall(r"\$\('([^']+)'\)",js))
assert refs <= html_ids,refs-html_ids
for p in ('editor/assets.js','editor/main.js','editor/style.css','garages/vendor/three/build/three.module.js'):
    assert (root/p).is_file(),p
assert 'world-editor.html' in (root/'src/menu.html').read_text()
assert 'world-editor.html' in (root/'index.html').read_text()
print(f"Editor OK: {len(cat['objects'])} objects, {len(cat['textures'])} textures")
