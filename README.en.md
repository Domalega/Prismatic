<p align="right"><a href="README.md" title="Русский">RU</a> / <strong>EN</strong></p>

<a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/prismatic-en.svg">
    <img alt="Prismatic interactive wallpapers. Open Light Guide to steer light around a glass loop." src="docs/readme/prismatic-en.gif" width="100%">
  </picture>
</a>

<div align="center">

**[Gallery](https://domalega.github.io/Prismatic/)** · **[Editor](https://domalega.github.io/Prismatic/#studio)** · **[Wallpaper Engine ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip)** · [Offline edition ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip)

</div>

**Prismatic** brings **47 live wallpapers** and a scene editor to your browser. In **20 interactive scenes**, you can steer light, disturb water or spin objects. Draw a path for the cursor and the scene will follow it after you let go.

## Try a scene

| [![A sphere of ferrofluid](Prismatic/assets/presets/ferro.jpg)](https://domalega.github.io/Prismatic/#show/resonance/ferro) | [![Moon over water](Prismatic/assets/presets/undertow.jpg)](https://domalega.github.io/Prismatic/#show/tau/undertow) | [![A ring-shaped craft on the road](Prismatic/assets/presets/pole.jpg)](https://domalega.github.io/Prismatic/#show/signal/pole) |
| --- | --- | --- |
| **[Ferrofield](https://domalega.github.io/Prismatic/#show/resonance/ferro)** | **[Undertow](https://domalega.github.io/Prismatic/#show/tau/undertow)** | **[Pole Position](https://domalega.github.io/Prismatic/#show/signal/pole)** |
| Press and hold to draw out spikes. | Drag the moon, then click the water. | Click to engage the boost. |

Drag to rotate an object. Double-click to reset the view. Press **←** or **→** to switch scenes and **H** to hide the controls.

## See the editor in action

Click either demo, then choose **Edit** (Изменить) to open that scene in the editor. The interface is in Russian, so the steps below include the labels you’ll see on screen.

### Change the palette in Ferrofield

Open **Color → Palette** (Цвет → Палитра). Try Ice (Лёд), Rose (Роза) and Sun (Солнце). Watch how the reflections on the metal and the glowing disc change with the background. Click a swatch below the palette to fine-tune a single color.

<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/palette.jpg">
    <img src="docs/readme/palette.gif" width="100%" alt="Ice, Rose and Sun palettes applied to the same ferrofluid sphere">
  </picture>
</a>

### Rotate the glass loop in Light Guide

On the **Scene** (Сцена) tab, drag the loop sideways to see it edge-on. Choose **Reset view** (Исходный ракурс) to return to the starting angle or **Rotate** (Вращать) to keep it spinning.

<a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/orbit.jpg">
    <img src="docs/readme/orbit.gif" width="100%" alt="Dragging the glass loop in the editor and resetting the view">
  </picture>
</a>

Save your work with **Export → Download scene · ZIP** (Экспорт → Скачать сцену · ZIP). To pick up where you left off, load the ZIP through **Catalog → Open** (Каталог → Открыть).

## Build a desktop playlist

1. In the [interactive gallery](https://domalega.github.io/Prismatic/#gallery/series), click **+** on the scenes you like, then open **My playlist** (Моя подборка).
2. Click a scene title and set the palette and speed. Under **Path** (Путь), choose the built-in path (Авторский путь) or draw your own (Нарисовать путь). Mark points on the preview to trigger pulses along the path.
3. Return to the playlist, arrange the scenes and set how long each plays. Choose **Download playlist** (Скачать подборку) to save the scenes and settings in one ZIP file.

[![Orange markers along the path in Suspension show when ripples appear](docs/readme/path.jpg)](https://domalega.github.io/Prismatic/#show/series/suspend)

Use the **Audio** (Звук) tab to test how a scene responds to your own music. The file stays in your browser. In Wallpaper Engine, enable audio response to make scenes react to system sound.

## Installation

**Wallpaper Engine.** Extract the project folder from the [full collection](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) or your playlist ZIP into `wallpaper_engine/projects/myprojects/`. Open the project in Wallpaper Engine and choose a single scene or turn on automatic rotation.

**Offline.** Unzip the [offline edition](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip) and open `Prismatic/index.html` in a browser with WebGL support. No server is required. If you cloned the repository, open `index.html` at the repository root.

[Editor guide (RU)](docs/editor.md) · [Standalone wallpapers (RU)](wallpapers/README.md) · [Gestures and paths (RU)](docs/signal-02.md#управление) · [Troubleshooting (RU)](docs/release-1.0.md) · [Release 1.0.0](https://github.com/Domalega/Prismatic/releases/tag/v1.0.0)
