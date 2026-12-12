# Terrain Art

## Art direction

**Lantern Reach is the official visual direction for Voxel Sandbox Engine.**
Sunwashed supplies the block textures. The trees, meadow plants and evening
lights give the landscape its character. Use these two playable references
when judging new art.

| [Sunwashed Song](../assets/terrain/canopy/sunwashed-song.pixel.json) | [Lantern Reach](../assets/terrain/canopy/README.md) |
| --- | --- |
| ![Willow, ash and oak in a morning meadow](../assets/terrain/canopy/sunwashed-song.png) | ![Three floating islands at sunset](../assets/terrain/canopy/dusk.png) |
| Look across the meadow at walking height. Leave room to see the next ledge and the ground beneath the flowers. | Watch the light change on the path. Give the first glowing pods a dark enough backdrop to stand out. |

- **Keep the block shapes clear.** Break up a crown with holes, a few long
  branches and moving tips. A willow should read differently from an oak
  even in silhouette. The player should still see where a block ends.
- **Vary the scale of the marks.** Connect broad patches across seams, vary
  the grain inside them and leave quiet stretches between clusters. Check a
  hillside for repeated stamps, regular spacing and identical gap outlines.
- **Let the light move.** Use cool greens in shade and small warm accents
  against them. Keep sun direction out of the textures. A glowing fruit
  should cast light on nearby bark when the quality preset has room.
- **Anchor the motion.** Roots hold, tips bend, leaves turn as they drop.
  Wind and shadow should agree. Cut a supporting block and the detail leaves
  with it. Keep the editable [Pixel Workshop sources](../assets/terrain/canopy/README.md).

## Terrain palette

