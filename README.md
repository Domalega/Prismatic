<p align="right"><strong>RU</strong> / <a href="README.en.md" title="English">EN</a></p>

<a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/prismatic.svg">
    <img alt="Prismatic — интерактивные обои. Открыть «Световод» и провести свет по стеклянной петле" src="docs/readme/prismatic.gif" width="100%">
  </picture>
</a>

<div align="center">

**[Галерея](https://domalega.github.io/Prismatic/)** · **[Редактор](https://domalega.github.io/Prismatic/#studio)** · **[Wallpaper Engine ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip)** · [Офлайн-версия ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip)

</div>

**Prismatic** — коллекция из **47 живых обоев** и редактор в браузере. В **20 интерактивных сценах** можно управлять светом, водой и движением объектов. Нарисуйте путь для курсора, и сцена продолжит двигаться сама, когда вы отпустите мышь.

## Попробуйте в браузере

| [![Шар из магнитной жидкости](Prismatic/assets/presets/ferro.jpg)](https://domalega.github.io/Prismatic/#show/resonance/ferro) | [![Луна над водой](Prismatic/assets/presets/undertow.jpg)](https://domalega.github.io/Prismatic/#show/tau/undertow) | [![Кольца корабля на дороге](Prismatic/assets/presets/pole.jpg)](https://domalega.github.io/Prismatic/#show/signal/pole) |
| --- | --- | --- |
| **[Феррополе](https://domalega.github.io/Prismatic/#show/resonance/ferro)** | **[Обратный прилив](https://domalega.github.io/Prismatic/#show/tau/undertow)** | **[Поул-позиция](https://domalega.github.io/Prismatic/#show/signal/pole)** |
| Соберите шипы долгим нажатием. | Сдвиньте луну и щёлкните по воде. | Щёлкните, чтобы включить форсаж. |

Потяните мышью, чтобы повернуть объект. Двойной щелчок вернёт исходный ракурс. Клавиши **←** и **→** переключают сцены, **H** скрывает панели.

## Редактор в действии

Нажмите на любую демонстрацию, затем **Изменить**. Откроется та же сцена в редакторе.

### Цвет · Феррополе

Откройте **Цвет → Палитра** и попробуйте «Лёд», «Розу» и «Солнце». Вместе с фоном меняются блики на металле и цвет светового диска. Чтобы изменить один оттенок, нажмите на его образец под палитрой.

<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/palette.jpg">
    <img src="docs/readme/palette.gif" width="100%" alt="Палитры «Лёд», «Роза» и «Солнце» на одной модели магнитной жидкости">
  </picture>
</a>

### Ракурс · Световод

На вкладке **Сцена** потяните стеклянную петлю в сторону, чтобы увидеть её в профиль. Для сброса нажмите **Исходный ракурс**. Для непрерывного движения нажмите **Вращать**.

<a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/orbit.jpg">
    <img src="docs/readme/orbit.gif" width="100%" alt="Поворот стеклянной петли мышью и возврат к исходному ракурсу в редакторе">
  </picture>
</a>

Готовый вариант сохраните через **Экспорт → Скачать сцену · ZIP**. Чтобы продолжить работу позже, откройте этот ZIP через **Каталог → Открыть**.

## Соберите подборку для рабочего стола

1. В [интерактивной галерее](https://domalega.github.io/Prismatic/#gallery/series) нажмите **+** на понравившихся карточках и откройте **Моя подборка**.
2. Нажмите на название сцены. В настройках выберите палитру и скорость, затем **Путь → Авторский путь** или **Нарисовать путь**. На миниатюре отметьте, где должны срабатывать импульсы.
3. Вернитесь в подборку, задайте порядок и время показа. Нажмите **Скачать подборку**, чтобы получить один ZIP со всеми настройками.

[![Во «Взвеси» оранжевые метки на пути задают моменты появления волн](docs/readme/path.jpg)](https://domalega.github.io/Prismatic/#show/series/suspend)

На вкладке **Звук** можно проверить реакцию на собственный трек. Файл остаётся в браузере. В Wallpaper Engine сцены реагируют на системный звук, если включить эту настройку.

## Установка

**Wallpaper Engine.** Распакуйте папку из [готовой коллекции](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) или своей подборки в `wallpaper_engine/projects/myprojects/`. Откройте проект в Wallpaper Engine и выберите одну сцену или автосмену.

**Без интернета.** Распакуйте [офлайн-версию](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip) и откройте `Prismatic/index.html` в браузере с WebGL. Сервер не нужен. При запуске из клонированного репозитория откройте корневой `index.html`.

[Руководство по редактору](docs/editor.md) · [Отдельные обои](wallpapers/README.md) · [Жесты и пути](docs/signal-02.md#управление) · [Решение проблем](docs/release-1.0.md) · [Релиз 1.0.0](https://github.com/Domalega/Prismatic/releases/tag/v1.0.0)
