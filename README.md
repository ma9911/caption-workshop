# Caption Workshop

<img src="./public/src/assets/icon.svg" alt="Caption Workshop icon" width="112">

[English](README.md) · [Russian](README.ru.md) · [Spanish](README.es.md)

![JavaScript ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?logo=javascript&logoColor=black)
![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![Formats SRT / VTT](https://img.shields.io/badge/Formats-SRT%20%2F%20VTT-4472C4)
[![License MIT](https://img.shields.io/badge/License-MIT-22A669)](LICENSE)

Edit SRT and VTT subtitles, adjust timing and export captions.

![Caption Workshop screenshot](docs/images/preview.jpg)

Author: [d9911](https://github.com/d9911).

<details>
<summary>Run</summary>

Windows: `Start.cmd`

macOS / Linux: `sh start.sh`

[Open the app](http://127.0.0.1:8803/), or press `O` in the launcher window to open it in your default browser.

</details>

<details>
<summary>Command line</summary>

Check, convert and shift subtitles without a browser (Node.js 22+, no dependencies):

```sh
node cli.mjs check captions.srt            # lists overlaps, too fast / short / long cues, long lines
node cli.mjs convert captions.srt --to vtt -o captions.vtt
node cli.mjs shift captions.srt -500       # all cues 500 ms earlier; prints to stdout, or use -o
```

`check` options: `--max-cps 20`, `--min-duration 700`, `--max-duration 7000`, `--max-lines 2`, `--max-line-length 42`, `--format text|json`. Exit code: 0 no problems, 1 problems found, 2 error. `convert` and `shift` never overwrite a file unless `--force` is given, and a shift that would create a negative time writes nothing.

</details>

<details>
<summary>Maintenance</summary>

```sh
npm run clean         # list regenerable junk (node_modules, logs, OS files); deletes nothing
npm run clean:apply   # delete it; files tracked by git are never removed
```

Also available as `make clean` and `make clean-apply`. `node scripts/clean.mjs --runtime` additionally treats `runtime/` as junk. Self-contained: no files outside this folder are used.

</details>
