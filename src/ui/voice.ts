/** Spoken cues through the browser's own speech synthesis: nothing is sent anywhere. */
export class Voice {
  enabled = true;
  private lastAt = new Map<string, number>();
  private urgentUntil = 0;

  get supported(): boolean {
    return 'speechSynthesis' in window;
  }

  /** Call from a tap: phones only allow speech after a user gesture. */
  unlock(): void {
    if (!this.supported) return;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  }

  /**
   * @param urgent replaces whatever is being said; otherwise the line is dropped if something is already being said
   * @param cooldownMs the same line is not repeated within this time
   */
  say(text: string, opts: { urgent?: boolean; cooldownMs?: number } = {}): void {
    if (!this.enabled || !this.supported) return;
    const now = performance.now();
    if (now - (this.lastAt.get(text) ?? -Infinity) < (opts.cooldownMs ?? 0)) return;
    if (opts.urgent) {
      speechSynthesis.cancel();
      this.urgentUntil = now + 1500;
    } else if (speechSynthesis.speaking || now < this.urgentUntil) return;
    this.lastAt.set(text, now);
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.05;
    speechSynthesis.speak(u);
  }

  stop(): void {
    if (this.supported) speechSynthesis.cancel();
  }
}
