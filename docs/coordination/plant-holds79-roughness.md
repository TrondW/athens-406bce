# Why the six packed textures differ

22 December 2026 UTC · plant-holds79 · herbarium79 · supplemental desk evidence

**All 6,291,456 roughness samples match exactly.** The [original test](plant-holds79.md) compared complete JPEG files with PNG files. Its byte mismatch is reproducible. The new test follows each GLB bark material's metallic-roughness texture reference and compares the channel actually used.

![Measured green-channel extrema for six local tree assets](visuals/plant-holds79-roughness-20261222.png)

The [builder](../../pipeline/build_botanical_models.py#L839) loads the [prepared JPEG](../../pipeline/build_botanical_models.py#L1930) as non-colour data and connects only green to roughness. Each exported 1024 × 1024 PNG contains 255 in every red and blue sample and the exact decoded JPEG green values in between. All six bark materials set metallic factor to zero and omit an occlusion texture. These observations explain the mismatch. The stored files remain different.

| Derivative | Green range, 8-bit | SHA-256 prefix of green bytes |
|---|---:|---|
| olive_tree_a | 128–237 | e1521de800a8 |
| olive_tree_b | 135–238 | 49bdca1381e7 |
| plane_tree_a and plane_tree_b | 184–250 | 80962fb9ab9c |
| stone_pine and cypress | 98–255 | 3a6f2cad1a88 |

These four distinct channel digests show why roughness alone cannot identify the source of a particular tree. The [first review](plant-holds79-review.md) still applies to geometry provenance, planting, season and field limits. This supplement resolves only the cause of the six packed file differences for the same six local GLB prefixes. No cache content is included.

## Independent rerun

From the checkout root with Pillow and the local assets, run the block below with assertions enabled. Check each GLB prefix against the original test, then compare the green digests above. The comparison uses the rebaked version of each input because the builder prepares a JPEG before handing it to Blender.

```sh
python3 - <<'PY'
import ast, pathlib,io,json,hashlib
from PIL import Image
p=pathlib.Path('external_assets/pbr')
s=ast.parse(open('pipeline/build_botanical_models.py').read())
for a in ast.literal_eval(next(v.value for v in s.body if isinstance(v,ast.Assign) and v.targets[0].id=='SPECIES_SPECS')):
 b=(p/'models/trees'/(a['name']+'.glb')).read_bytes();n=int.from_bytes(b[12:16],'little');d=json.loads(b[20:20+n]);raw=b[n+28:];src=json.loads((p/a['src_gltf']).read_text())
 print(a['name'],d['meshes'][0]['name'],src['meshes'][a['mesh_idx']]['name'],hashlib.sha256(b).hexdigest()[:12])
 for k in ['arm']:
  img=Image.open(p/a['bark_'+k]).convert('RGB');img.thumbnail((1024,1024),Image.Resampling.LANCZOS)
  f=io.BytesIO();img.save(f,'JPEG',quality=86,optimize=True)
  mat=d['materials'][0]
  mr=mat['pbrMetallicRoughness']
  tex=d['textures'][mr['metallicRoughnessTexture']['index']]
  entry=d['images'][tex['source']]
  assert entry['name']==a['name']+'_arm'
  assert mr['metallicFactor']==0 and 'occlusionTexture' not in mat
  v=d['bufferViews'][entry['bufferView']]
  j=v.get('byteOffset',0)
  im=Image.open(io.BytesIO(raw[j:j+v['byteLength']]))
  assert im.format=='PNG' and im.mode=='RGB' and im.size==(1024,1024)
  r,g,b=im.split()
  assert r.getextrema()==b.getextrema()==(255,255)
  expected=Image.open(io.BytesIO(f.getvalue())).getchannel('G')
  assert expected.size==g.size and g.tobytes()==expected.tobytes()
  print(g.getextrema(),hashlib.sha256(g.tobytes()).hexdigest())
PY
```
