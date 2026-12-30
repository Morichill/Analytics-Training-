# Сборка Analytics Studio

Python 3.12, Git, curl и Node.js 22 или новее. Выполняйте команды в корне клона. Для первоначальной загрузки ресурсов нужен интернет.

~~~sh
python -m pip install requests
python tools/fetch.py
node test.cjs
python tools/build.py
~~~

Проверка данных по закреплённому списку выполняется при сборке. Команда python tools/build.py win32-x64 собирает один вариант. Остальные имена целей — win32-arm64, linux-x64, linux-arm64. Готовые файлы и SHA256SUMS.txt появятся в dist. Среда [Electron 45.8.2](https://github.com/electron/electron/releases/tag/v45.8.2) кэшируется в .cache. Перед распаковкой проверяется SHA-256. В Linux нужен графический сеанс с поддержкой пользовательских пространств имён и библиотеками Chromium.

Снимки интерфейса создаёт node tools/screens.cjs --instruments при наличии Playwright и Edge. Для проверки распакованной сборки передайте путь к её исполняемому файлу в node tools/smoke.cjs. Этот тест открывает восемь окон и проверяет выдачу двух примеров поиска. Он не проходит все шаги каждого эксперимента.

## Офлайн-пересчёт из командной строки

Распакуйте сборку и выполните команду в каталоге Analytics Studio.

```powershell
.\analytics-replay.cmd "sample.asproj" --method camera --method xrd --output "report.json"
```

```sh
./analytics-replay sample.asproj --method camera --method xrd --output report.json
```

Команда пересчитывает все 19 типов карточек проекта. Без `--method` она обрабатывает весь архив. Повторите `--method` для выбора нескольких типов. Список ключей показывает `--help`. Без `--output` JSON выводится в stdout. Указанный файл должен быть новым.

Отчёт версии 1 содержит идентификатор проекта, параметры и контрольные суммы входов, сверку с сохранёнными результатами, столбцы и пересчитанные строки. В карточке `ion` поле `computed.map` содержит полную карту энергия–угол в `rbs-f64le`, закодированную в Base64. Первые два 32-битных целых без знака задают число каналов энергии и число углов. Далее идут значения энергий, затем по строке на угол с его значением и отсчётами. Все числа после заголовка имеют формат Float64 в порядке little-endian.

Код выхода **0** означает совпадение, **1** — расхождение или невозможность пересчитать одну из карточек, **2** — ошибку архива, параметров команды или записи отчёта. Карточка без параметров получает статус `legacy`; остальные карточки пересчитываются. Команда из готовой сборки работает без открытия окна и использует свой Electron. При запуске из исходников через `node project-cli.cjs` укажите путь к собранному приложению в переменной `STUDIO_ELECTRON`, чтобы использовать все расчёты.

[Контроль колец TEM и карты RBS](../docs/acceptance/0.71.1/rings-rbs.asproj) включает автоматическую и ручную подгонки одного изображения и карту из 625 энергетических каналов на пяти углах. Он используется для проверки CLI на Linux без графической сессии.

[Контрольный проект](../docs/acceptance/0.70.0/reference-project.asproj) объединяет три отдельных примера. CLI воспроизводит **375,23 мм** по 28 парам натролита и распознаёт анатаз и рутил на оцифрованном профиле P25 с 10 наблюдаемыми пиками. Для учебного расчёта RBS GaN/Si при 1,5 МэВ край Ga находится на 1191,34 кэВ. Расхождение с сохранённым выходом модели составляет до 7,11 × 10⁻¹⁵. [Исходные данные натролита](../docs/xrd-tem-natrolite.md) · [Источник профиля P25](../docs/tiox-xrd.md)

### Пакетный пересчёт проектов

Передайте несколько архивов с флагом **--batch** и укажите новый каталог отчётов. Один запуск последовательно обрабатывает список в порядке аргументов. При необходимости добавьте общий фильтр **--method**.

```powershell
.\analytics-replay.cmd --batch "образец A.asproj" "образец B.asproj" --output-dir "отчёты"
```

```sh
./analytics-replay --batch sample-a.asproj sample-b.asproj --output-dir reports --method rings --method ion
```

Файлы **project-001.json**, **project-002.json** и последующие соответствуют позициям архивов в очереди. Для пересчитанного архива сохраняется обычный отчёт, для повреждённого или недоступного архива — диагностический JSON. Существующий каталог отчётов сохраняется при повторном запуске.

После обработки списка команда записывает **summary.json** и выводит его содержимое в stdout. В сводке есть имя входного файла, идентификатор проекта для расчётных отчётов, ссылка на отчёт внутри каталога и статус каждого элемента. **match** означает совпадение, **needs_review** — расхождение или неполный пересчёт, **error** — ошибку архива или запуска. Ошибка одного проекта сохраняется как отдельный отчёт, после чего команда продолжает очередь. Итоговый код равен **2** при любой ошибке, **1** при наличии статуса **needs_review** без ошибок архива и **0** при полном совпадении. Отсутствие сводки означает, что очередь прервалась до завершения.

### Проверка пакетного пересчёта v0.72.1

В контрольной очереди первый архив пересчитался с совпадением, второй отклонён из-за контрольной суммы, а третий пересчитался с известными расхождениями. После переноса тех же архивов с Windows x64 на Linux ARM64 побайтно совпали **summary.json** и все три отчёта, включая диагностику повреждённого файла. [Журнал переноса](https://github.com/Morichill/Analytics-Training-/actions/runs/52737414901/job/163225518490) · [Сводка и отчёты](https://github.com/Morichill/Analytics-Training-/actions/runs/52737414901/artifacts/18233844897)

На Windows и Linux x64 и ARM64 дополнительно проверены общий фильтр, архивы с одинаковыми именами, сохранность готового каталога при повторном запуске и итоговые коды 0, 1 и 2. [Матрица тестов](https://github.com/Morichill/Analytics-Training-/actions/runs/52737414901)

### Проверка v0.71.1

В нативных пакетах совпали вычисленные значения для 19 типов карточек, 7 680 строк и 625 отсчётов карты RBS. На Linux x64 и ARM64 CLI также запущен без графической сессии. Отдельный проект подтвердил автоматическую и ручную подгонки колец и все 3 125 значений карты по пяти углам. [Сборка и тесты](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869)

Linux ARM64 повторил пересчёт архивов с Windows x64. Полные JSON совпали побайтно как для проекта со всеми совпадениями, так и для проекта с известными расхождениями. Во втором отчёте сохранились три численных расхождения, одно структурное, одна ошибка источника и одна карточка без параметров. [Журнал переноса](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/job/163202965066) · [Оба отчёта после переноса](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/artifacts/18232958207)

| Платформа | Журнал прогона | Исходники и отчёты |
| --- | --- | --- |
| Windows x64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/job/163200203197) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/artifacts/18232547396) |
| Windows ARM64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/job/163200203145) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/artifacts/18231104823) |
| Linux x64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/job/163200203105) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/artifacts/18232802092) |
| Linux ARM64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/job/163200203139) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52730643869/artifacts/18232881337) |

