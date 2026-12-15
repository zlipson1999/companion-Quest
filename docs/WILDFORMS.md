# Companion Quest · V14 Wildforms

Wildforms builds on East Lane. Open [Sunkist Lane](https://zlipson1999.github.io/companion-Quest/?sunkist=1) for the new chapter. Its entry point is the title screen. Choose **Companion gallery**. Selecting the family name opens the complete list. Filtering searches all species, prior mountain dog names, family numbers and types. The gallery is read-only. The ordinary index still honors discovery.

## Field art

The production sheets in `assets/illustrated/companions-authored/field14/` are original transparent PNGs. Each of the first 48 sheets has five rows and three columns. Pages 01–12 contain the front drawings. Pages 13–24 contain the corresponding rear drawings. Pages 25–36 and 37–48 show strides from those two angles. The last row of pages 01, 13, 25 and 37 is **superseded concept art**. The runtime ignores it. All four new views of the three adult paths come from page 49 alone. Pages 12, 24, 36 and 48 have additional studies in the last row. The three sleeping starters use page 12.

The registry records SHA-256 hashes and source rectangles. The renderer clips the original files at runtime, including a vector outline where nearby drawings overlap the same rectangle. Only silhouettes and hit effects use tint. The game uses a planted pose and a reach pose. A rear stride alternates paws by reflecting the lifted-foot frame. Reduced motion holds the planted pose. Side steps use the profile reach in either direction. These are stylized handheld cycles.

## Growth and saves

The main line is Pebblepup → Shaloper → Cairnine. The player's final specialization in Sunkist Lane offers three alternatives after Shaloper. Each of these alternatives is a fully grown animal.

| Path | Previous label | Current label | Distinguishing anatomy |
| --- | --- | --- | --- |
| Force | Granitusk | Bouldog | Broad jaw, stub tail and oversized basalt forepaws |
| Guardian | Cairnheart | Mossward | Upright leaves and a sheltering coat |
| Runner | Cragrunner | Fellstride | Swept ears, narrow waist and an arched blue tail |

The species keys remain `pebblepup`, `cairnhound` and `monolithound`. The last key combines with `growthPath` to distinguish the three specialists. Rowan uses the nicknames Shale and Cairn. Previously generated display names are normalized on party load. Historical journal entries stay untouched. Old photos that predate path storage may show the base species. Newly created home photos store the path.

The new physical shapes and field notes retain each family's combat and training data. The other 57 adult species retain the same appearance across the three move specializations. The displayed skill, effect and learned move still distinguish the chosen path. Each family has a habitat observation and a short line for a completed signature attack.

## Verification

Run these commands from the game root after installing the same dependencies as East Lane.

```sh
node --no-warnings --import ./tools/register-esm.mjs tools/field-frames.mjs
node --no-warnings --import ./tools/register-esm.mjs tools/test_field_art.mjs
npm run test:moves
npm run test:living
npm test
```

To rebuild the atlas tables, use the first command with `--write`. The original people and obstacle selections are copied by `node --import ./tools/register-esm.mjs tools/resident-atlas.mjs`. Leave the earlier masters available for historical checks. The current runtime excludes the old companion sheets. The development checks for those older masters still run alongside the new coverage test.
