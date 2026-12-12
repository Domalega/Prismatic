# Prismatic

Prismatic is an offline WebGL editor for procedural wallpapers. Shape the composition, build a palette, add grain, and export a still frame at your display's resolution.

[Run locally](#run-locally) · [Wallpaper Engine](#wallpaper-engine) · [Architecture](docs/architecture.md)

![Prismatic studio showing the Black Sun preset and texture controls](docs/screenshots/studio.png)

[View Black Sun](docs/screenshots/black-sun.jpg) · [View Phosphor Cascade](docs/screenshots/cascade.png) · [View the mobile layout](docs/screenshots/mobile.png)

## Run locally

Open the root `index.html` in a browser with WebGL enabled. Keep the `Prismatic/` folder next to it. The editor uses local files and requires no installation, build, or server. The interface is in Russian.

## Live layers

Choose **Слои**, select a clock, date, dial, daily progress indicator or audio spectrum and click **+ Добавить**. Drag the layer, adjust its color and size, or enable **Только на этих обоях** to keep it on this composition. Text supports {TIME}, {SECONDS} and {DATE}. PNG captures the current frame. The browser simulates the spectrum. Wallpaper Engine supplies live audio levels.

In Wallpaper Engine, **Часы**, **Показывать дату** and **Спектр музыки** provide a separate group of widgets with shared position, scale and color controls.

For **Капсула 141**, choose **Форма → Режим капсулы** to switch between the original design, a clock face and a nine-part kinetic sculpture. **Цвета режима** applies the matching palette.

## Materials

For packaging and studio objects, open **Текстура**. **Глянец пластика** controls the strength and width of reflected lights. **Фактура пластика** changes the fine surface texture. **Металл деталей** blends brushed metal into selected hardware. All three controls are included in Wallpaper Engine exports.

## Kinetic motion

Choose a lens, cassette, acoustic probe, field kit, twin dispenser, stick pair or ration set. Enable **Форма → Кинетика** to start its assembly sequence. Pause and drag **Раскрытие** to set a pose. In Wallpaper Engine turn on **Кинетика предметов** and **Анимация**. The capsule uses its own resonance mode.

The lens, cassette and probe have removable rear covers. Turn them around and adjust **Раскрытие** with kinetics enabled to inspect the vents and fasteners. The VITA sections show citrus pulp, mango and lime gel, or a cereal filling depending on the package.

## VITA packaging

![VITA presets](docs/screenshots/packages.jpg)

**Пресеты → Упаковка** contains four original 3D studies. Choose **Капсула 141**, **Двойная порция**, **Дуэт 08** or **Суточный рацион**. Drag to turn the objects and hold Shift to roll them. In **Форма**, select **Вращать** for a turntable or **Запустить сборку** to lift and replace the lids. **Раскрытие** sets the separation manually. The palette controls the printed colors and plastic finishes.

## Industrial design

![Object presets](docs/screenshots/objects.jpg)

In **Пресеты**, choose **Предметы** for the lens, data cassette, acoustic probe and **Полевой комплект**. Drag to rotate or choose **Форма → Вращать**. The **Marathon** filter groups all sixteen related presets. The other filters group the library by subject. Each object uses model-space materials and a moving studio light response. **Изгиб** and **Ширина** adjust its viewing angle.

## UESC Marathon in 3D

![Ship model on a dark background](Prismatic/assets/presets/marathon.jpg)

Choose **UESC Marathon**, **Над маяком** or **Перигей**. Drag the canvas in **Пресеты** or **Форма** to orbit the model. Hold Shift to roll it. **Форма → Вращать** starts continuous rotation independently of background animation. Use the signed speed slider to reverse it. Dragging stops rotation. **Исходный ракурс** restores the preset view. **Детализация корабля** adjusts material contrast and **Ширина** controls ship size. Press H for an unobstructed view.

**Экспорт → Сохранить модель GLB** saves the geometry with eight basic materials. The procedural rock shading, cast shadows, postprocessing and poster graphics belong to the wallpaper renderer. Use PNG to save their appearance. The shape is reconstructed from a single supplied reference, including an inferred reverse side.

| Над маяком | Перигей | Цитадель | Полярная ночь |
| --- | --- | --- | --- |
| ![Transit](Prismatic/assets/presets/transit.jpg) | ![Orbit](Prismatic/assets/presets/perigee.jpg) | ![Citadel](Prismatic/assets/presets/citadel.jpg) | ![Aurora](Prismatic/assets/presets/tundra.jpg) |

## Marathon-inspired posters

| Ретранслятор | Керамика | Тепловой след |
| --- | --- | --- |
| ![Relay station](Prismatic/assets/presets/relay.jpg) | ![Ceramic core](Prismatic/assets/presets/ceramic.jpg) | ![Thermal scan](Prismatic/assets/presets/infra.jpg) |

Open **Пресеты** and choose Ретранслятор, Керамика or Тепловой след. Each poster combines an animated procedural background with separately editable lettering and symbols. Use **Кисть → Анимация** to start motion.

## Layers

- Open **Слои** to select an object on the canvas or in the list. Drag it to move. Drag the corner dot to rotate and scale together. Use the sliders for precise changes.
- Choose **+ Текст** for multiline text, click a shape to insert it, or use **Краска** to draw. Each stroke is a separate layer. Switch to **Выбор** to move or recolor a stroke.
- Use the arrows to change stacking order, **Копия** to duplicate and **Удалить** to remove. Ctrl+Z and Ctrl+Shift+Z undo and redo layer changes on this tab.
- Items marked ◇ belong to the current poster. **Скрыть разметку** hides them together. **Сбросить разметку** restores the original labels and symbols. Custom layers stay across presets. The global **Сбросить** resets the entire composition including layers.
- The editor saves layers locally. PNG and Wallpaper Engine exports include visible artwork and omit selection outlines. Use the same display proportions to preserve the layout.

## Edit and export

- **Пресеты** loads one of twenty-three preset combinations. **Чёрное солнце** starts with a dark disc, a bright corona, and fine monochrome grain. The preset reapplies its colors and texture settings and clears the brush deformation. Use **Отменить мазок** to restore the previous deformation.
- **Форма** offers 28 compositions and controls for position, angle, curvature, width, scale, and variation.
- **Текстура** contains twenty-four palettes, six editable colors, and a black-and-white filter for every composition. **Плотность точек** changes the size and coverage of the speckles. **Зернистость** sets texture intensity and turns the grain off at zero.
- **Кисть** contains the deformation brush and animation controls. Drag on the canvas to deform it. Hold Shift while dragging or use the right mouse button to restore the shape. Press Ctrl+Z (Cmd+Z on macOS) to undo a stroke.
- Press H (Р on the Russian layout) to hide or restore the floating settings panel.
- **Экспорт** saves a PNG using a display preset or a custom width and height in pixels. The available presets include standard, ultrawide, portrait, and up to 8K sizes. Export uses the selected aspect ratio, color mode, and brush deformation. The browser and GPU determine the maximum dimensions. Total image area is limited to 33,177,600 pixels.

## Wallpaper Engine

1. Copy the complete `Prismatic/` folder into `wallpaper_engine/projects/myprojects/` while Wallpaper Engine is closed. You can also import `Prismatic/index.html` as a web wallpaper.
2. To transfer your current editor settings, choose **Экспорт → Сохранить project.json**, then replace the copied wallpaper's `project.json` with the exported file.

The exported settings include the composition, colors, texture, animation, brush deformation, and graphic layers. Copy the updated Prismatic folder for layer support. Re-export `project.json` after drawing on the canvas, then reapply the wallpaper. Earlier exports carry the composition settings and must be exported again to include brush deformation.