### Проверка v0.70.0

Автономные нативные тесты дали одинаковые численные результаты на четырёх платформах. Сопоставлены 12 строк калибровки XRD–TEM, 6 строк TiOₓ и 1 204 строки двухслойного RBS. Максимальная абсолютная разность составила 0. Прогоны также проверили коды выхода 0, 1 и 2 и сохранность уже существующего файла отчёта. [Сборка и тесты](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441)

| Платформа | Журнал прогона | JSON и исходный архив |
| --- | --- | --- |
| Windows x64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495181) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18185215757) |
| Windows ARM64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495094) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18185075254) |
| Linux x64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495189) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18185030322) |
| Linux ARM64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495177) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18184706949) |

Скачанные архивы v0.70.0 на всех четырёх платформах совпали с опубликованными SHA‑256. Из скачанной сборки Windows x64 контрольный проект пересчитан в GUI и CLI на Windows 11 Pro. В обоих случаях совпали все 1 243 строки. [Контрольные суммы](https://github.com/Morichill/Analytics-Training-/releases/download/v0.70.0/SHA256SUMS.txt)

В поставку включены готовые словари. Для их пересборки используйте ctranslate2, sentencepiece и локальные модели [Argos Translate](https://github.com/argosopentech/argospm-index) en_ru и en_zh 1.9. Сохраните архивы как .cache/ru.model и .cache/zh.model и выполните python tools/translate.py. Ручные поправки находятся в scope/localize.js и scope/steps-local.js. В приложение не встроены сетевые сервисы перевода.
