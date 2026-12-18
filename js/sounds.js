/**
 * ============================================
 * SOUND MANAGER
 * ============================================
 * The course brief asks for sound effects: one for a correct answer and a
 * different one for a wrong answer.
 *
 * Instead of shipping .mp3 files, this class generates the sounds with the
 * Web Audio API. That means:
 *   - no extra files to download, so it works offline,
 *   - nothing to license,
 *   - you can tune every note in one place.
 *
 * If you prefer real audio files, replace the play... methods with
 * `new Audio('./sounds/correct.mp3').play()` and nothing else in the app
 * has to change - that is the point of keeping sounds behind one object.
 */

class SoundManager {
  constructor() {
    /** @type {AudioContext|null} */
    this.ctx = null;
    this.enabled = true;
  }

  /**
   * Create the AudioContext. Browsers only allow audio after the user has
   * interacted with the page, so call this from a click handler.
   */
  init() {
    if (!this.enabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      this.enabled = false;
      return;
    }
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  /**
   * Play one note.
   * @param {number} frequency  Hz (440 = A4)
   * @param {number} startAt    seconds from now
   * @param {number} duration   seconds
   * @param {string} type       oscillator wave: sine | square | sawtooth | triangle
   * @param {number} volume     0 - 1
   * @param {number} [slideTo]  optional frequency to glide to
   */
  tone(frequency, startAt, duration, type = 'sine', volume = 0.2, slideTo = null) {
    if (!this.ctx) return;
    // Chrome suspends the context until a real user gesture; nudge it awake.
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const t0 = this.ctx.currentTime + startAt;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);

    // Quick attack, smooth fade out - avoids clicks in the speakers.
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  /** Correct answer: a short rising arpeggio (C5 - E5 - G5). */
  playCorrect() {
    this.init();
    this.tone(523.25, 0, 0.12, 'triangle', 0.22);
    this.tone(659.25, 0.1, 0.12, 'triangle', 0.22);
    this.tone(783.99, 0.2, 0.22, 'triangle', 0.22);
  }

  /** Wrong answer: a low buzzer that slides down. */
  playWrong() {
    this.init();
    this.tone(220, 0, 0.28, 'sawtooth', 0.16, 110);
    this.tone(110, 0.05, 0.3, 'square', 0.1, 80);
  }

  /** Small click when an option is selected. */
  playClick() {
    this.init();
    this.tone(880, 0, 0.06, 'square', 0.08);
  }

  /** Tick for the last few seconds of the timer. */
  playTick() {
    this.init();
    this.tone(1200, 0, 0.05, 'sine', 0.07);
  }

  /** Time is up: descending two-note alarm. */
  playTimeUp() {
    this.init();
    this.tone(440, 0, 0.18, 'square', 0.14, 330);
    this.tone(330, 0.18, 0.3, 'square', 0.14, 220);
  }
}

/**
 * One shared instance used by the whole app. It is a global so question.js
 * can call soundManager.playCorrect() without any imports.
 */
const soundManager = new SoundManager();
