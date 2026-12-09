/* Shapes of the data the site works on, for the type check of the JSDoc comments in js/ (tsc --checkJs, run by the
 * local tests). The browser never loads this file. */

/** An option letter, 'a' to 'd'; in a practice answer '?' means "don't know". */
type Letter = string;

/** A question of the bank. The id (three digits) is stable: progress is saved by id. */
interface Question {
  id: string;
  unit: string;
  topic: string;
  text: string;
  options: Record<Letter, string>;
  answer: Letter;
  explanation: string;
  status: 'ok' | 'weak' | 'removed';
  /** No option is right: the answer is the least wrong one (kept out of random exam simulations). */
  no_correct_option?: boolean | null;
  /** The id of a question with the same content (never both in one exam simulation). */
  duplicate_of?: string | null;
}

interface LabBonus { per_lab: number; max: number; written_threshold: number }
interface ExamFormat {
  questions: number; correct: number; wrong: number; blank: number;
  duration_min: number; practice_duration_min: number; max_written_score: number; lab_bonus: LabBonus;
}
/** data/questions.json */
interface Bank { version: string; language: string; exam_format: ExamFormat; units: Record<string, { name: string }>; questions: Question[] }

/** [timestamp, 1 if correct else 0, mode] */
type Attempt = [number, number, 'practice' | 'review' | 'exam'];
interface QuestionProgress { attempts: Attempt[]; flagged: boolean }
/** A finished exam simulation, kept in the history. */
interface ExamRecord {
  t: number; title: string; score: number; correct: number; wrong: number; blank: number; durationSec: number;
  ids: string[]; answers: (Letter | null)[];
}
type Theme = 'auto' | 'light' | 'dark';
interface Settings { theme: Theme; labs: number }
/** The saved progress (localStorage cnct2026.state.v1). reports: notes saved by an earlier version, kept as they are. */
interface State {
  version: number; questions: Record<string, QuestionProgress>; reports: { id: string; t: number }[];
  mockExams: ExamRecord[]; settings: Settings;
}
interface ExportFile { app: string; exported: string; dataVersion: string; state: State }

/** Option orders and answers by position in the session. */
type ByPosition<T> = Record<number, T>;
interface PracticeSession {
  kind: 'practice'; title: string; ids: string[]; index: number; orders: ByPosition<Letter[]>; answers: ByPosition<Letter>;
  review: boolean; created: number; stopped?: boolean; wrongIds?: string[];
}
interface Score { correct: number; wrong: number; blank: number; score: number }
interface ExamResult extends Score { durationSec: number; auto: boolean }
interface ExamSession {
  kind: 'exam'; title: string; ids: string[]; index: number; orders: ByPosition<Letter[]>; answers: ByPosition<Letter>;
  doubts: ByPosition<boolean>; start: number; duration: number; submitted: boolean; result?: ExamResult;
}
/** The session in progress (localStorage cnct2026.session.v1). */
type Session = PracticeSession | ExamSession;

/** What an html`…` template accepts as a value (core/html.js). */
type Content = import('./core/html.js').Html | string | number | boolean | null | undefined | Content[];

/** A click handler: an element with data-action="name" runs actions[name](element). */
type Action = (el: HTMLElement) => void;
