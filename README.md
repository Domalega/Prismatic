# Prismatic

Prismatic is an offline WebGL editor for procedural wallpapers. Shape the composition, build a palette, add grain, and export a still frame at your display's resolution.

[Run locally](#run-locally) · [Wallpaper Engine](#wallpaper-engine) · [Architecture](docs/architecture.md)

![Prismatic studio showing the Black Sun preset and texture controls](docs/screenshots/studio.png)

[View Black Sun](docs/screenshots/black-sun.jpg) · [View Phosphor Cascade](docs/screenshots/cascade.png) · [View the mobile layout](docs/screenshots/mobile.png)

## Run locally

Open the root `index.html` in a browser with WebGL enabled. Keep the `Prismatic/` folder next to it. The editor uses local files and requires no installation, build, or server. The interface is in Russian.

## Edit and export

- **Пресеты** loads one of seven preset combinations. **Чёрное солнце** starts with a dark disc, a bright corona, and fine monochrome grain. The preset reapplies its colors and texture settings and clears the brush deformation. Use **Отменить мазок** to restore the previous deformation.
- **Форма** offers 13 compositions and controls for position, angle, curvature, width, scale, and variation.
- **Текстура** contains nine palettes, six editable colors, and a black-and-white filter for every composition. **Плотность точек** changes the size and coverage of the speckles. **Зернистость** sets texture intensity and turns the grain off at zero.
- **Инструменты** contains the deformation brush and animation controls. Drag on the canvas to deform it. Hold Shift while dragging or use the right mouse button to restore the shape. Press Ctrl+Z (Cmd+Z on macOS) to undo a stroke.
- Press H (Р on the Russian layout) to hide or restore the floating settings panel.
- **Экспорт** saves a PNG using a display preset or a custom width and height in pixels. The available presets include standard, ultrawide, portrait, and up to 8K sizes. Export uses the selected aspect ratio, color mode, and brush deformation. The browser and GPU determine the maximum dimensions. Total image area is limited to 33,177,600 pixels.

## Wallpaper Engine

1. Copy the complete `Prismatic/` folder into `wallpaper_engine/projects/myprojects/` while Wallpaper Engine is closed. You can also import `Prismatic/index.html` as a web wallpaper.
2. To transfer your current editor settings, choose **Экспорт → Сохранить project.json**, then replace the copied wallpaper's `project.json` with the exported file.

The exported settings include the composition, colors, texture, animation, and brush deformation. Re-export `project.json` after drawing on the canvas, then reapply the wallpaper. Earlier exports carry the composition settings and must be exported again to include brush deformation.
