"""Writes docs/IMAGE-MAPPING.md from the manifest, the enhancement log and the built site (dist).
usage: python 4_mapping.py <cache log dir>"""
import json,os,sys,re,glob,collections
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); L=sys.argv[1]
M=json.load(open(f'{R}/scripts/image-manifest.json',encoding='utf-8')); use=collections.defaultdict(set)
for f in glob.glob(f'{R}/dist/**/*.html',recursive=True):
    t=open(f,encoding='utf-8').read(); pg='/'+os.path.relpath(f,f'{R}/dist').replace('\\','/').replace('index.html','')
    for i in re.findall(r'/images/(?:rooms|gallery|amenities)/([a-z0-9-]+?)-(?:480|960|1920|portrait)\.webp',re.sub(r'<head>.*?</head>','',t,flags=re.S)): use[i].add(pg)
AP=json.load(open(f'{R}/docs/photo-approvals.json')) if os.path.exists(f'{R}/docs/photo-approvals.json') else {}
def status(i): a=AP.get(i); return f"{a['status']} ({a['date']})" if a else 'Pending review'
hero=set(re.findall(r"'([a-z-]+)'",re.search(r'ORDER=\[(.*?)\]',open(f'{R}/scripts/5_flow_hero.py').read()).group(1))); rows=[]
for m in M:
    g=json.load(open(f"{L}/{m['id']}.json")); p=g['perspective']
    ops=['AI upscale 2x','white balance','exposure and warm-neutral grade','denoise and sharpen']+([f'perspective (roll {p[0]}°, tilt {p[1]}°, {round((1-p[2])*100)}% edge crop)'] if p else [])+['web crops']
    where=sorted(use[m['id']])+(['hero film'] if m['id'] in hero else [])
    rows.append(f"| `{m['src']}` | `{m['id']}.jpg` | {', '.join(where) or 'not placed'} | {'; '.join(ops)} | {status(m['id'])} |")
missing=[m['id'] for m in M if not use[m['id']] and m['id'] not in hero]
used={m['src'] for m in M}; rest=[f for f in sorted(os.listdir(f'{R}/public/images/original')) if f not in used and not re.search('dhyanalinga|adiyogi|marudamalai',f)]
open(f'{R}/docs/IMAGE-MAPPING.md','w',encoding='utf-8',newline='\n').write(f"""# Image mapping and approval

Originals are in `public/images/original/`, untouched as downloaded from vrhappyhomes.in. The `YYYY-MM_` prefix is the site's upload folder.
Enhanced masters are in `public/images/enhanced/`. Web sizes made from them are in `rooms/`, `gallery/` and `amenities/`.
Neither masters nor originals are copied into the deployed site.

**Do not deploy until every row reads Approved.** Decisions are kept in `docs/photo-approvals.json`; if a photo is enhanced again, remove its entry so it returns to `Pending review`.

The client approved all 37 photos together, by message, on 27 December 2026. They had been told that straightening `veda-seating` trimmed the air conditioner out of the top of the frame.

| Original | Enhanced | Used on | Enhancement | Approval |
|---|---|---|---|---|
{chr(10).join(rows)}

## Hero film

`public/videos/hero/hero-desktop.mp4` (1280x720) and `hero-mobile.mp4` (720x720, the right-hand side of the same film), 20 seconds, silent, looping.
Made from: {', '.join(f'`{h}`' for h in sorted(hero))}. The film was approved by the client on 27 December 2026.

- **Five room shots are AI-generated video** made in Google Flow (Omni 1.2 Flash), each using the enhanced photograph as its first frame. Four frames of each clip were compared with the photograph: no furniture, colour or layout change was seen. Views the camera moves into, such as the reflection in the Deluxe bedroom mirror, are generated.
- **The exterior is not generated.** It is a slow zoom over the enhanced photograph (`scripts/5_photo_exterior.py`). Flow's version was rejected because it scrambled small sign lettering; it is kept in `flow-clips/not-used/`.
- Google's visible watermark is left in place on the Flow shots.
- Made with `scripts/5_flow_hero.py` from `flow-clips/`. The previous film is in `flow-preview/previous-film/`.

## What was not done

- No object was removed, added or replaced. Cables, calendars and signs are as photographed.
- Barrel distortion was not corrected, because the lens is unknown and guessing could bend straight walls.
- Where a photo was overexposed in camera, the lost detail was left white rather than invented.

## Nearby attractions

These show places in Coimbatore, not the property. They come from the current vrhappyhomes.in site and were added at the owner's request on 2026-12-27. Only cropped and resized; no AI enhancement. **Before publishing, the owner must confirm the right to use them**; the files carry no photographer or licence details.

| Original | Used as | Location | Operations |
|---|---|---|---|
| `2024-03_dhyanalinga-temple.jpg` | `attractions/dhyanalinga.webp` | Home, Nearby | Cropped to 3:2 |
| `2024-03_the-adiyogi-statue-is.jpg` | `attractions/adiyogi.webp` | Home, Nearby | Cropped to 3:2 |
| `2024-03_marudamalai-temple.jpg` | `attractions/marudhamalai.webp` | Home, Nearby | Cropped to 3:2, removing a finger smudge at the top |

## AI-created welcome image (homepage hero only)

This is **not a photograph of the property**. It is an exception to the genuine-photographs rule, requested by the owner and approved by them on 2026-12-27.

| Source | Used as | Location | Operations | Status |
|---|---|---|---|---|
| `photo-review/vanakkam/casual-3-original-2K.png` | `hero/greeting-1280/1920/2560.webp`, `hero/greeting-phone.webp` | Home hero | Made in Google Flow (Nano Banana 3) using the real reception photo for the room's layout; modern desk, wall and decor, and the woman, are invented; resized, phone version cropped; Google mark left in place | Approved (2026-12-27), shown with the note "Welcome image created with AI". Replaced the earlier green silk saree version the same day |

## Original photos kept but not used

{', '.join(f'`{f}`' for f in rest)}

Reasons: duplicates; guests' names or faces visible (`banquet_0012`, `banquet_birthday`, `banquet_20230922_125018`, `banquet_55441`); construction rubble (`DSC00137`); stored debris (`IMG_8835`, the parking basement); a truck blocking the building (`VR-Complex2`); or not confirmed as taken at the property (`banquet_decore`).

## Rejected as stock imagery

The current site's lift button, security camera, electrical panel, parked cars, service icon photos, Unsplash files and "CozyStay" theme photos do not show VR Happy Homes and are not used.
""")
print(len(rows),'rows; not placed:',missing)
