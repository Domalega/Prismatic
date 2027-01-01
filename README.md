<p align="right"><strong>RU</strong> / <a href="README.en.md" title="English">EN</a></p>

<p align="center">
<a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/prismatic.svg">
    <img alt="Prismatic. Открыть «Световод» и провести свет по стеклянной петле" src="docs/readme/prismatic.gif" width="680">
  </picture>
</a>
</p>

В Prismatic 47 живых обоев для браузера и Wallpaper Engine. В 20 сценах можно управлять движением мышью или нарисовать путь, по которому курсор пойдёт сам.

[Галерея](https://domalega.github.io/Prismatic/) · [Редактор](https://domalega.github.io/Prismatic/#studio) · [Wallpaper Engine ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) · [Офлайн-версия ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip)

| [![Шар из магнитной жидкости](Prismatic/assets/presets/ferro.jpg)](https://domalega.github.io/Prismatic/#show/resonance/ferro) | [![Луна над водой](Prismatic/assets/presets/undertow.jpg)](https://domalega.github.io/Prismatic/#show/tau/undertow) | [![Кольца корабля на дороге](Prismatic/assets/presets/pole.jpg)](https://domalega.github.io/Prismatic/#show/signal/pole) |
| --- | --- | --- |
| [Феррополе](https://domalega.github.io/Prismatic/#show/resonance/ferro) | [Обратный прилив](https://domalega.github.io/Prismatic/#show/tau/undertow) | [Поул-позиция](https://domalega.github.io/Prismatic/#show/signal/pole) |
| Удерживайте кнопку мыши, чтобы выросли шипы. | Сдвиньте луну и кликните по воде. | Кликните для форсажа. |

## Редактор

<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/palette.jpg"><img src="docs/readme/palette.gif" width="49%" alt="Палитры «Лёд», «Роза» и «Солнце» на одной модели магнитной жидкости"></picture></a> <a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/orbit.jpg"><img src="docs/readme/orbit.gif" width="49%" alt="Поворот стеклянной петли мышью и возврат к исходному ракурсу в редакторе"></picture></a>

Нажмите на любую анимацию и выберите «Изменить». Попробуйте сменить цвет металла или покрутить стеклянную петлю.

<details>
<summary>Управление, палитра и сохранение сцены</summary>

Потяните объект мышью, чтобы повернуть его. Двойной щелчок вернёт исходный ракурс. В галерее ← и → меняют сцену, H скрывает панели.

В «Феррополе» откройте «Цвет → Палитра». Попробуйте «Лёд», «Розу» и «Солнце» и посмотрите, как меняются блики и световой диск. Чтобы поменять один оттенок, нажмите на образец под палитрой.

В «Световоде» откройте вкладку «Сцена» и поверните петлю ребром. Нажмите «Вращать» для непрерывного движения или «Исходный ракурс», чтобы вернуть прежний вид.

«Экспорт → Скачать сцену · ZIP» сохранит сцену. Позже этот архив можно открыть через «Каталог → Открыть».

</details>

<details>
<summary>Своя подборка, путь курсора и звук</summary>

1. В [интерактивной галерее](https://domalega.github.io/Prismatic/#gallery/series) нажмите + на понравившихся карточках и откройте Моя подборка.
2. Нажмите на название сцены. В настройках выберите палитру и скорость, затем Путь → Авторский путь или Нарисовать путь. На миниатюре отметьте, где должны срабатывать импульсы.
3. Вернитесь в подборку, задайте порядок и время показа. Нажмите Скачать подборку, чтобы получить один ZIP со всеми настройками.

[![Во «Взвеси» оранжевые метки на пути задают моменты появления волн](docs/readme/path.jpg)](https://domalega.github.io/Prismatic/#show/series/suspend)

На вкладке **Звук** можно проверить реакцию на собственный трек. Файл остаётся в браузере. В Wallpaper Engine сцены реагируют на системный звук, если включить эту настройку.

</details>

<details>
<summary>Установка в Wallpaper Engine и запуск без интернета</summary>

**Wallpaper Engine.** Распакуйте папку из [готовой коллекции](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) или своей подборки в `wallpaper_engine/projects/myprojects/`. Откройте проект в Wallpaper Engine и выберите одну сцену или автосмену.

**Без интернета.** Распакуйте [офлайн-версию](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip) и откройте `Prismatic/index.html` в браузере с WebGL. Сервер не нужен. При запуске из клонированного репозитория откройте корневой `index.html`.

</details>

[Руководство по редактору](docs/editor.md) · [Отдельные обои](wallpapers/README.md) · [Жесты и пути](docs/signal-02.md#управление) · [Решение проблем](docs/release-1.0.md) · [Релиз 1.0.0](https://github.com/Domalega/Prismatic/releases/tag/v1.0.0)
