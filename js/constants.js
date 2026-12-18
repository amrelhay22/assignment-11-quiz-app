/**
 * ============================================
 * CONSTANTS
 * ============================================
 * Every fixed value the app uses lives here, so you never repeat a magic
 * number in the middle of your classes.
 *
 * Loaded as a normal script (no modules), so these names are available to
 * every file loaded after it.
 */

/** Open Trivia DB endpoint (the API the course documentation points to). */
const API_BASE = 'https://opentdb.com/api.php';

/** How long to wait for the API before falling back to the built-in set. */
const API_TIMEOUT_MS = 12000;

/** Rounds allowed by the setup form. */
const MIN_QUESTIONS = 1;
const MAX_QUESTIONS = 50;
const DEFAULT_AMOUNT = 10;

/** Defaults used when the form is reset. */
const DEFAULT_DIFFICULTY = 'easy';
const DEFAULT_CATEGORY = '';
const DEFAULT_TYPE = '';

/** Seconds the player gets for each question. */
const TIME_PER_QUESTION = 15;

/** The timer turns red (warning state) at or below this many seconds. */
const WARNING_AT = 5;

/** How long the correct/wrong answer stays on screen before moving on. */
const ANSWER_REVEAL_MS = 1500;

/** Exit animation length (must match .question-card.exit in theme.css). */
const EXIT_ANIMATION_MS = 400;

/** localStorage key + how many scores the leaderboard keeps. */
const STORAGE_KEY = 'quizMasterHighScores';
const MAX_HIGH_SCORES = 10;
