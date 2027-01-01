<p align="right"><a href="README.md" title="Русский">RU</a> / <strong>EN</strong></p>

<p align="center">
<a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/prismatic-en.svg">
    <img alt="Prismatic interactive wallpapers. Open Light Guide to steer light around a glass loop." src="docs/readme/prismatic-en.gif" width="680">
  </picture>
</a>
</p>

I made [47 live wallpapers](https://domalega.github.io/Prismatic/) with WebGL for your browser and Wallpaper Engine. Twenty of them respond to your mouse. Drag the moon across the sky in [Undertow](https://domalega.github.io/Prismatic/#show/tau/undertow), then click the water to send ripples through its reflection.

[Editor](https://domalega.github.io/Prismatic/#studio) · [Wallpaper Engine ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) · [Offline ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip)

<p align="center">
<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro"><img width="32%" src="Prismatic/assets/presets/ferro.jpg" alt="Ferrofield"></a>
<a href="https://domalega.github.io/Prismatic/#show/tau/undertow"><img width="32%" src="Prismatic/assets/presets/undertow.jpg" alt="Undertow"></a>
<a href="https://domalega.github.io/Prismatic/#show/signal/pole"><img width="32%" src="Prismatic/assets/presets/pole.jpg" alt="Pole Position"></a>
<br>
<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro">Ferrofield</a> · <a href="https://domalega.github.io/Prismatic/#show/tau/undertow">Undertow</a> · <a href="https://domalega.github.io/Prismatic/#show/signal/pole">Pole Position</a>
</p>

## Editor

<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/palette.jpg"><img src="docs/readme/palette.gif" width="49%" alt="Ice, Rose and Sun palettes applied to the same ferrofluid sphere"></picture></a> <a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/orbit.jpg"><img src="docs/readme/orbit.gif" width="49%" alt="Dragging the glass loop in the editor and resetting the view"></picture></a>

Switch palettes in Ferrofield and the highlights on the spikes change color too. In Light Guide, you can turn the glass loop edge-on and save that view as your wallpaper.

<details>
<summary>Edit and save a scene</summary>

Open a preview and click Edit (Изменить). The editor is in Russian.

In Ferrofield, go to Color → Palette (Цвет → Палитра). Try Ice (Лёд), Rose (Роза) and Sun (Солнце), or click a swatch below the palette to change a single color.

In Light Guide, open Scene (Сцена) and drag the loop. Click Rotate (Вращать) to keep it spinning. Double-click the scene or choose Reset view (Исходный ракурс) to return to the original angle.

Choose Export → Download scene · ZIP (Экспорт → Скачать сцену · ZIP). To keep editing later, open the same ZIP through Catalog → Open (Каталог → Открыть).

In the gallery, ← and → switch scenes and H hides the controls. Press and hold in Ferrofield to pull out the spikes, or click in Pole Position to boost.

</details>

<details>
<summary>Build a playlist and draw a cursor path</summary>

Click + on the scenes you like in the [gallery](https://domalega.github.io/Prismatic/#gallery/series), then open My playlist (Моя подборка). Click a scene title to set its palette and speed.

Under Path (Путь), use the built-in path (Авторский путь) or draw your own (Нарисовать путь). Mark the points where you want the scene to respond. In Suspension, each orange marker sends out a ripple as the cursor passes over it.

[![Orange markers along the path in Suspension show when ripples appear](docs/readme/path.jpg)](https://domalega.github.io/Prismatic/#show/series/suspend)

Try a track of your own on the Audio (Звук) tab. The file stays in your browser. In Wallpaper Engine, turn on audio response to use system sound.

Back in the playlist, put the scenes in order and set how long each plays. Click Download playlist (Скачать подборку) to save everything in one ZIP file.

</details>

<details>
<summary>Install in Wallpaper Engine or run offline</summary>

**Wallpaper Engine.** Extract the project folder from the [full collection](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) or your playlist ZIP into `wallpaper_engine/projects/myprojects/`. Open the project in Wallpaper Engine and choose a single scene or turn on automatic scene switching.

**Offline.** Unzip the [offline edition](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip) and open `Prismatic/index.html` in a browser with WebGL support. No server is required. If you cloned the repository, open `index.html` at the repository root.

</details>

[Editor guide (RU)](docs/editor.md) · [Standalone wallpapers (RU)](wallpapers/README.md) · [Gestures and paths (RU)](docs/signal-02.md#управление) · [Troubleshooting (RU)](docs/release-1.0.md) · [Release 1.0.0](https://github.com/Domalega/Prismatic/releases/tag/v1.0.0)