Sunwashed keeps the stronger noise pass selected for v0.24.0. Its 14 original
face families use opaque source pixels. The three [canopy families](#canopy-trees)
added in v0.28.0 use binary cutouts. Each family contains 64 slots of 32×32
pixels with 16 corner patterns and four interior alternatives. The retained
[Sunwashed, Wildwood and Mineral Frontier studies](../assets/terrain/studies-2026-11-08/README.md)
remain available for future biome work, with their original comparison passes.

## Editable source and exports

- [Sunwashed manifest](../assets/terrain/sunwashed/manifest.json): the ordered
  list of 17 native Workshop sources, preview PNGs, edge modes and representative
  colors. Each editable sheet is 256×256, with tiles in an 8×8 grid.
- [Study provenance](../assets/terrain/sunwashed/provenance.json): exact pixel
  hashes connecting grass top, dirt, stone and bark to the selected study.
- [Export verification](../assets/terrain/sunwashed/verification.json): palette,
  opacity, tile counts and compatible-edge checks from the latest export.
- [Compact runtime art](../src/assets/terrain-art.json) uses indexed RGB rows.
  Only the three cutout families reserve a space for a transparent pixel.
- The [runtime and UI atlas](../src/assets/terrain-atlas.png) is 1024×1088,
  32 columns by 34 rows. Each family occupies 64 consecutive tile slots.
- [Canopy originals](../assets/terrain/canopy/README.md) include the layered
  paintings, cutout studies and the separate 40-sprig sheet for moving details.

All artwork is original and authored through Pixel Workshop's actual
`createDocument`, `applyCommands`, `composite` and PNG-export engine. The pinned
source is [Workshop commit 718f177](https://github.com/apolito53/pixel-workshop/tree/718f17700084a8c356e3babe6b17b7774a570c1e).
Only the authoring scripts require Workshop. Its 512px document limit keeps
editable families in separate sheets.

## Editing and regenerating

Import the desired `.pixel.json` file from `assets/terrain/sunwashed/` into
Workshop, edit it, and save it back to the matching source path. Node 24 can
import the pinned shared TypeScript engine directly. From the repository root:

```powershell
node scripts/export_sunwashed_art.mjs C:/path/to/pixel-workshop
node scripts/author_canopy_sprigs.mjs C:/path/to/pixel-workshop --export-only
```

The first command accepts an optional second path to a directory containing
the manifest and sheets. It composites the native sources, checks their
edge contracts and opacity, limits the global palette to 91 indexed symbols,
and rebuilds the runtime JSON, atlas, family PNGs and verification report.
The second command exports the [sprig sheet](../assets/terrain/canopy/sprigs.pixel.json)
as a PNG and [runtime data](../src/assets/canopy-sprigs.json). Both commands
preserve editable source files.

Only run the following recipes to intentionally replace their native sheets.

- [author_sunwashed_art.mjs](../scripts/author_sunwashed_art.mjs) recreates
  the original 14 sources. It preserves the canopy entries in the manifest.
- [author_canopy_art.mjs](../scripts/author_canopy_art.mjs) rebuilds the
  three connected sheets from the spray studies and exports the atlas.
- [author_canopy_sprigs.mjs](../scripts/author_canopy_sprigs.mjs) without
  `--export-only` repaints the 40 wind-animated drawings and exports them.

Each recipe takes the same Workshop path as its first argument.
The ignored local engine snapshot from the initial pass remains under
`logs/visual-runs/2026-11-07-art-upgrade/workshop-engine/` in the canonical
checkout. A separate checkout of the pinned revision is equally suitable.

The earlier Moss & Ember sheet and its author/export scripts are preserved as
an archive. The active exporter is `export_sunwashed_art.mjs`; the older
`export_terrain_art.mjs` targets the superseded layout and must not overwrite
current runtime outputs.

## Connected patterns and face orientation

[blockTextureSelection.ts](../src/blockTextureSelection.ts) owns matching CPU
and GLSL integer hashes. World-meter cells share corner values, with image
`NW=1`, `NE=2`, `SE=4`, `SW=8`; an independent hash chooses one of four interiors.
A family's tile offset is `cornerMask + interiorAlternative * 16`. There are no
rotations or mirrors. The selector is stable at negative coordinates, across
chunk boundaries and after terrain edits without adding saved terrain data.

[blockTextureTiles.ts](../src/blockTextureTiles.ts) preserves world-space face
projection for greedy chunks, mesh workers and partial terrain. Top/bottom faces
use X/Z; side faces use the horizontal face axis and world Y. Tile selection
stays in the fragment shader, so greedy quads need no per-block subdivisions.
Irregular damage faces still use the existing dominant-axis projection.

Thirteen families connect on both image axes. Grass/moss side art deliberately puts
vegetation above earth, so those two families join horizontally; vertically
stacked caps retain their block-by-block boundary. Wood end grain and lamps
are object motifs with four alternatives repeated over the corner masks.
The manifest owns the mode of each family.

The canvas atlas stores its first row at the top. With `CanvasTexture.flipY`
enabled, the shader maps image row R to GPU row `rows - 1 - R`. Local V grows
upward, so the top image corners use world cell `y + 1`. Nearest filtering,
no mipmaps and a half-texel inset preserve pixels without adjacent-tile bleed.
Keep this orientation consistent with UI crops and exporter row order.

## Leaf cutouts

For the original Leaves block, [leafCutout.ts](../src/leafCutout.ts) applies a
stable, clustered pixel cutout over the opaque Sunwashed art. The gaps use
world-space face coordinates and vary between
successive planes, so stacked foliage does not repeat a clear tunnel through
the entire canopy. The same discard rule must run in the visible material and
directional shadow depth material; the sun-glare query uses the visible
material's real depth.

The v0.25.3 mask replaces the first pass's repeated diamond/plus stamps with
continuous noise at different scales. This varies gap outlines, sizes and local
density across block boundaries. Integer hash/interpolation rules keep the CPU
reference and shader consistent, including negative coordinates. The pattern
depends on world position and face depth, with no time or camera input.

[blockTextureAtlas.ts](../src/blockTextureAtlas.ts) owns the shared shader
patch and attaches matching depth/distance materials to terrain meshes. Those
materials share the visible material's lifecycle. Full and damaged terrain
both cast from their sun-facing surfaces using the
[terrain shadow depth calculation](architecture.md#lighting-and-sky).
Damaged leaves use the same cutouts in visible rendering, shadow depth and
glare occlusion.

Leaves remain solid gameplay blocks. Their separate rendering/light rule
retains surfaces behind the gaps, lets the existing sky-connectivity flood
through, and passes Lamp block light with its normal one-level-per-cell decay.
The sky baseline is still a binary outdoor/sealed classification; directional
cutout shadows supply the filtered sunlight. Partial damage retains the leaf
rule. Bushes and opaque building materials keep their previous behavior.

## Canopy trees

Honey Oak, Rain Willow and Lantern Ash each have 64 distinct cutouts. The
[authoring recipe](../scripts/author_canopy_art.mjs) samples irregular patches
from the study and finds low-cost paths through overlapping strips. The shared
edges match in color **and** transparency. About 38% of each sheet is open.
A world-plane offset in the [selector](../src/blockTextureTiles.ts) varies the
pattern through stacked layers while keeping adjacent faces connected. The
visible, depth and distance shaders sample the same alpha on full and cut
blocks. The original Leaves mask runs only on that original material.

[Tree shapes](../src/canopyTrees.ts) start with face-connected wooden limbs.
Overlapping clusters fill out a broad oak, trailing willow or crooked ash.
Every chunk stamps just its own part of a tree from the same seeded root.
See [world generation and saves](architecture.md#items-inventory-and-persistence) for compatibility and
[Lantern Reach](controls.md#world-flow) for the sunset walk.

[Surface details](../src/canopyDetails.ts) come from intact blocks and clear
space around them. The [renderer](../src/canopyRenderer.ts) keeps five bounded
instance batches for sprigs, apples, pods, sparks and falling leaves. The
[meshes](../src/canopyMeshes.ts) animate from a shared play clock. The same
wind moves sprigs and their shadow casters. Each pod has its own ignition
phase. Nearby pods borrow spare point lights after player Lamps. Potato keeps
the glowing geometry and glints without the local spill. The decorations
are visual only. Removing or carving an anchor drops its decorations.

## Meadow cover

Every generated world uses the same foliage art, including older saves.
The saved tree generator controls the shape of the trees. The renderer
adds movement to ordinary Leaves and shorter sprays to Bush. Neither
acquires the signature fruit of a named species.

Two scales of continuous noise shape the grass patches. A third groups
the flower colors and oats. Exposed grass over dirt can carry bells and
wildflowers, with ferns in leaf shade. Sand carries sparse golden oats.
Moss keeps its shorter tufts and trailing ivy. Roofs, cut anchors and
unsupported turf stay clear. Superflat Lab skips automatic ground cover.

Small plants share the existing sprig batch and fade over the last part of
their 16, 24 or 32 meter range. Color, depth and distance passes all use
the player's position. The renderer reorders nearby chunks in half-chunk
steps with stable ties so worker arrival order cannot select different
plants at the draw limit.

On browsers with parallel shader compilation, loading a canopy save starts
compiling terrain and detail materials with the active preset's light count
before chunks arrive. The sun-glare occlusion pass uses a separate linear
output program. Check both the first view and the first turn into the sun in
a fresh browser profile when changing these shaders.

## Color, previews and resources

Authored texture pixels own terrain hue. Full chunks, workers and partial
meshes carry neutral baked light; applying the former material tint again would
muddy the art. Keep existing Lamp emission, block light, sealed-room lighting,
day/night and fog paths. The Lamp tile's dark housing still participates in
its existing whole-face emission behavior.

`BLOCKS.color` holds representative Sunwashed tones in linear RGB for debris,
poofs, marks and Three.js brush previews. The 2D minimap converts them to display
sRGB before applying its existing height shade. Palette changes must preserve
that distinction; canvas bytes and Three.js linear channels differ.

Hotbar, Inventory, Backpack and Builder share CSS cube previews cropped from
the same two-dimensional atlas. Top and side families use the common face
mapping helper. Material instances own their small CanvasTexture and release
it through the existing lifecycle; no external image request can finish late.

## Verification

Use [the testing map](testing.md): world, lighting and partial-terrain cover the
shared material contract, with menus/inventory for preview consumers and workers
for shared mesh changes. The block-texture tests cover atlas order, malformed
pixels, negative-coordinate joins, family-specific edge modes, exact selected
study pixels, image/GPU orientation, menu crops and full/worker/partial UV parity.
A production build checks the JSON/PNG bundling boundary.

Inspect actual terrain in Chrome: repeated ground and walls, grass caps and
vertical bark, carved faces, lit and sealed Lamp surfaces, and menu previews at
normal and narrow widths. Native-sheet inspection and CPU hash tests do not
establish browser shader compilation or in-world lighting by themselves.
For leaves, also inspect sky and opaque blocks through the gaps, layered
canopies, their filtered sun shadows, Lamp spill, and partially carved foliage.
Use [the canopy cases](../tests/canopy.ts) in world, lighting and builder for
legacy chunk fingerprints, worker parity, walkable bridges, planting, perches,
motion bounds, removal and light priority. In Chrome, travel each path and
check dusk, a partial cut under a pod, world exit, reload and Potato mode.
Check Sunwashed Song on a fresh library and a library with an existing Classic
save. Cross a chunk seam at walking height and compare the same seed on
Normal and Potato. Verify that building a roof hides the flowers underneath.
