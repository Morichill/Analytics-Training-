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

Поддерживаются `camera` (калибровка XRD–TEM), `xrd` (TiOₓ) и `rbs` (двухслойная модель). Без `--method` команда пересчитывает все сохранённые карточки поддерживаемых методов. Без `--output` JSON выводится в stdout. Указанный файл должен быть новым.

Отчёт версии 1 содержит идентификатор проекта, параметры и контрольные суммы входов, сверку с сохранёнными результатами, столбцы и пересчитанные строки. Код выхода **0** означает совпадение, **1** — расхождение или невозможность пересчитать одну из карточек, **2** — ошибку архива, параметров команды или записи отчёта. Из исходного кода ту же операцию выполняет `node project-cli.cjs`.

[Контрольный проект](../docs/acceptance/0.70.0/reference-project.asproj) объединяет три отдельных примера. CLI воспроизводит **375,23 мм** по 28 парам натролита и распознаёт анатаз и рутил на оцифрованном профиле P25 с 10 наблюдаемыми пиками. Для учебного расчёта RBS GaN/Si при 1,5 МэВ край Ga находится на 1191,34 кэВ. Расхождение с сохранённым выходом модели составляет до 7,11 × 10⁻¹⁵. [Исходные данные натролита](../docs/xrd-tem-natrolite.md) · [Источник профиля P25](../docs/tiox-xrd.md)

Автономные нативные тесты дали одинаковые численные результаты на четырёх платформах. Сопоставлены 12 строк калибровки XRD–TEM, 6 строк TiOₓ и 1 204 строки двухслойного RBS. Максимальная абсолютная разность составила 0. Прогоны также проверили коды выхода 0, 1 и 2 и сохранность уже существующего файла отчёта. [Сборка и тесты](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441)

| Платформа | Журнал прогона | JSON и исходный архив |
| --- | --- | --- |
| Windows x64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495181) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18185215757) |
| Windows ARM64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495094) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18185075254) |
| Linux x64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495189) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18185030322) |
| Linux ARM64 | [Журнал](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/job/162811495177) | [Артефакт](https://github.com/Morichill/Analytics-Training-/actions/runs/52613696441/artifacts/18184706949) |

Скачанные архивы v0.70.0 на всех четырёх платформах совпали с опубликованными SHA‑256. Из скачанной сборки Windows x64 контрольный проект пересчитан в GUI и CLI на Windows 11 Pro. В обоих случаях совпали все 1 243 строки. [Контрольные суммы](https://github.com/Morichill/Analytics-Training-/releases/download/v0.70.0/SHA256SUMS.txt)

В поставку включены готовые словари. Для их пересборки используйте ctranslate2, sentencepiece и локальные модели [Argos Translate](https://github.com/argosopentech/argospm-index) en_ru и en_zh 1.9. Сохраните архивы как .cache/ru.model и .cache/zh.model и выполните python tools/translate.py. Ручные поправки находятся в scope/localize.js и scope/steps-local.js. В приложение не встроены сетевые сервисы перевода.
