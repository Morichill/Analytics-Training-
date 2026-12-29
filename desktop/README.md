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

В поставку включены готовые словари. Для их пересборки используйте ctranslate2, sentencepiece и локальные модели [Argos Translate](https://github.com/argosopentech/argospm-index) en_ru и en_zh 1.9. Сохраните архивы как .cache/ru.model и .cache/zh.model и выполните python tools/translate.py. Ручные поправки находятся в scope/localize.js и scope/steps-local.js. В приложение не встроены сетевые сервисы перевода.
