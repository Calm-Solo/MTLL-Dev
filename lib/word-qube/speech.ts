// Read a word aloud with the browser speech synthesizer.
// No server, no cost. Fails silently when speech is not available.

export function supportsSpeech(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function speakWord(word: string): void {
  if (!supportsSpeech()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(word.toLowerCase());
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Speech is a nice-to-have. The game works without it.
  }
}

export function stopSpeaking(): void {
  if (!supportsSpeech()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore.
  }
}
