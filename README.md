# hyakunin-isshu

百人一首クイズ。上の句を表示して下の句（または作者）を 4 択で当てる Web アプリ。Web Speech API で読み上げ対応。

[Live demo](https://sen.ltd/portfolio/hyakunin-isshu/)

## What it does

- Displays the kami (上の句) of a waka poem. You pick the shimo (下の句) from four choices — or switch to "author" mode and pick the poet.
- Optional read-aloud of the kami via the browser's Web Speech API (`ja-JP` voice). Feature-detects gracefully — the button is disabled if the browser has no voice.
- Walks through the whole deck without repeats within a session.
- Tracks correct / answered per session.
- Curated subset of the 100 poems (30 of the most commonly taught) — easy to extend by adding rows to `src/data/poems.ts`.

## Stack

- Vue 3 + Vite + TypeScript (`<script setup>` SFCs)
- Zero runtime dependencies beyond Vue.
- Vitest for quiz-logic tests.

## Getting started

```sh
npm install
npm run dev          # localhost:5173
npm run build        # → dist/
npm test             # 9 tests covering the quiz picker + dataset invariants
```

## Project layout

```
src/
  App.vue           — quiz UI, mode switch, read-aloud button
  main.ts           — Vue entry point
  quiz.ts           — pickQuestion / pickAuthorQuestion / normalizeAnswer
  speech.ts         — Web Speech API wrapper with feature detection
  style.css         — minchō-font light-theme CSS
  data/
    poems.ts        — dataset: number, author, kami, shimo, kamiYomi, shimoYomi
tests/
  quiz.test.ts      — picker + dataset shape tests (deterministic via seeded RNG)
```

## Adding more poems

Each entry in `src/data/poems.ts` is:

```ts
{
  number: 9,
  author: '小野小町',
  kami: '花の色はうつりにけりないたづらに',
  shimo: 'わが身世にふるながめせしまに',
  kamiYomi: 'はなのいろは うつりにけりな いたずらに',
  shimoYomi: 'わがみよにふる ながめせしまに',
}
```

`kamiYomi` / `shimoYomi` are hiragana strings sent to the speech synthesizer. Use modern kana (ゐ→い, ふ→う) where it keeps TTS pronunciation intact; the displayed `kami` / `shimo` can keep the classical spelling.

## License

MIT. See `LICENSE`.

<!-- sen-publish:links -->
## Links

- 🌐 Demo: https://sen.ltd/portfolio/hyakunin-isshu/
- 📝 dev.to: https://dev.to/sendotltd/i-built-a-japanese-poetry-quiz-and-the-web-speech-api-showed-me-its-teeth-3bce
<!-- /sen-publish:links -->
