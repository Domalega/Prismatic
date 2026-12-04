# Architecture

The root `index.html` is the editor. `Prismatic/index.html` is the entry point for Wallpaper Engine. Both load the same renderer and settings from `Prismatic/assets/`. The wallpaper folder contains everything its entry point needs, including the default `project.json`.

| File                                | Responsibility                                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `settings.js` and `palette-data.js` | Defaults, presets, setting validation, saved state, and Wallpaper Engine properties          |
| `shaders.js` and `renderer.js`      | WebGL composition, color conversion, grain, deformation sampling, and optional two-pass blur |
| `brush.js`                          | Pointer handling, undo history, and persistence for the deformation texture                  |
| `studio.js` and `studio.css`        | The editor layout, controls, preset browser, and export menu                                 |
| `app.js`                            | Runtime state, animation, PNG rendering, and the Wallpaper Engine callback                   |

Scripts are loaded in order as classic scripts so both entry points work when opened from local disk. Preview and PNG export use the same drawing pipeline and settings. The black-and-white filter converts procedural colors to Rec. 709 luma before the shared texture pass. Standard compositions use soft film grain. Solar Corona uses a higher-contrast speckle pattern. Both textures are sampled in screen space and scaled for larger exports.

The editor uses the existing `prismatic-v1` and `prismatic-warp-v1` storage keys. Existing compositions retain their numeric IDs, and Solar Corona is appended as ID 12. Wallpaper Engine can read the original color and slider properties. The new `monochrome` property defaults to false when the host does not supply it.

The exported `prismaticwarp` property stores the same Base64-encoded brush texture used by the editor's local storage. In wallpaper mode the host callback applies that texture. An empty value restores the undeformed canvas.

## Verification

Open both entry points directly in a WebGL-enabled browser. In the editor, apply a colored preset and toggle the black-and-white filter. Apply Black Sun and move **Плотность точек** and **Зернистость** through their ranges. Check that the zero-grain image stays the same as density changes. Export a PNG at a monitor preset and at a custom size, then inspect the resolution and colors. Check brush undo and reload the editor to verify that the last settings were saved. Open the wallpaper entry point with its complete folder and verify that the canvas renders.
