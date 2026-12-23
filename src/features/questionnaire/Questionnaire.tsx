import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  SkipForward,
  Bookmark,
  Info,
} from "lucide-react";
import { useStore } from "../../stores/useStore";
import { skills, UNKNOWN } from "../../config/schema";
import { limits } from "../assessment/engine";
import { QuestionInput } from "./QuestionInput";
const sections = {
  profile: "Профессиональный контекст",
  interest: "Интересы",
  assessment: "Практическая проверка",
  experience: "Опыт",
  self: "Самооценка",
};
export function Questionnaire({ go }: { go: (page: string) => void }) {
  const s = useStore();
  const q = s.config.questions.find((q) => q.id === s.sequence[s.index]);
  if (!q || s.finished)
    return (
      <div className="empty">
        <CheckCircle2 size={40} />
        <h2>
          {s.finished ? "Диагностика завершена" : "Выберите режим диагностики"}
        </h2>
        <button
          className="primary"
          onClick={() => go(s.finished ? "dashboard" : "home")}
        >
          {s.finished ? "К результатам" : "Выбрать режим"}
        </button>
      </div>
    );
  const total =
    s.mode === "skill"
      ? Math.min(
          limits.skill,
          s.config.questions.filter(
            (q) =>
              q.skill === s.focus &&
              (q.section === "assessment" || q.section === "self") &&
              (!q.interviewLanguage ||
                (Array.isArray(s.answers.programmingLanguages) &&
                  s.answers.programmingLanguages
                    .map(String)
                    .includes(q.interviewLanguage))),
          ).length + (s.focus === "programming" ? 1 : 0),
        )
      : limits[s.mode];
  const advance = () => {
    s.forward();
    if (useStore.getState().finished) go("dashboard");
  };
  return (
    <div className="quiz-layout">
      <div className="quiz-top">
        <span className="eyebrow">
          <span className="active-dot" /> {sections[q.section]}
        </span>
        <span className="muted">
          {s.index + 1} из {total}
        </span>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label="Ход диагностики"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={s.index + 1}
      >
        <span style={{ width: ((s.index + 1) / total) * 100 + "%" }} />
      </div>
      <div className="quiz-card" key={q.id}>
        <div className="eyebrow">
          {q.skill ? skills[q.skill] : "Ваш профиль"}
        </div>
        <h1>{q.title}</h1>
        {q.description && <p className="muted">{q.description}</p>}
        {q.section === "assessment" && (
          <div className="hint">
            <Info size={16} /> Выполните самостоятельно. Использование ИИ оценим
            отдельно.
          </div>
        )}
        <QuestionInput
          key={q.id}
          q={q}
          value={s.answers[q.id]}
          onChange={(v) => s.setAnswer(q.id, v)}
          dark={s.theme === "dark"}
        />
        <div className="quiz-actions">
          <button className="secondary" disabled={!s.index} onClick={s.back}>
            <ArrowLeft size={17} /> Назад
          </button>
          <button
            className="ghost"
            onClick={() => {
              s.setAnswer(q.id, "");
              advance();
            }}
          >
            <SkipForward size={17} /> Пропустить
          </button>
          <button
            className="primary"
            disabled={s.answers[q.id] === undefined || s.answers[q.id] === ""}
            onClick={advance}
          >
            Далее <ArrowRight size={17} />
          </button>
        </div>
        <button
          className="text-button"
          onClick={() => {
            s.setAnswer(q.id, UNKNOWN);
            advance();
          }}
        >
          Не знаю / затрудняюсь ответить
        </button>
      </div>
      <div className="spread muted small">
        <span>
          <Bookmark size={14} /> Прогресс сохраняется автоматически
        </span>
        <button
          className="text-button"
          onClick={() => {
            s.finish();
            go("dashboard");
          }}
        >
          Завершить и посмотреть результаты
        </button>
      </div>
    </div>
  );
}
