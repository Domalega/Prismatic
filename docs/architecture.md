# Architecture

The root `index.html` is the editor. `Prismatic/index.html` is the entry point for Wallpaper Engine. Both load the same renderer and settings from `Prismatic/assets/`. The wallpaper folder contains everything its entry point needs, including the default `project.json`.

| File                                | Responsibility                                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `settings.js` and `palette-data.js` | Defaults, presets, setting validation, saved state, and Wallpaper Engine properties          |
| `shaders.js` and `renderer.js`      | WebGL composition, color conversion, grain, deformation sampling, and optional two-pass blur |
| `brush.js`                          | Pointer handling, undo history, and persistence for the deformation texture                  |
| `studio.js` and `studio.css`        | The editor layout, controls, preset browser, and export menu                                 |
| `graphics.js` | Canvas 2D layers, poster labels, editing, local persistence and export compositing |
| `app.js`                            | Runtime state, animation, PNG rendering, and the Wallpaper Engine callback                   |

Scripts are loaded in order as classic scripts so both entry points work when opened from local disk. Preview and PNG export use the same drawing pipeline and settings. The black-and-white filter converts procedural colors to Rec. 709 luma before the shared texture pass. Standard compositions use soft film grain. Solar Corona uses a higher-contrast speckle pattern. Both textures are sampled in screen space and scaled for larger exports.

The editor uses the existing `prismatic-v1` and `prismatic-warp-v1` storage keys. Existing compositions retain their numeric IDs, and Solar Corona is appended as ID 12. Wallpaper Engine can read the original color and slider properties. The new `monochrome` property defaults to false when the host does not supply it.

The exported `prismaticwarp` property stores the same Base64-encoded brush texture used by the editor's local storage. In wallpaper mode the host callback applies that texture. An empty value restores the undeformed canvas.

## Poster compositions and graphic layers

Layouts 13–15 use procedural terrain, a shaded ribbed ring and a scan-line field. Their artwork is generated locally. A second canvas draws poster markings and custom layers at device resolution. Only the background needs to redraw during animation. Layer centers are normalized to the viewport, and layer sizes use the shorter edge. PNG export redraws these vectors at the requested size after the WebGL passes.

The editor persists the ordered layer array under `prismatic-graphics-v5`. The hidden Wallpaper Engine text property `prismaticlayers` carries the same JSON. A layer with a scope belongs to one layout. Layers without a scope appear on all layouts. An empty array removes all graphics, while a missing configuration uses the default poster templates.

## 3D scenes

Layouts 16, 17 and 20 share the deterministic mesh in marathon.js. The first flight frame builds a depth-tested offscreen pass and a light-space shadow map. Later frames reuse the shadow texture while the view rotates. The background shader samples the ship before deformation output, grain and blur. The independent layer canvas stays above it. Layouts 18 and 19 use procedural architecture and aurora shaders.

The GLB writer groups triangles by material, preserving the same local coordinates and flat normals. Material colors are exported in linear space. The web shader computes the detailed surface appearance.

## Materials and filtering

The object and package shaders share a studio lighting function. Surface grain follows local coordinates. The light panels are defined in view space. Turned collars use a circular brushing tangent, while the grille and flat inserts use linear brushing. Packaging renders a light-space depth pass before the color pass to shade moving parts.

The ship pass uses power-of-two color targets with trilinear mipmaps. Lower frequencies dominate in the landscape compositions. Detail controls the contrast of material variation and sky bounce. The editor and wallpaper share the same camera transforms, including manual roll and continuous rotation. The speed is independent of background time.

Layouts 21–23 and 27 use a separate program compiled on demand. The shader in objects.js traces rounded solids, then samples the distance field for surface normals, ambient occlusion and light visibility. The same warp texture, film grain, layer and PNG paths are used throughout.

The direction draws on the industrial design and visual hierarchy described in [Bungie's ArtStation presentation](https://magazine.artstation.com/2026/06/bungie-marathon-art-blast/) and the racing, photography and game references [Joseph Cross discussed in 2023](https://www.pushsquare.com/news/2023/05/marathon-channelling-mirrors-edge-wipeout-formula-one-with-striking-art-style). The three objects are original designs.

Object views use four rotated-grid samples per pixel before grain and blur. Layout 27 renders three solids in a fixed depth order with separate local centers.

## Packaging

Layouts 24–26 and 28 (including internal capsule variants 29 and 30) use packages.js. Rounded cross sections form each body, neck and lid. The renderer maps locally generated labels by perimeter distance, caches textures by palette and draws the parts into a depth-tested mipmapped target. The opening slider sets the starting phase of the assembly cycle. Orbit and continuous spin work independently. Both HTML entry points share these shaders and geometry.

## Verification

Open both entry points directly in a WebGL-enabled browser. In the editor, apply a colored preset and toggle the black-and-white filter. Apply Black Sun and move **Плотность точек** and **Зернистость** through their ranges. Check that the zero-grain image stays the same as density changes. Export a PNG at a monitor preset and at a custom size, then inspect the resolution and colors. Check brush undo and reload the editor to verify that the last settings were saved. Open the wallpaper entry point with its complete folder and verify that the canvas renders.
