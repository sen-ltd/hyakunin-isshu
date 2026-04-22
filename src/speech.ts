// Web Speech API wrapper with graceful degradation. The API is widely
// but unevenly supported — Chrome/Edge have ja-JP voices, Safari has one
// on macOS but requires a user gesture, Firefox on Linux may have none.
//
// The `speak` function returns a promise that resolves when utterance
// completes or rejects if the API is missing. Callers should hide the
// speak button up front when `isSupported()` is false.

export function isSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export type SpeakOptions = {
  lang?: string;    // defaults to 'ja-JP'
  rate?: number;    // 0.1..10, defaults to 0.85 (waka read-aloud pace)
  pitch?: number;   // 0..2, defaults to 1
  voice?: SpeechSynthesisVoice | null;
};

export async function speak(text: string, options: SpeakOptions = {}): Promise<void> {
  if (!isSupported()) {
    throw new Error('Web Speech API is not supported in this browser.');
  }
  // Cancel anything already queued so back-to-back clicks don't stack.
  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = options.lang ?? 'ja-JP';
  utter.rate = options.rate ?? 0.85;
  utter.pitch = options.pitch ?? 1;
  if (options.voice) utter.voice = options.voice;

  return new Promise((resolve, reject) => {
    utter.onend = () => resolve();
    utter.onerror = (e) => reject(new Error(e.error ?? 'speech synthesis error'));
    window.speechSynthesis.speak(utter);
  });
}

// Voice enumeration is async in some browsers — the list is populated
// after a `voiceschanged` event. `loadJaVoices` resolves with any voices
// tagged ja-*, or an empty array if the API never populates.
export function loadJaVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isSupported()) return Promise.resolve([]);
  return new Promise((resolve) => {
    const pick = () => window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('ja'));
    const first = pick();
    if (first.length > 0) {
      resolve(first);
      return;
    }
    // Wait once for the browser to populate the list, then give up.
    const onChange = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', onChange);
      resolve(pick());
    };
    window.speechSynthesis.addEventListener('voiceschanged', onChange);
    // Safety timeout — some browsers never fire the event.
    setTimeout(() => {
      window.speechSynthesis.removeEventListener('voiceschanged', onChange);
      resolve(pick());
    }, 1500);
  });
}

export function cancelAll(): void {
  if (isSupported()) window.speechSynthesis.cancel();
}
