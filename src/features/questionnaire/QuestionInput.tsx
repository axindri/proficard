import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { Check } from "lucide-react";
import { Ranking } from "../../components/shared/Ranking";
import type { Answer, Question } from "../../config/schema";
import { UNKNOWN } from "../../config/schema";
const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export function QuestionInput({
  q,
  value,
  onChange,
  dark = false,
}: {
  q: Question;
  value: Answer | undefined;
  onChange: (a: Answer) => void;
  dark?: boolean;
}) {
  const text = typeof value === "string" && value !== UNKNOWN ? value : "";
  const extensions =
    q.language === "python"
      ? [python()]
      : q.language === "sql"
        ? [sql()]
        : [javascript()];
  if (q.type === "text")
    return (
      <textarea
        aria-label={q.title}
        placeholder="Напишите свой ответ…"
        value={text}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
      />
    );
  if (q.type === "number")
    return (
      <input
        aria-label={q.title}
        type="number"
        min={q.min}
        max={q.max}
        value={typeof value === "number" ? value : ""}
        placeholder="Введите число"
        onChange={(e) =>
          onChange(
            e.target.value === ""
              ? ""
              : Math.min(
                  q.max ?? Infinity,
                  Math.max(q.min ?? 0, Number(e.target.value)),
                ),
          )
        }
      />
    );
  if (q.type === "range")
    return (
      <div className="range-box">
        <div className="range-value">
          {typeof value === "number" ? value : "—"}
        </div>
        <input
          aria-label={q.title}
          type="range"
          min={q.min ?? 0}
          max={q.max ?? 10}
          value={typeof value === "number" ? value : (q.min ?? 0)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <div className="spread muted">
          <span>{q.min ?? 0} · минимум</span>
          <span>{q.max ?? 10} · максимум</span>
        </div>
        <button className="secondary" onClick={() => onChange(q.min ?? 0)}>
          Выбрать минимум
        </button>
      </div>
    );
  if (q.type === "rank")
    return (
      <>
        <Ranking
          items={
            Array.isArray(value) && value.every((x) => typeof x === "string")
              ? (value as string[])
              : (q.options ?? [])
          }
          onChange={onChange}
        />
        <button
          className="secondary"
          onClick={() =>
            onChange(Array.isArray(value) ? value : (q.options ?? []))
          }
        >
          Подтвердить порядок
        </button>
      </>
    );
  if (q.type === "week") {
    const week =
      Array.isArray(value) && value.every((x) => typeof x === "number")
        ? (value as number[])
        : days.map(() => 0);
    return (
      <div>
        <div className="week">
          {days.map((day, i) => (
            <label key={day}>
              {day}
              <input
                aria-label={day + " часы"}
                type="number"
                min={0}
                max={24}
                value={week[i] ?? 0}
                onChange={(e) =>
                  onChange(
                    week.map((n, j) =>
                      j === i
                        ? Math.max(0, Math.min(24, Number(e.target.value)))
                        : n,
                    ),
                  )
                }
              />
              <div className="day-bar">
                <span
                  style={{ height: Math.min(100, (week[i] ?? 0) * 12) + "%" }}
                />
              </div>
            </label>
          ))}
        </div>
        <p className="muted">
          Всего {week.reduce((a, b) => a + b, 0)} ч / нед.
        </p>
      </div>
    );
  }
  if (q.type === "code")
    return (
      <>
        <pre className="code-example">{q.code}</pre>
        <CodeMirror
          aria-label="Редактор ответа"
          value={text}
          onChange={onChange}
          height="100px"
          theme={dark ? "dark" : "light"}
          extensions={extensions}
        />
      </>
    );
  return (
    <>
      {q.code && <pre className="code-example">{q.code}</pre>}
      <div className="options">
        {q.options?.map((option, i) => {
          const selected =
            q.type === "multi"
              ? Array.isArray(value) && value.includes(option as never)
              : value === option;
          return (
            <button
              key={option}
              className={"option " + (selected ? "selected" : "")}
              aria-pressed={selected}
              onClick={() =>
                onChange(
                  q.type === "multi"
                    ? selected
                      ? (value as string[]).filter((x) => x !== option)
                      : [
                          ...(Array.isArray(value) ? (value as string[]) : []),
                          option,
                        ]
                    : option,
                )
              }
            >
              <span className="key">{String.fromCharCode(65 + i)}</span>
              <span>{option}</span>
              <span className="check">{selected && <Check size={17} />}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
