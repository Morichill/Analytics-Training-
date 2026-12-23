// Run from the repository root. Preserve the course order from the bundled site map.
const fs=require('node:fs'),assert=require('node:assert')
const html=fs.readFileSync('scope/SEM_simulator.html','utf8')
const topics=new Map()
for(const [,slug,title] of html.matchAll(/myscope\.training\/([^'"]+)['"]>([^<]+)/g)){
 const group=slug.split('_')[0]
 topics.set(slug,[group,title.replaceAll('&amp;','&').trim(),'https://myscope.training/'+slug])
}
assert.equal(topics.size,574)
const extra={
 VM:['Связать поворот шлифа и углы поляризаторов','Синхронизировать поля PPL и XPL','Измерять длину по масштабной линейке','Сохранять точки XY на шлифе','Сопоставить макрообразец и шлиф','Переключать масштабы без потери центра'],
 ImageJ:['Калибровать пиксель по отрезку','Строить профиль интенсивности вдоль линии','Выделять частицы по порогу','Сохранять набор областей ROI','Просматривать срезы стека по Z','Экспортировать измерения CSV'],
 Studio:['Сверять длину камеры по паре XRD и TEM','Оценить неопределённость масштаба SAED','Сравнить политипы SiC','Распознать наложенные зоны двух зёрен','Отделить динамические отражения Si','Сопоставить EDS и XRD для TiNₓ','Различить фазы TiOₓ по набору пиков','Сравнить оси зоны GaN в трёх и четырёх индексах','Оценить эллиптическое искажение колец','Проверить индексирование без подсказки состава','Сформировать отчёт с исходными измерениями','Проверить лицензии набора снимков','Проверить локализацию титров по кадрам','Обновить автономный пакет без потери прогресса']
}
for(const [group,list] of Object.entries(extra))list.forEach((name,i)=>topics.set(group+'-'+(i+1),[group,name,group==='VM'?'https://www.virtualmicroscope.org/about/background':group==='ImageJ'?'https://imagej.net/ij/docs/menus/analyze.html':'GUIDE.md']))
const tasks=[
 ['Аудит','Сверить содержание с источником','Перечислены экраны, действия и пробелы'],
 ['Аудит','Зафиксировать права на текст и иллюстрации','Есть источник и лицензия или план авторской замены'],
 ['Проектирование','Определить цель занятия','Записано проверяемое действие учащегося'],
 ['Проектирование','Указать предварительные знания','Определены входные условия и переходы'],
 ['Содержание','Составить научную справку','У терминов и чисел есть проверяемые ссылки'],
 ['Содержание','Подготовить контрольный пример','Указаны входные данные и ожидаемый вывод'],
 ['Содержание','Проверить типичную ошибку','Есть неверный ответ и объяснение'],
 ['Данные','Подготовить автономные ресурсы','Ресурсы открываются без сети'],
 ['Данные','Добавить происхождение материалов','Манифест содержит автора и SHA-256'],
 ['Интерфейс','Добавить переход из каталога','Раздел открывается по стабильному идентификатору'],
 ['Интерфейс','Реализовать учебный сценарий','Воспроизводится путь от входа до результата'],
 ['Интерфейс','Добавить контекстные подсказки','Подсказка описывает следующее действие'],
 ['Интерфейс','Обработать возврат и сброс','Повторный вход даёт исходное состояние'],
 ['Локализация','Вычитать английский оригинал','EN сверена с профильной терминологией'],
 ['Локализация','Вычитать русский текст','RU проверена редактором на экране'],
 ['Локализация','Вычитать китайский текст','简体中文 проверен редактором на экране'],
 ['Локализация','Проверить встроенные подписи','Снимки и видео просмотрены на трёх языках или отмечено отсутствие медиа'],
 ['Доступность','Проверить навигацию с клавиатуры','Все действия доступны без мыши'],
 ['Доступность','Проверить масштабирование 150 %','Подписи и кнопки не обрезаны'],
 ['Контроль','Проверить ответ и объяснение','Контрольный и ошибочный примеры различаются'],
 ['Контроль','Проверить поиск по синонимам','Запросы на трёх языках ведут к разделу'],
 ...['Windows x64','Windows ARM64','Linux x64','Linux ARM64'].map(os=>['Приёмка','Пройти сценарий на '+os,'Сохранены версия ОС, снимок результата и журнал автономного запуска'])
]
assert.equal(topics.size,600);assert.equal(tasks.length,25)
const rows=[['ID','Модуль','Тема','Этап','Действие','Критерий готовности','Источник','Статус']]
// Topic starts are stable because the original course ordering is pinned above.
const evidence=new Map()
function track(start,offsets,proof){
 for(const offset of offsets)evidence.set(start+offset-1,proof)
}
for(let i=0;i<extra.VM.length;i++){
 const start=(574+i)*25+1
 track(start,[2,3,4,5,6,8,9,10,11,12,13,14,15,16],'docs/petrography.md · petro-data/manifest.json · tools/petro-smoke.cjs')
 track(start,[18,19],'tools/petro-access.cjs')
 track(start,[22,23,24,25],'docs/petrography.md · GitHub Actions 51270823691')
}
for(let i=0;i<extra.ImageJ.length;i++){
 const start=(574+extra.VM.length+i)*25+1
 track(start,[3,4,6,8,11,12,13,14,15,16],'docs/measurements.md · tools/measurement-smoke.cjs')
 track(start,[18,19],'tools/measurement-access.cjs')
}
track(14651,[3,6,8,11,12,20],'app.js · GUIDE.md')
track(14676,[3,6,8,11,12],'Crystal.bounds · test.cjs · GUIDE.md')
track(14701,[3,4,5,6,7,8,10,11,12,13,14,15,16,20],'docs/sic-polytypes.md · sic.js · tools/sic-smoke.cjs')
track(14701,[18,19],'tools/sic-access.cjs')
track(14701,[22,23,24,25],'docs/sic-polytypes.md · GitHub Actions 51273311280')
track(14826,[3,6,8,11,12],'Crystal.millerBravais · test.cjs · GUIDE.md')
track(14901,[3,8,11],'spots.js · SAED.csv')
track(14951,[1,3,4,6,7,8,9,10,11,12,13,20],'docs/video-review.csv · scope/video.js · tools/video.cjs · GUIDE.md')
track(14951,[18,19],'tools/video-keyboard.cjs')
for(const start of [14651,14676,14826,14951])track(start,[22],'docs/acceptance/0.7.2 · tools/acceptance.cjs')
for(const [slug,[group,title,url]] of topics)for(const [phase,action,accept] of tasks){
 rows.push([String(rows.length).padStart(5,'0'),group,title,phase,action+' — '+title,accept,url,evidence.has(rows.length)?'Реализовано · '+evidence.get(rows.length):'К проверке'])
}
assert.equal(rows.length,15001)
const quote=x=>'"'+x.replace(/[\r\n]+/g,' ').replaceAll('"','""')+'"'
fs.writeFileSync('docs/roadmap.csv','\ufeff'+rows.map(row=>row.map(quote).join(';')).join('\r\n')+'\r\n')
console.log(rows.length-1,'steps')
