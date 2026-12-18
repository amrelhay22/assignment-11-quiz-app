/**
 * ============================================
 * QUESTION CLASS
 * ============================================
 * One Question object = one question on screen. It renders the card, starts
 * the countdown, listens for a click or the number keys, reveals the result
 * and then asks the Quiz for the next question.
 *
 * Loaded as a normal script, so `Question` is a global class (no imports).
 */


class Question {
  /**
   * @param {Quiz} quiz
   * @param {HTMLElement} container
   * @param {Function} onQuizEnd  called when the player clicks Play Again
   */
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    // The API sends HTML entities (&quot; &#039; &amp;) - decode before use.
    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.difficulty = this.questionData.difficulty;
    this.wrongAnswers = this.questionData.incorrect_answers.map((a) =>
      this.decodeHtml(a)
    );

    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = TIME_PER_QUESTION;
    this.keyHandler = null;
  }

  /**
   * Turn "&amp;" into "&" and "&#039;" into "'".
   * @param {string} html
   * @returns {string}
   */
  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(String(html), 'text/html');
    return doc.documentElement.textContent || '';
  }

  /** Escape text before putting it inside an HTML attribute or element. */
  escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Mix the wrong answers with the correct one (Fisher-Yates shuffle).
   * @returns {string[]}
   */
  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }
    return answers;
  }

  /** @returns {number} progress through the quiz, 0 - 100 */
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  /** Render the question card into the container. */
  displayQuestion() {
    const progress = this.getProgress();
    const total = this.quiz.numberOfQuestions;
    const questionNumber = this.index + 1;

    const difficultyIcon =
      this.difficulty === 'hard'
        ? 'fa-skull'
        : this.difficulty === 'medium'
        ? 'fa-face-meh'
        : 'fa-face-smile';

    const answersHtml = this.allAnswers
      .map(
        (answer, i) => `
        <button type="button" class="answer-btn" data-answer="${this.escapeHtml(answer)}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${this.escapeHtml(answer)}</span>
        </button>`
      )
      .join('');

    this.container.innerHTML = `
      <div class="game-card question-card">

        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${questionNumber}/${total}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.escapeHtml(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${this.escapeHtml(this.difficulty)}">
            <i class="fa-solid ${difficultyIcon}"></i>
            <span>${this.escapeHtml(this.difficulty)}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${questionNumber}/${total}</span>
          </div>
        </div>

        <h2 class="question-text">${this.escapeHtml(this.question)}</h2>

        <div class="answers-grid">${answersHtml}</div>

        <p class="keyboard-hint">
          <i class="fa-solid fa-keyboard"></i>
          Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value score-value">${this.quiz.score}</div>
          </div>
        </div>

      </div>`;

    this.addEventListeners();
    this.startTimer();
  }

  /** Click on an answer, or press its number key. */
  addEventListeners() {
    this.container.querySelectorAll('.answer-btn').forEach((button) => {
      button.addEventListener('click', () => this.checkAnswer(button));
    });

    this.keyHandler = (event) => {
      if (this.answered) return;
      const position = Number(event.key);
      if (!Number.isInteger(position) || position < 1) return;

      const buttons = this.container.querySelectorAll('.answer-btn');
      const target = buttons[position - 1];
      if (target) {
        event.preventDefault();
        this.checkAnswer(target);
      }
    };

    document.addEventListener('keydown', this.keyHandler);
  }

  /** Always remove the keyboard listener, or it keeps firing next question. */
  removeEventListeners() {
    if (this.keyHandler) {
      document.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
  }

  /** Start the 1-second countdown. */
  startTimer() {
    const timerBadge = this.container.querySelector('.stat-badge.timer');
    const timerValue = this.container.querySelector('.timer-value');

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;

      if (timerValue) timerValue.textContent = String(this.timeRemaining);

      if (this.timeRemaining <= WARNING_AT && timerBadge) {
        timerBadge.classList.add('warning');
      }
      if (this.timeRemaining <= 3 && this.timeRemaining > 0) {
        soundManager.playTick();
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  /** Stop the countdown. */
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /** The countdown reached zero: reveal the answer, move on. */
  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();
    this.highlightCorrectAnswer();
    this.showTimeUpMessage();
    soundManager.playTimeUp();
    this.disableAnswers();
    this.animateQuestion(ANSWER_REVEAL_MS);
  }

  /**
   * The player picked an answer.
   * @param {HTMLButtonElement} choiceElement
   */
  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const chosen = choiceElement.dataset.answer;
    const isCorrect =
      String(chosen).trim().toLowerCase() ===
      this.correctAnswer.trim().toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      soundManager.playCorrect();
    } else {
      choiceElement.classList.add('wrong');
      soundManager.playWrong();
      this.highlightCorrectAnswer();
    }

    this.updateScoreDisplay();
    this.disableAnswers();
    this.animateQuestion(ANSWER_REVEAL_MS);
  }

  /** Refresh the score number in the panel without re-rendering the card. */
  updateScoreDisplay() {
    const scoreEl = this.container.querySelector('.score-value');
    if (scoreEl) scoreEl.textContent = String(this.quiz.score);
  }

  /** Show the right answer in green. */
  highlightCorrectAnswer() {
    this.container.querySelectorAll('.answer-btn').forEach((button) => {
      const answer = String(button.dataset.answer).trim().toLowerCase();
      if (answer === this.correctAnswer.trim().toLowerCase()) {
        button.classList.add('correct-reveal');
      }
    });
  }

  /** Fade out every button that was not picked. */
  disableAnswers() {
    this.container.querySelectorAll('.answer-btn').forEach((button) => {
      if (
        !button.classList.contains('correct') &&
        !button.classList.contains('wrong')
      ) {
        button.classList.add('disabled');
      }
    });
  }

  /** Show the TIME'S UP banner above the score panel. */
  showTimeUpMessage() {
    const card = this.container.querySelector('.question-card');
    if (!card || card.querySelector('.time-up-message')) return;

    const message = document.createElement('div');
    message.className = 'time-up-message';
    message.innerHTML = '<i class="fa-solid fa-clock"></i> TIME\'S UP!';

    const scorePanel = card.querySelector('.score-panel');
    if (scorePanel) {
      card.insertBefore(message, scorePanel);
    } else {
      card.appendChild(message);
    }
  }

  /** Load the next question, or show the results screen. */
  getNextQuestion() {
    const hasNext = this.quiz.nextQuestion();

    if (hasNext) {
      const next = new Question(this.quiz, this.container, this.onQuizEnd);
      next.displayQuestion();
      return;
    }

    this.container.innerHTML = this.quiz.endQuiz();

    const playAgain = this.container.querySelector('.btn-restart');
    if (playAgain) playAgain.addEventListener('click', () => this.onQuizEnd());
  }

  /**
   * Let the result sink in, slide the card out, then continue.
   * @param {number} delay  ms the answer stays visible
   */
  animateQuestion(delay = ANSWER_REVEAL_MS) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (!card) return;

      card.classList.add('exit');
      setTimeout(() => this.getNextQuestion(), EXIT_ANIMATION_MS);
    }, delay);
  }
}
