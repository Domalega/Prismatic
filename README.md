<p align="right"><strong>RU</strong> / <a href="README.en.md" title="English">EN</a></p>

<p align="center">
<a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/prismatic.svg">
    <img alt="Prismatic. Открыть «Световод» и провести свет по стеклянной петле" src="docs/readme/prismatic.gif" width="680">
  </picture>
</a>
</p>

В Prismatic я собрал [47 живых обоев](https://domalega.github.io/Prismatic/) для браузера и Wallpaper Engine. Из них 20 реагируют на мышь. Сдвиньте луну в [«Обратном приливе»](https://domalega.github.io/Prismatic/#show/tau/undertow) и щёлкните по воде, чтобы по отражению пошла рябь.

[Редактор](https://domalega.github.io/Prismatic/#studio) · [Wallpaper Engine ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) · [Офлайн ↓](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip)

<p align="center">
<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro"><img width="32%" src="Prismatic/assets/presets/ferro.jpg" alt="Феррополе"></a>
<a href="https://domalega.github.io/Prismatic/#show/tau/undertow"><img width="32%" src="Prismatic/assets/presets/undertow.jpg" alt="Обратный прилив"></a>
<a href="https://domalega.github.io/Prismatic/#show/signal/pole"><img width="32%" src="Prismatic/assets/presets/pole.jpg" alt="Поул-позиция"></a>
<br>
<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro">Феррополе</a> · <a href="https://domalega.github.io/Prismatic/#show/tau/undertow">Обратный прилив</a> · <a href="https://domalega.github.io/Prismatic/#show/signal/pole">Поул-позиция</a>
</p>

## Редактор

<a href="https://domalega.github.io/Prismatic/#show/resonance/ferro"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/palette.jpg"><img src="docs/readme/palette.gif" width="49%" alt="Палитры «Лёд», «Роза» и «Солнце» на одной модели магнитной жидкости"></picture></a> <a href="https://domalega.github.io/Prismatic/#show/resonance/lightguide"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/orbit.jpg"><img src="docs/readme/orbit.gif" width="49%" alt="Поворот стеклянной петли мышью и возврат к исходному ракурсу в редакторе"></picture></a>

В «Феррополе» палитра меняет даже блики на кончиках шипов. В «Световоде» можно повернуть стеклянную петлю ребром и сохранить этот ракурс для рабочего стола.

<details>
<summary>Как изменить сцену и сохранить её</summary>

Откройте сцену по картинке и нажмите «Изменить».

В «Феррополе» выберите «Цвет → Палитра». Сравните «Лёд», «Розу» и «Солнце». Если хотите поменять только один цвет, нажмите на его образец под палитрой.

В «Световоде» откройте «Сцена» и потяните петлю мышью. Чтобы петля крутилась сама, нажмите «Вращать». Вернуться к исходному ракурсу можно двойным щелчком или кнопкой «Исходный ракурс».

Чтобы сохранить работу, выберите «Экспорт → Скачать сцену · ZIP». Этот же архив можно снова открыть через «Каталог → Открыть».

В галерее клавиши ← и → переключают сцены, H скрывает панели. В «Феррополе» зажмите кнопку мыши, чтобы вытянуть шипы. В «Поул-позиции» щелчок включает форсаж.

</details>

<details>
<summary>Как собрать подборку и задать путь курсора</summary>

В [галерее](https://domalega.github.io/Prismatic/#gallery/series) отметьте сцены кнопкой «+» и выберите «Моя подборка». Нажмите на название сцены, чтобы выбрать палитру и скорость.

В разделе «Путь» выберите «Авторский путь» или «Нарисовать путь». Отметьте на линии точки, где сцена должна реагировать на курсор. Например, во «Взвеси» при каждом проходе через оранжевую метку по воде расходятся волны.

[![Во «Взвеси» оранжевые метки на пути задают моменты появления волн](docs/readme/path.jpg)](https://domalega.github.io/Prismatic/#show/series/suspend)

На вкладке «Звук» можно включить свой трек и посмотреть, как сцена реагирует на музыку. Файл остаётся в браузере. В Wallpaper Engine для этого включите реакцию на системный звук.

Вернитесь в подборку, расставьте сцены по порядку и задайте время показа. Кнопка «Скачать подборку» сохранит все сцены и настройки в одном ZIP-архиве.

</details>

<details>
<summary>Установка в Wallpaper Engine и запуск без интернета</summary>

**Wallpaper Engine.** Извлеките папку проекта из [готовой коллекции](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-Wallpaper-Engine.zip) или своей подборки в `wallpaper_engine/projects/myprojects/`. Откройте проект в Wallpaper Engine и выберите одну сцену или автосмену.

**Без интернета.** Распакуйте [офлайн-версию](https://github.com/Domalega/Prismatic/releases/download/v1.0.0/Prismatic-1.0.0-offline.zip) и откройте `Prismatic/index.html` в браузере с WebGL. Сервер не нужен. При запуске из клонированного репозитория откройте корневой `index.html`.

</details>

[Руководство](docs/editor.md) · [Отдельные обои](wallpapers/README.md) · [Жесты и пути](docs/signal-02.md#управление) · [Помощь](docs/release-1.0.md) · [Релиз 1.0.0](https://github.com/Domalega/Prismatic/releases/tag/v1.0.0)
