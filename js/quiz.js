/**
 * ============================================
 * QUIZ CLASS
 * ============================================
 * One Quiz object = one game. It owns the settings the player picked, the
 * questions that came back from the API, the score and the leaderboard.
 * It never touches the DOM - that is the Question class's job.
 *
 * Loaded as a normal script, so `Quiz` is a global class that app.js can use
 * directly (no import / export).
 */


class Quiz {
  /**
   * @param {string} category         Open Trivia DB category id ('' = any)
   * @param {string} difficulty       easy | medium | hard ('' = any)
   * @param {number} numberOfQuestions 1 - 50
   * @param {string} playerName
   * @param {string} type             '' = mixed | 'multiple' | 'boolean'
   */
  constructor(
    category = '',
    difficulty = DEFAULT_DIFFICULTY,
    numberOfQuestions = 10,
    playerName = 'Player',
    type = ''
  ) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.type = type;

    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;

    /** True when the API could not be reached and the built-in set was used. */
    this.offline = false;
  }

  /**
   * Build the Open Trivia DB URL from the chosen options.
   * Example: https://opentdb.com/api.php?amount=10&difficulty=easy&type=multiple
   * @returns {string}
   */
  buildApiUrl() {
    const params = new URLSearchParams();
    params.set('amount', String(this.numberOfQuestions));
    if (this.category) params.set('category', this.category);
    if (this.difficulty && this.difficulty !== 'any') {
      params.set('difficulty', this.difficulty);
    }
    if (this.type) params.set('type', this.type);

    const base =
      (typeof window !== 'undefined' && window.QUIZ_API_BASE) || API_BASE;
    return `${base}?${params.toString()}`;
  }

  /**
   * Fetch the questions from the API and store them on the instance.
   * Throws an Error with a readable message when something goes wrong.
   * @returns {Promise<Array>}
   */
  async getQuestions() {
    const url = this.buildApiUrl();

    let data;
    // If the API is blocked or down the request can hang for a long time.
    // Give it API_TIMEOUT_MS, then fall back instead of spinning forever.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`The API answered with ${response.status}.`);
      }
      data = await response.json();
    } catch (error) {
      // AbortError = took too long. TypeError = request never reached the
      // server (offline, DNS blocked, API down). Either way: play with the
      // built-in set instead of showing the player a dead screen.
      if (error.name === 'AbortError' || error instanceof TypeError) {
        return this.useOfflineQuestions();
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }

    if (data.response_code === 5) {
      throw new Error('Too many requests right now. Wait a few seconds and try again.');
    }
    if (data.response_code === 1) {
      throw new Error('No questions match these options. Try another category or difficulty.');
    }
    if (data.response_code === 2) {
      throw new Error('The API rejected the options. Please pick again.');
    }
    if (data.response_code !== 0) {
      throw new Error('The quiz API returned an error. Please try again.');
    }

    this.questions = data.results || [];

    // The API sometimes returns fewer questions than asked (small categories).
    // Keep the counter honest so progress and the final percentage match.
    if (this.questions.length > 0) {
      this.numberOfQuestions = this.questions.length;
    }

    return this.questions;
  }

  /**
   * Fallback used only when the API cannot be reached.
   * Filters the built-in questions by the same options the player chose.
   * @returns {Array}
   */
  useOfflineQuestions() {
    this.offline = true;

    let pool = OFFLINE_QUESTIONS.filter((q) => {
      const typeOk = !this.type || q.type === this.type;
      const difficultyOk =
        !this.difficulty ||
        this.difficulty === 'any' ||
        q.difficulty === this.difficulty;
      return typeOk && difficultyOk;
    });

    // Nothing matched the exact filters: relax the difficulty first.
    if (pool.length === 0) {
      pool = OFFLINE_QUESTIONS.filter((q) => !this.type || q.type === this.type);
    }
    if (pool.length === 0) pool = OFFLINE_QUESTIONS.slice();

    pool = [...pool].sort(() => Math.random() - 0.5).slice(0, this.numberOfQuestions);

    this.questions = pool;
    this.numberOfQuestions = pool.length;
    return this.questions;
  }

  /** Add one point to the score. */
  incrementScore() {
    this.score += 1;
    return this.score;
  }

  /** @returns {object|null} the question the player is on right now */
  getCurrentQuestion() {
    if (
      this.currentQuestionIndex < 0 ||
      this.currentQuestionIndex >= this.questions.length
    ) {
      return null;
    }
    return this.questions[this.currentQuestionIndex];
  }

  /** Move the pointer forward. @returns {boolean} true when another question exists */
  nextQuestion() {
    this.currentQuestionIndex += 1;
    return !this.isComplete();
  }

  /** @returns {boolean} */
  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  /** @returns {number} 0 - 100, whole number */
  getScorePercentage() {
    if (!this.numberOfQuestions) return 0;
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  /**
   * Save this game to the leaderboard in localStorage.
   * Keeps the best MAX_HIGH_SCORES results, highest percentage first.
   */
  saveHighScore() {
    const scores = this.getHighScores();

    scores.push({
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty || 'any',
      date: new Date().toISOString(),
    });

    scores.sort((a, b) => b.percentage - a.percentage || b.score - a.score);

    const trimmed = scores.slice(0, MAX_HIGH_SCORES);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (error) {
      // Storage can be full or blocked (private mode). The game still works.
      console.warn('Could not save the high score:', error);
    }

    return trimmed;
  }

  /** @returns {Array} saved scores, newest file or empty array */
  getHighScores() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  /** @returns {boolean} true when this result earns a place on the board */
  isHighScore() {
    const scores = this.getHighScores();
    if (scores.length < MAX_HIGH_SCORES) return true;

    const lowest = Math.min(...scores.map((s) => s.percentage));
    return this.getScorePercentage() > lowest;
  }

  /**
   * Build the results screen HTML and save the score if it qualifies.
   * @returns {string} HTML for the results card
   */
  endQuiz() {
    const percentage = this.getScorePercentage();
    const isNewRecord = this.isHighScore();

    // Save first, then read the board back, so the new row is included.
    if (isNewRecord) this.saveHighScore();
    const scores = this.getHighScores();

    const rows = scores
      .map((entry, index) => {
        const medal =
          index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : '';
        return `
          <li class="leaderboard-item ${medal}">
            <span class="leaderboard-rank">#${index + 1}</span>
            <span class="leaderboard-name">${this.escapeHtml(entry.name)}</span>
            <span class="leaderboard-score">${entry.percentage}%</span>
          </li>`;
      })
      .join('');

    return `
      <div class="game-card results-card">
        <div class="results-trophy"><i class="fa-solid fa-trophy"></i></div>
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>
        ${
          isNewRecord
            ? '<div class="new-record-badge"><i class="fa-solid fa-star"></i> New High Score!</div>'
            : ''
        }
        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">${rows}</ul>
        </div>
        <div class="action-buttons">
          <button type="button" class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>`;
  }

  /**
   * Tiny helper so a player name like <b>hi</b> is shown as text, not markup.
   * @param {string} value
   * @returns {string}
   */
  escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
