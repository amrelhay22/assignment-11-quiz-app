/**
 * @fileoverview Main entry point for the Quiz App.
 * Reads the setup form, shows the loading state, fetches the questions,
 * starts the game and handles errors.
 *
 * This file is loaded LAST, after constants.js, sounds.js, quiz.js and
 * question.js, so it can use those globals directly.
 */


/* ------------------------------------------------------------------ */
/* DOM references                                                      */
/* ------------------------------------------------------------------ */
const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyInput = document.getElementById('difficultyOptions');
const typeInput = document.getElementById('questionType');
const questionsNumber = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.getElementById('questionsContainer');
const offlineNotice = document.getElementById('offlineNotice');

/** @type {Quiz|null} */
let currentQuiz = null;

/* ------------------------------------------------------------------ */
/* Screens                                                             */
/* ------------------------------------------------------------------ */

/** Show the spinner while the API is answering. */
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>`;
}

function hideLoading() {
  const overlay = questionsContainer.querySelector('.loading-overlay');
  if (overlay) overlay.remove();
}

/** @param {string} message */
function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message}</p>
      <button type="button" class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>`;

  questionsContainer
    .querySelector('.retry-btn')
    ?.addEventListener('click', resetToStart);
}

/** Small yellow note shown when the built-in questions were used. */
function showOfflineNotice() {
  if (offlineNotice) offlineNotice.classList.remove('d-none');
}

function hideOfflineNotice() {
  if (offlineNotice) offlineNotice.classList.add('d-none');
}

/** Validation: the only free field is the number of rounds. */
function validateForm() {
  const numberOfQuestions = parseInt(questionsNumber.value, 10);

  if (!questionsNumber.value || Number.isNaN(numberOfQuestions)) {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }
  if (numberOfQuestions < MIN_QUESTIONS) {
    return { isValid: false, error: `Minimum ${MIN_QUESTIONS} question required.` };
  }
  if (numberOfQuestions > MAX_QUESTIONS) {
    return { isValid: false, error: `Maximum ${MAX_QUESTIONS} questions allowed.` };
  }
  return { isValid: true, error: null };
}

/** @param {string} message */
function showFormError(message) {
  quizOptionsForm.querySelector('.form-error')?.remove();

  const errorDiv = document.createElement('div');
  errorDiv.className = 'form-error';
  errorDiv.setAttribute('role', 'alert');
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;
  startQuizBtn.parentNode.insertBefore(errorDiv, startQuizBtn);

  setTimeout(() => {
    errorDiv.classList.add('fade-out');
    setTimeout(() => errorDiv.remove(), 300);
  }, 3000);
}

/** Back to the setup form. */
function resetToStart() {
  questionsContainer.innerHTML = '';
  hideOfflineNotice();
  quizOptionsForm.classList.remove('d-none');
  questionsNumber.value = '';
  currentQuiz = null;
}

/* ------------------------------------------------------------------ */
/* Start the game                                                      */
/* ------------------------------------------------------------------ */
async function startQuiz() {
  const validation = validateForm();
  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  // Browsers only allow audio after a click - this is that click.
  soundManager.init();

  const playerName = playerNameInput.value.trim() || 'Player';
  const category = categoryInput.value;
  const difficulty = difficultyInput.value || DEFAULT_DIFFICULTY;
  const type = typeInput.value;
  const numberOfQuestions = parseInt(questionsNumber.value, 10);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName, type);

  quizOptionsForm.classList.add('d-none');
  showLoading();

  try {
    await currentQuiz.getQuestions();

    if (currentQuiz.questions.length === 0) {
      throw new Error('No questions received from the API.');
    }

    hideLoading();
    if (currentQuiz.offline) showOfflineNotice();

    const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
    firstQuestion.displayQuestion();
  } catch (error) {
    hideLoading();
    quizOptionsForm.classList.remove('d-none');
    showError(error.message || 'Failed to load questions. Please try again.');
  }
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */
// A form submit (pressing Enter inside a text field) would reload the page.
quizOptionsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  startQuiz();
});

startQuizBtn.addEventListener('click', startQuiz);

questionsNumber.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    startQuiz();
  }
});

/* Each select shows the icon of the option it is on */
function syncSelectIcon(select) {
  const icon = select.closest('.select-field')?.querySelector('.select-icon i');
  const iconName = select.selectedOptions[0]?.dataset.icon;
  if (icon && iconName) icon.className = `fa-solid ${iconName}`;
}

document.querySelectorAll('.select-field .form-select').forEach((select) => {
  syncSelectIcon(select);
  select.addEventListener('change', () => syncSelectIcon(select));
});

/* Number stepper (+ / -) */
document.querySelectorAll('.number-btn').forEach((button) => {
  button.addEventListener('click', () => {
    const min = parseInt(questionsNumber.min, 10) || MIN_QUESTIONS;
    const max = parseInt(questionsNumber.max, 10) || MAX_QUESTIONS;
    const typed = parseInt(questionsNumber.value, 10);

    // Empty field: the first click starts at the minimum.
    if (Number.isNaN(typed)) {
      questionsNumber.value = String(min);
      return;
    }

    const current = typed;

    if (button.dataset.action === 'increment' && current < max) {
      questionsNumber.value = String(current + 1);
    } else if (button.dataset.action === 'decrement' && current > min) {
      questionsNumber.value = String(current - 1);
    }
  });
});
