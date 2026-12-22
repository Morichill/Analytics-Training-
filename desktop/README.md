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

В поставку включены готовые словари. Для их пересборки используйте ctranslate2, sentencepiece и локальные модели [Argos Translate](https://github.com/argosopentech/argospm-index) en_ru и en_zh 1.9. Сохраните архивы как .cache/ru.model и .cache/zh.model и выполните python tools/translate.py. Ручные поправки находятся в scope/localize.js и scope/steps-local.js. В приложение не встроены сетевые сервисы перевода.
