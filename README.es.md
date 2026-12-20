# Caption Workshop

<img src="./public/src/assets/icon.svg" alt="Caption Workshop icon" width="112">

[English](README.md) · [Russian](README.ru.md) · [Spanish](README.es.md)

![JavaScript ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?logo=javascript&logoColor=black)
![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![Formats SRT / VTT](https://img.shields.io/badge/Formats-SRT%20%2F%20VTT-4472C4)
[![License MIT](https://img.shields.io/badge/License-MIT-22A669)](LICENSE)

Edita subtítulos SRT y VTT, ajusta los tiempos y exporta el resultado.

![Captura de Caption Workshop](docs/images/preview.jpg)

Autor: [d9911](https://github.com/d9911).

<details>
<summary>Ejecutar</summary>

Windows: `Start.cmd`

macOS / Linux: `sh start.sh`

[Abrir la aplicación](http://127.0.0.1:8803/) o pulsa `O` en la ventana del lanzador para abrirla en el navegador predeterminado.

</details>

<details>
<summary>Línea de comandos</summary>

Comprueba, convierte y desplaza subtítulos sin navegador (Node.js 22+, sin dependencias):

```sh
node cli.mjs check captions.srt            # solapamientos, entradas demasiado rápidas / cortas / largas, líneas largas
node cli.mjs convert captions.srt --to vtt -o captions.vtt
node cli.mjs shift captions.srt -500       # todo 500 ms antes; salida por stdout, o usa -o
```

Opciones de `check`: `--max-cps 20`, `--min-duration 700`, `--max-duration 7000`, `--max-lines 2`, `--max-line-length 42`, `--format text|json`. Código de salida: 0 sin problemas, 1 con problemas, 2 error. `convert` y `shift` no sobrescriben un archivo sin `--force`, y un desplazamiento que produzca un tiempo negativo no escribe nada.

</details>

<details>
<summary>Mantenimiento</summary>

```sh
npm run clean         # lista lo que se puede borrar (node_modules, logs, archivos del sistema); no borra nada
npm run clean:apply   # lo borra; los archivos rastreados por git nunca se eliminan
```

También: `make clean` y `make clean-apply`. `node scripts/clean.mjs --runtime` trata además `runtime/` como basura. Es autónomo: no usa archivos fuera de esta carpeta.

</details>
