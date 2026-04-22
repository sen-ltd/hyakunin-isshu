<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { POEMS, type Poem } from './data/poems';
import { pickQuestion, pickAuthorQuestion, type Mode, type Question } from './quiz';
import { cancelAll, isSupported, loadJaVoices, speak } from './speech';

const mode = ref<Mode>('shimo');
const seen = ref<Set<number>>(new Set());
const current = ref<Question | null>(null);
const selected = ref<number | null>(null);
const correctCount = ref(0);
const answeredCount = ref(0);
const speechSupported = ref(false);
const jaVoice = ref<SpeechSynthesisVoice | null>(null);

const isComplete = computed(() => seen.value.size >= POEMS.length);
const isRevealed = computed(() => selected.value !== null);

onMounted(async () => {
  speechSupported.value = isSupported();
  if (speechSupported.value) {
    const voices = await loadJaVoices();
    jaVoice.value = voices[0] ?? null;
  }
  nextPoem();
});

function currentPicker(m: Mode) {
  return m === 'shimo' ? pickQuestion : pickAuthorQuestion;
}

function nextPoem() {
  selected.value = null;
  cancelAll();
  const q = currentPicker(mode.value)(POEMS, seen.value);
  current.value = q;
}

function pickChoice(i: number) {
  if (selected.value !== null || !current.value) return;
  selected.value = i;
  answeredCount.value += 1;
  if (i === current.value.correctIndex) correctCount.value += 1;
  seen.value.add(current.value.poem.number);
}

function changeMode(next: Mode) {
  if (next === mode.value) return;
  mode.value = next;
  // New mode, fresh session — reset progress so "30 out of 30" tracks one mode.
  seen.value = new Set();
  correctCount.value = 0;
  answeredCount.value = 0;
  nextPoem();
}

function resetAll() {
  seen.value = new Set();
  correctCount.value = 0;
  answeredCount.value = 0;
  nextPoem();
}

function speakKami() {
  if (!current.value) return;
  speak(current.value.poem.kamiYomi, { voice: jaVoice.value }).catch(() => {
    // Swallow — UI already reflects supported/unsupported; individual
    // failures (user cancelled, voice not loaded) aren't worth alerting.
  });
}

function speakFull(p: Poem) {
  speak(`${p.kamiYomi} ${p.shimoYomi}`, { voice: jaVoice.value }).catch(() => {});
}

function choiceClass(i: number): string {
  if (!current.value || selected.value === null) return 'choice';
  const correctIdx = current.value.correctIndex;
  if (i === correctIdx) return 'choice correct';
  if (i === selected.value) return 'choice wrong';
  return 'choice reveal-dim';
}

function questionLabel(m: Mode): string {
  return m === 'shimo' ? '下の句は?' : 'この歌の作者は?';
}
</script>

<template>
  <header>
    <h1>百人一首</h1>
    <p class="subtitle">KARUTA QUIZ — READ ALOUD WITH WEB SPEECH</p>
  </header>

  <div class="controls">
    <div class="mode-switch" role="tablist">
      <button
        :class="{ active: mode === 'shimo' }"
        @click="changeMode('shimo')"
        role="tab"
      >
        下の句当て
      </button>
      <button
        :class="{ active: mode === 'author' }"
        @click="changeMode('author')"
        role="tab"
      >
        作者当て
      </button>
    </div>
  </div>

  <section v-if="isComplete" class="done-card">
    <h2>全問終了</h2>
    <p>{{ correctCount }} / {{ answeredCount }} 正解</p>
    <p>収録 {{ POEMS.length }} 首すべてに挑戦しました。</p>
    <button class="next-btn" @click="resetAll">もう一度</button>
  </section>

  <section v-else-if="current" class="card">
    <p class="kami">{{ current.poem.kami }}</p>
    <p class="kami-yomi">{{ current.poem.kamiYomi }}</p>

    <div class="speak-row">
      <button
        class="speak-btn"
        :disabled="!speechSupported"
        @click="speakKami"
      >
        {{ speechSupported ? '♪ 上の句を聞く' : '（音声非対応）' }}
      </button>
    </div>

    <p class="prompt">{{ questionLabel(mode) }}</p>

    <div class="choices">
      <button
        v-for="(choice, i) in current.choices"
        :key="i"
        :class="choiceClass(i)"
        :disabled="isRevealed"
        @click="pickChoice(i)"
      >
        {{ choice }}
      </button>
    </div>

    <div v-if="isRevealed" class="reveal-row">
      <p>
        <strong>#{{ current.poem.number }}</strong> ・
        <strong>{{ current.poem.author }}</strong>
      </p>
      <p style="font-size: 15px;">
        {{ current.poem.kami }}
        <br />
        {{ current.poem.shimo }}
      </p>
      <button
        v-if="speechSupported"
        class="speak-btn"
        @click="speakFull(current.poem)"
      >
        ♪ 全部聞く
      </button>
    </div>

    <div style="text-align: center">
      <button v-if="isRevealed" class="next-btn" @click="nextPoem">
        次の歌へ
      </button>
    </div>

    <div class="stats">
      {{ answeredCount }} 問解答 · {{ correctCount }} 正解 ·
      {{ seen.size }} / {{ POEMS.length }} 首
    </div>
  </section>

  <footer>
    収録歌 {{ POEMS.length }} 首（百人一首より抜粋）・ Web Speech API で読み上げ<br />
    <a href="https://sen.ltd/" target="_blank" rel="noopener">SEN 合同会社</a>
  </footer>
</template>
