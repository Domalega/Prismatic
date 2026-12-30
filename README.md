# Prismatic

[Editor](index.html) · [Gallery](index.html#gallery/all) · [Presentation](index.html#show/all) · [Архитектура сайта](docs/site.md)

Open **Каталог → Галерея** to browse the built-in wallpapers by collection. **Показ** starts a full-screen tour when supported. **К моей работе** returns to the untouched editor. **Изменить** opens the displayed wallpaper in the editor.

[Download individual Wallpaper Engine scenes with previews](wallpapers/README.md)

### [Сигнал 02 · Watch both series](index.html#show/series)

The local viewer plays twelve Signal 02 scenes, then four remastered Tau Ceti scenes. Press **← / →** to select a scene, **Space** to pause and **F** for full screen. **АВТО** advances every 16 seconds. **ZIP** downloads the current Wallpaper Engine project. To edit, use **Каталог → Сигнал 02** in the [studio](index.html).

[![Signal 02 and Tau Ceti](docs/screenshots/signal-02.jpg)](index.html#show/series)

[Visual references and scene notes](docs/signal-02.md)

Use the slider icon in the viewer to vary surface wear and generate a new set of markings. **ZIP** includes your current choices. In the studio, **Цвет → Грязь на модели** adjusts wear independently of film grain. **Слои → Маркировка** controls the style, number, scale, opacity and repeatable variant of the generated corner labels.

### [Тау Кита · First series](index.html#show/tau)

Open [Тау Кита](index.html#show/tau) locally to watch four animated encounters with the existing spacecraft. The tour starts with **Обратный прилив** and switches scenes every 18 seconds. Use **← / →** to leave the tour and choose a scene, or **Space** to pause. The viewer leaves your editor settings alone.

| Потеря сигнала | Обратный прилив | Ложный след | Цветение |
| --- | --- | --- | --- |
| [![Marathon](Prismatic/assets/presets/dropout.jpg)](wallpapers/dropout.jpg) | [![Meridian](Prismatic/assets/presets/undertow.jpg)](wallpapers/undertow.jpg) | [![Kestrel](Prismatic/assets/presets/decoy.jpg)](wallpapers/decoy.jpg) | [![Helix](Prismatic/assets/presets/bloom.jpg)](wallpapers/bloom.jpg) |

Prismatic is an offline WebGL editor for procedural wallpapers. Shape the composition, build a palette, add grain, and export a still frame at your display's resolution.

[Run locally](#run-locally) · [Wallpaper Engine](#wallpaper-engine) · [Architecture](docs/architecture.md)

![Prismatic studio showing the Black Sun preset and texture controls](docs/screenshots/studio.png)

[View Black Sun](docs/screenshots/black-sun.jpg) · [View Phosphor Cascade](docs/screenshots/cascade.png) · [View the mobile layout](docs/screenshots/mobile.png)

## Build your own scene

Choose **Каталог → Своя сборка** to start with an empty 3D workspace, or open **3D** on a background or ship. Add up to 48 blocks, wings, rings, cylinders, panels and nozzles. Drag a part to move it in the camera plane. Drag empty space to turn the assembly. Select a part in the list for precise position, size, rotation, material and visibility. **↔** mirrors a copy across the Z axis. Ctrl+Z and Ctrl+Shift+Z undo and redo edits on this tab.

Use **Сцена** to change the background and hull, **Цвет** for the palette and texture, **Слои** for labels and widgets, and **Кисть** for deformation and animation. **Случайный набор** and automatic changes set blur to zero. You can still add blur manually.

**Каталог → Сохранить** keeps a named snapshot under **Мои сцены** in the current browser. Search by name or filter by category. To move the scene to another computer, export a ZIP and choose **Каталог → Открыть** on the other computer.

## Bring models from Blender

1. In Blender, choose **File → Export → glTF 2.0** and select **glTF Binary (.glb)**. Leave Draco compression off. Export each object you want to move independently as a separate file.
2. In Prismatic, choose **3D → Импорт 3D** or drop several GLB or OBJ files onto the canvas. Each file becomes one centered, uniformly scaled object. **＋ Корабль** inserts a static copy of a built-in ship into the same scene.
3. Select an object in the list or on the canvas. Drag to move it, then use **Позиция**, **Размер** and **Поворот** for precise adjustments. **Из файла** restores its original colors. **Заменить файл** updates just that instance while keeping its placement and material choice.
4. Save the editable scene in **Каталог**. **Экспорт → Скачать сцену · ZIP** includes the visible models and textures for offline playback. **Сохранить сборку GLB** exports the visible 3D assembly with a node per imported instance.

GLB supports static triangle meshes, node transforms, normals, vertex colors, base color and embedded PNG/JPEG base color textures. OBJ supports geometry, normals and vertex colors. Triangulate concave faces before OBJ export. Native `.blend` files, OBJ material libraries, skeleton animation and procedural Blender shaders are unsupported.

The 48-object limit includes primitives and imported instances. Each file can contain up to 320,000 triangles and 32 MiB. A scene allows 640,000 imported triangles across instances, 48 MiB of unique decoded geometry and encoded images, and 32 megapixels of textures with a maximum side of 4096 pixels. Use **Копия** to reuse a mesh.

## Animate individual objects

Select a part or imported model in **3D → Анимация объекта**. Choose a shuttle, orbit or figure eight, or click **Нарисовать** and drag a loop from the object on the canvas. The stroke defines offsets relative to the object. Moving it shifts its whole route. Adjust cycle duration and phase per instance. Signed X, Y and Z speeds rotate the object independently, even without a path. Times are in seconds at scene speed 20.

**Пауза всем** freezes scene time. **Отключить** returns only this object to its base pose. Scene snapshots and wallpaper ZIPs retain motion. GLB exports the static rest pose.

## Spacecraft builder

| Меридиан | Сапсан | Спираль | Пепельный транзит |
| --- | --- | --- | --- |
| ![Station](Prismatic/assets/presets/meridian.jpg) | ![Twin engines](Prismatic/assets/presets/kestrel.jpg) | ![Sail array](Prismatic/assets/presets/helix.jpg) | ![Marathon](Prismatic/assets/presets/ash.jpg) |

Start with **Каталог → Космос**. Open **Сцена → 3D-модель на фоне** to place any of the four models on a landscape, a poster or an abstract background. **По композиции** restores the background's built-in model choice. **Без модели** leaves the scenery alone. Objects and packaging have their own camera and controls.

- Drag to orbit, Shift-drag to roll, Alt-drag to move the model, and scroll over the canvas to resize it. The sliders also work on touch screens.
- Try **Оборудование** on any ship, including Marathon. Choose solar panels, antenna masts or a docking assembly. **Цвет → Акцент 4** changes the paint.
- On the three new designs, adjust **Число секций** and **Размах** or use **Новая сборка**. **Полёт** runs the scene animation, including the station's inner ring, the extending engines or the rotating sail array.
- **Экспорт → Сохранить модель GLB** includes the selected hardware in its rest pose. PNG captures the visible frame. The Wallpaper Engine configuration includes the builder settings.

## Run locally

Open the root `index.html` in a browser with WebGL enabled. Keep the `Prismatic/` folder next to it. The editor uses local files and requires no installation, build, or server. The interface is in Russian.

## Live layers

Choose **Слои**, select a clock, date, dial, daily progress indicator or audio spectrum and click **+ Добавить**. Drag the layer, adjust its color and size, or enable **Только на этих обоях** to keep it on this composition. Text supports {TIME}, {SECONDS} and {DATE}. PNG captures the current frame. The browser simulates the spectrum. Wallpaper Engine supplies live audio levels.

In the legacy full catalog, **Часы**, **Показывать дату** and **Спектр музыки** provide a separate group of widgets with shared position, scale and color controls.

For **Капсула 141**, choose **Сцена → Режим капсулы** to switch between the original design, a clock face and a nine-part kinetic sculpture. **Цвета режима** applies the matching palette.

## Materials

For packaging and studio objects, open **Цвет**. **Глянец пластика** controls the strength and width of reflected lights. **Фактура пластика** changes the fine surface texture. **Металл деталей** blends brushed metal into selected hardware. All three controls are included in Wallpaper Engine exports.

## Kinetic motion

Choose a lens, cassette, acoustic probe, field kit, twin dispenser, stick pair or ration set. Enable **Сцена → Кинетика** to start its assembly sequence. Pause and drag **Раскрытие** to set a pose. Enable kinetics in the editor before exporting a single scene. The capsule uses its own resonance mode.

The lens, cassette and probe have removable rear covers. Turn them around and adjust **Раскрытие** with kinetics enabled to inspect the vents and fasteners. The VITA sections show citrus pulp, mango and lime gel, or a cereal filling depending on the package.

## VITA packaging

![VITA presets](docs/screenshots/packages.jpg)

**Каталог → Упаковка** contains four original 3D studies. Choose **Капсула 141**, **Двойная порция**, **Дуэт 08** or **Суточный рацион**. Drag to turn the objects and hold Shift to roll them. In **Сцена**, select **Вращать** for a turntable or **Запустить сборку** to lift and replace the lids. **Раскрытие** sets the separation manually. The palette controls the printed colors and plastic finishes.

## Industrial design

![Object presets](docs/screenshots/objects.jpg)

In **Каталог**, choose **Предметы** for the lens, data cassette, acoustic probe and **Полевой комплект**. Drag to rotate or choose **Сцена → Вращать**. The **Marathon** filter includes the **Тау Кита** series. The other filters group the library by subject. Each object uses model-space materials and a moving studio light response. **Изгиб** and **Ширина** adjust its viewing angle.

## UESC Marathon in 3D

![Ship model on a dark background](Prismatic/assets/presets/marathon.jpg)

Choose **UESC Marathon**, **Над маяком** or **Перигей**. Drag the canvas in **Каталог** or **Сцена** to orbit the model. Hold Shift to roll it. **Сцена → Вращать** starts continuous rotation independently of background animation. Use the signed speed slider to reverse it. Dragging stops rotation. **Исходный ракурс** restores the preset view. **Детализация корабля** adjusts material contrast and **Ширина** controls ship size. Press H for an unobstructed view.

**Экспорт → Сохранить модель GLB** saves the geometry with eight basic materials. The procedural rock shading, cast shadows, postprocessing and poster graphics belong to the wallpaper renderer. Use PNG to save their appearance. The shape is reconstructed from a single supplied reference, including an inferred reverse side.

| Над маяком | Перигей | Цитадель | Полярная ночь |
| --- | --- | --- | --- |
| ![Transit](Prismatic/assets/presets/transit.jpg) | ![Orbit](Prismatic/assets/presets/perigee.jpg) | ![Citadel](Prismatic/assets/presets/citadel.jpg) | ![Aurora](Prismatic/assets/presets/tundra.jpg) |

## Marathon-inspired posters

| Ретранслятор | Керамика | Тепловой след |
| --- | --- | --- |
| ![Relay station](Prismatic/assets/presets/relay.jpg) | ![Ceramic core](Prismatic/assets/presets/ceramic.jpg) | ![Thermal scan](Prismatic/assets/presets/infra.jpg) |

Open **Каталог** and choose Ретранслятор, Керамика or Тепловой след. Each poster combines an animated procedural background with separately editable lettering and symbols. Use **Кисть → Анимация** to start motion.

## Layers

- Open **Слои** to select an object on the canvas or in the list. Drag it to move. Drag the corner dot to rotate and scale together. Use the sliders for precise changes.
- Choose **+ Текст** for multiline text, click a shape to insert it, or use **Краска** to draw. Each stroke is a separate layer. Switch to **Выбор** to move or recolor a stroke.
- Use the arrows to change stacking order, **Копия** to duplicate and **Удалить** to remove. Ctrl+Z and Ctrl+Shift+Z undo and redo layer changes on this tab.
- Items marked ◇ belong to the current poster. **Скрыть разметку** hides them together. **Сбросить разметку** restores the original labels and symbols. Custom layers stay across presets. The global **Сбросить** resets the entire composition including layers.
- The editor saves layers locally. PNG and Wallpaper Engine exports include visible artwork and omit selection outlines. Use the same display proportions to preserve the layout.

## Edit and export

- **Каталог** loads one of 27 preset combinations. **Чёрное солнце** starts with a dark disc, a bright corona, and fine monochrome grain. The preset reapplies its colors and texture settings and clears the brush deformation. Use **Отменить мазок** to restore the previous deformation.
- **Сцена** offers 29 compositions and controls for position, angle, curvature, width, scale, and variation.
- **Цвет** contains 29 palettes, six editable colors, and a black-and-white filter for every composition. **Плотность точек** changes the size and coverage of the speckles. **Зернистость** sets texture intensity and turns the grain off at zero.
- **Кисть** contains the deformation brush and animation controls. Drag on the canvas to deform it. Hold Shift while dragging or use the right mouse button to restore the shape. Press Ctrl+Z (Cmd+Z on macOS) to undo a stroke.
- Press H (Р on the Russian layout) to hide or restore the floating settings panel.
- **Экспорт** saves a PNG using a display preset or a custom width and height in pixels. The available presets include standard, ultrawide, portrait, and up to 8K sizes. Export uses the selected aspect ratio, color mode, and brush deformation. The browser and GPU determine the maximum dimensions. Total image area is limited to 33,177,600 pixels.

## Wallpaper Engine

1. Choose **Экспорт**, enter a wallpaper name and click **Скачать сцену · ZIP**.
2. Extract the enclosed folder to `wallpaper_engine/projects/myprojects/`. The folder contains the player, preview, project properties and editable scene data.
3. Select the wallpaper by its name. Its properties control animation, speed, brightness, frame rate and, for 3D scenes, rotation. The wallpaper stays on the exported composition.

To edit the result, choose **Каталог → Открыть** in Prismatic and select the original ZIP or its extracted `scene.json`. The export includes visible layers and parts. Use **Сохранить** in the catalog to keep a local copy with hidden items as well.

For existing multi-scene projects, copy the complete `Prismatic/` folder. **Экспорт → Для старого проекта Wallpaper Engine → Сохранить общий project.json** keeps the full catalog and its original controls. Replace the copied folder's `project.json` with that file.
