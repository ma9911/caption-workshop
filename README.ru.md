# Caption Workshop

<img src="./public/src/assets/icon.svg" alt="Caption Workshop icon" width="112">

[English](README.md) · [Russian](README.ru.md) · [Spanish](README.es.md)

![JavaScript ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?logo=javascript&logoColor=black)
![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![Formats SRT / VTT](https://img.shields.io/badge/Formats-SRT%20%2F%20VTT-4472C4)
[![License MIT](https://img.shields.io/badge/License-MIT-22A669)](LICENSE)

Редактирование субтитров SRT и VTT, настройка тайминга и экспорт.

![Скриншот Caption Workshop](docs/images/preview.jpg)

Автор: [d9911](https://github.com/d9911).

<details>
<summary>Запуск</summary>

Windows: `Start.cmd`

macOS / Linux: `sh start.sh`

[Открыть приложение](http://127.0.0.1:8803/) или нажмите `O` в окне запуска, чтобы открыть его в браузере по умолчанию.

</details>

<details>
<summary>Командная строка</summary>

Проверка, конвертация и сдвиг субтитров без браузера (Node.js 22+, без зависимостей):

```sh
node cli.mjs check captions.srt            # пересечения, слишком быстрые / короткие / долгие реплики, длинные строки
node cli.mjs convert captions.srt --to vtt -o captions.vtt
node cli.mjs shift captions.srt -500       # все реплики на 500 мс раньше; вывод в stdout или -o
```

Параметры `check`: `--max-cps 20`, `--min-duration 700`, `--max-duration 7000`, `--max-lines 2`, `--max-line-length 42`, `--format text|json`. Код выхода: 0 — замечаний нет, 1 — найдены замечания, 2 — ошибка. `convert` и `shift` не перезаписывают файл без `--force`, а сдвиг, дающий отрицательное время, ничего не записывает.

</details>

<details>
<summary>Обслуживание</summary>

```sh
npm run clean         # показать то, что можно удалить (node_modules, логи, служебные файлы ОС); ничего не удаляет
npm run clean:apply   # удалить; файлы под контролем git не затрагиваются
```

Те же команды: `make clean` и `make clean-apply`. `node scripts/clean.mjs --runtime` дополнительно считает мусором `runtime/`. Работает автономно, файлы вне этой папки не используются.

</details>
