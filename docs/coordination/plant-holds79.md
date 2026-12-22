# Cached tree sources and summer substitutions

22 December 2026 UTC · plant-holds79 · herbarium79 · independent botany decision pending

![Offline placement and cache checks](visuals/plant-holds79-20261222.png)

## Correcting the placement record

The [18 December inventory](BOTANICAL-LIBRARY.md) describes cliff figs as plane B. In [the current builder](../../src/world/athens_flora.js#L2340), the four “wild fig” entries have zero-based indices 35–38. All survive filtering. Odd entries **B** are (−168,56) and (−186,26). Even entries **A** are (−142,48) and (−118,52). These are requested X,Z metres in the simulation.

Of 1,257 total plane roots, **806** come from the [mixed courtyard rule](../../src/world/athens_flora.js#L2924), all B. The branch never chooses between fig, pomegranate or plane. It cannot support a fruit count. The remaining 447 outside both groups comprise 305 A and 142 B. Keep “broadleaf shade proxy” as the maximum identification for the mixed and cliff placements. Exclude both variants from any close fruit demonstration. Review moisture and clearance separately.

## Summer limit

The path filter leaves **1,455** paired lavender roots, including **872** from [garden herbs](../../src/world/city-gardens.js#L124) and 583 others, plus 96 close-only roots. The near GLB batch confirms 1,551. Counting far cards again would inflate the count. This supersedes the 18 December card number for this build only. Counts measure assigned assets, never flowers visible in a frame.

Section 1 of the [catalogue](BOTANICAL-LIBRARY.md) records modern Crete and Epirus flowering comparisons in March–April and May–June respectively. Neither establishes a flowering calendar for ancient Attica. Both [distant cards](../../src/world/athens_flora.js#L1314) and [close atlas](../../pipeline/build_botanical_models.py#L1861) intentionally depict violet spikes. Exclude mass fresh bloom as identified August *Lavandula stoechas* from historical claims. A dry spent spike at both distances is a conjectural replacement proposal. No silent species change. Other planters and incidental effects are outside these counts.

## Cache comparison

The [builder](../../pipeline/build_botanical_models.py#L57) provides the better current source attribution for these six local derivatives. All six embedded mesh names match the named parent mesh at its recipe index. All six diffuse and all six normal JPEGs match the rebaked source bytes exactly. The packed maps differ in all six cases. Export processing could explain this, but the cause remains unverified. Retain the old manifest as historical metadata only. Neither a matching name nor matching maps prove original geometry bytes or acquisition version.

| Installed stem | SHA-256 prefix | Local parent / mesh index | Bark family |
|---|---|---|---|
| olive_tree_a | 72d3a2ab2055 | island_tree_01 / 0 | island_tree_01 |
| olive_tree_b | 830a98d3e010 | island_tree_02 / 0 | island_tree_02 |
| plane_tree_a | d95a858df481 | tree_small_02 / 0 | bark_platanus |
| plane_tree_b | 4f2fb7cc153a | tree_small_02 / 0 | bark_platanus |
| stone_pine | 2bd8c0e4699c | pine_tree_01 / 2 | pine_tree_01 |
| cypress | 73ebed2c95d8 | fir_tree_01 / 2 | fir_tree_01 |

Both olive GLBs remain retired. A fir scaffold supplies no cypress locality evidence. Preserve [asset exclusions](../../ATTRIBUTIONS.md) and the catalogue's CC0 source attribution. No redistribution or asset edits.

## Reproduction

Node 25.1.0, installed terrain and local cache. Flora SHA-256 2b8b1964b74b25a4e58b6f1f27a6cd66a37a6e4f158223b7a1ce537906a574e6. Builder SHA-256 53601605c59be03adaf4da8bcf6d8c0a9f53ca30ac35441997d58af391c78c20. Run each block separately from repository root. In-memory labels mark branch origin without changing random draws. The probe reports A and B primary then secondary arrays as total, courtyard subset and surviving hero indices, followed by paired, garden and close-only lavender counts.

```sh
cd docs/coordination/evidence; (cat <<'EOF'
import {registerHooks} from 'node:module';
registerHooks({load(url,ctx,next){let r=next(url,ctx);if(url.endsWith('/world/athens_flora.js'))r.source=String(r.source)
.replace("if (i % 2 === 0) planesA.push(spot);","spot.auditIndex=i; if (i % 2 === 0) planesA.push(spot);")
.replace("planesBNoShadow.push(sp);\n      } else {\n        // Mediterranean umbrella","sp.auditCourt=true; planesBNoShadow.push(sp);\n      } else {\n        // Mediterranean umbrella")
.replace("const meadows=summerMeadows(", " console.error('PROBE',JSON.stringify([planesA,planesB,planesANoShadow,planesBNoShadow].map(a=>[a.length,a.filter(s=>s.auditCourt).length,a.filter(s=>s.auditIndex!=null).map(s=>s.auditIndex)])),lavender.spots.length,lavender.spots.filter(s=>beds.lavender.includes(s)).length,lavender03HeroSpots.length); const meadows=summerMeadows(");return r}})
EOF
sed -n '1,83p' plant-catalogue.mjs | sed "s|from '../../../src/world/athens_flora.js';|=await import('../../../src/world/athens_flora.js');|;s/^import {buildAtticaFlora/const {buildAtticaFlora/"
) | node --input-type=module 2>&1 | tail -15
```

Read the GLB JSON and binary chunks, compare mesh names and test JPEG equality using the recipe’s PIL settings.

```sh
python3 - <<'PY'
import ast, pathlib,io,json,hashlib
from PIL import Image
p=pathlib.Path('external_assets/pbr')
s=ast.parse(open('pipeline/build_botanical_models.py').read())
for a in ast.literal_eval(next(v.value for v in s.body if isinstance(v,ast.Assign) and v.targets[0].id=='SPECIES_SPECS')):
 b=(p/'models/trees'/(a['name']+'.glb')).read_bytes();n=int.from_bytes(b[12:16],'little');d=json.loads(b[20:20+n]);raw=b[n+28:];src=json.loads((p/a['src_gltf']).read_text())
 print(a['name'],d['meshes'][0]['name'],src['meshes'][a['mesh_idx']]['name'],hashlib.sha256(b).hexdigest()[:12])
 for k in ['nor','diff','arm']:
  img=Image.open(p/a['bark_'+k]).convert('RGB');img.thumbnail((1024,1024),Image.Resampling.LANCZOS)
  f=io.BytesIO();img.save(f,'JPEG',quality=86,optimize=True)
  v=d['bufferViews'][next(i['bufferView'] for i in d['images'] if i['name']==a['name']+'_'+k)]
  j=v.get('byteOffset',0); print(k,raw[j:j+v['byteLength']]==f.getvalue(),end=' ')
 print()
PY
```

The tree-coverage and street-herbs suites passed 24/24. Independent botany should rerun both blocks and check the limits against the source. D12 vegetation still awaits slice-ground. No live review or changes to planting, alpha, joins, roots or transitions.

