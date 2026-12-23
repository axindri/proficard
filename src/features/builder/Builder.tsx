import { useState, useRef } from "react";
import {
  configSchema,
  questionSchema,
  skills,
  type Answer,
  type Config,
  type Question,
} from "../../config/schema";
import { defaultConfig } from "../../config/default";
import { download, readFile } from "../../lib/files";
import { useStore } from "../../stores/useStore";
import { QuestionInput } from "../questionnaire/QuestionInput";
import { Ranking } from "../../components/shared/Ranking";
import { Upload, Download, Undo2, Redo2, Plus, Trash2 } from "lucide-react";
export function Builder() {
  const { config, setConfig } = useStore(),
    [tab, setTab] = useState<"questions" | "careers" | "market" | "prompt">(
      "questions",
    );
  const [index, setIndex] = useState(0),
    [past, setPast] = useState<Config[]>([]),
    [future, setFuture] = useState<Config[]>([]),
    [draft, setDraft] = useState<string | null>(null),
    [error, setError] = useState(""),
    [preview, setPreview] = useState(false),
    [previewAnswer, setPreviewAnswer] = useState<Answer | undefined>(undefined);
  const file = useRef<HTMLInputElement>(null);
  const items = tab === "prompt" ? [] : config[tab];
  const current = tab === "prompt" ? config.prompt : items[index];
  const questionDraft =
    tab === "questions" && current
      ? (() => {
          try {
            return JSON.parse(draft ?? JSON.stringify(current)) as Question;
          } catch {
            return current as Question;
          }
        })()
      : null;
  const setField = (key: string, value: unknown) => {
    if (questionDraft)
      setDraft(JSON.stringify({ ...questionDraft, [key]: value }, null, 2));
  };
  const currentText =
    tab === "prompt"
      ? String(current ?? "")
      : JSON.stringify(current ?? {}, null, 2);
  const commit = (next: unknown) => {
    const parsed = configSchema.safeParse(next);
    if (!parsed.success) {
      setError(
        parsed.error.issues
          .map((e) => e.path.join(".") + ": " + e.message)
          .join("\n"),
      );
      return false;
    }
    setPast((p) => [...p, config]);
    setFuture([]);
    setConfig(parsed.data);
    setDraft(null);
    setError("");
    return true;
  };
  const apply = () => {
    try {
      if (tab === "prompt") commit({ ...config, prompt: draft ?? currentText });
      else {
        const next = [...items];
        next[index] = JSON.parse(draft ?? currentText);
        commit({ ...config, [tab]: next });
      }
    } catch (e) {
      setError(String(e));
    }
  };
  const add = () => {
    if (tab === "prompt") return;
    const item =
      tab === "questions"
        ? {
            id: "custom-" + Date.now(),
            title: "Новый вопрос",
            section: "profile",
            type: "text",
            weight: 1,
          }
        : tab === "careers"
          ? {
              id: "custom-" + Date.now(),
              name: "Новая профессия",
              group: "Engineering",
              description: "Описание",
              requirements: { programming: 50 },
              interests: ["programming"],
              transition: "Переход",
              limitations: "Ограничения",
            }
          : {
              name: "Новый работодатель",
              area: "IT",
              url: "https://example.com",
              date: "",
              note: "",
            };
    if (commit({ ...config, [tab]: [...items, item] })) setIndex(items.length);
  };
  const remove = () => {
    if (tab === "prompt") return;
    if (commit({ ...config, [tab]: items.filter((_, i) => i !== index) }))
      setIndex(Math.max(0, index - 1));
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ЭКСПЕРТНАЯ БАЗА</span>
          <h1>Конструктор диагностики</h1>
          <p>
            Редактируйте вопросы, правила, профессии, источники и шаблон
            запроса.
          </p>
        </div>
        <button
          className="secondary"
          onClick={() =>
            download("proficard-config.json", JSON.stringify(config, null, 2))
          }
        >
          <Download size={16} /> Экспорт JSON
        </button>
      </div>
      <div className="toolbar">
        <button className="secondary" onClick={() => file.current?.click()}>
          <Upload size={16} /> Импорт JSON
        </button>
        <input
          ref={file}
          hidden
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              if (e.target.files?.[0])
                commit(await readFile(e.target.files[0]));
            } catch (err) {
              setError(String(err));
            }
            e.target.value = "";
          }}
        />
        <button
          className="secondary"
          disabled={!past.length}
          onClick={() => {
            setFuture((f) => [config, ...f]);
            setConfig(past[past.length - 1]);
            setPast((p) => p.slice(0, -1));
            setDraft(null);
          }}
        >
          <Undo2 size={16} /> Отмена
        </button>
        <button
          className="secondary"
          disabled={!future.length}
          onClick={() => {
            setPast((p) => [...p, config]);
            setConfig(future[0]);
            setFuture((f) => f.slice(1));
            setDraft(null);
          }}
        >
          <Redo2 size={16} /> Повтор
        </button>
        <button
          className="secondary"
          onClick={() => {
            if (confirm("Восстановить стандартную конфигурацию?"))
              commit(defaultConfig);
          }}
        >
          Сбросить базу
        </button>
      </div>
      <div className="card">
        <h3>Вес рекомендации</h3>
        <div className="fields">
          <label>
            Интерес к профессии —{" "}
            {Math.round((config.scoring?.interestWeight ?? 0.6) * 100)}%
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((config.scoring?.interestWeight ?? 0.6) * 100)}
              onChange={(e) => {
                const weight = Number(e.target.value) / 100;
                commit({
                  ...config,
                  scoring: {
                    interestWeight: weight,
                    readinessWeight: 1 - weight,
                  },
                });
              }}
            />
          </label>
          <p className="muted small">
            Готовность по проверенным навыкам —{" "}
            {Math.round((config.scoring?.readinessWeight ?? 0.4) * 100)}%. При
            низком покрытии матрицы её вклад уменьшается.
          </p>
        </div>
      </div>
      <div className="tabs builder-tabs">
        {(["questions", "careers", "market", "prompt"] as const).map((t, i) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => {
              setTab(t);
              setIndex(0);
              setDraft(null);
              setPreview(false);
            }}
          >
            {["Вопросы", "Профессии", "Рынок", "Промпт"][i]}
          </button>
        ))}
      </div>
      <div className="builder-layout">
        {tab !== "prompt" && (
          <aside className="card builder-list">
            <button className="secondary full" onClick={add}>
              <Plus size={16} /> Добавить
            </button>
            {items.map((item, i) => (
              <button
                key={i}
                className={i === index ? "active" : ""}
                onClick={() => {
                  setIndex(i);
                  setDraft(null);
                  setPreview(false);
                }}
              >
                {"title" in item ? item.title : item.name}
              </button>
            ))}
          </aside>
        )}
        <div className="card editor">
          <div className="spread">
            <h3>
              {tab === "prompt" ? "Шаблон промпта" : "Редактирование записи"}
            </h3>
            {tab !== "prompt" && (
              <button className="secondary" onClick={remove}>
                <Trash2 size={16} /> Удалить
              </button>
            )}
          </div>
          {questionDraft && (
            <div className="fields">
              <label>
                Текст вопроса
                <input
                  value={questionDraft.title}
                  onChange={(e) => setField("title", e.target.value)}
                />
              </label>
              <label>
                Тип
                <select
                  value={questionDraft.type}
                  onChange={(e) => setField("type", e.target.value)}
                >
                  {[
                    "text",
                    "number",
                    "choice",
                    "multi",
                    "range",
                    "rank",
                    "week",
                    "code",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Раздел
                <select
                  value={questionDraft.section}
                  onChange={(e) => setField("section", e.target.value)}
                >
                  {[
                    "profile",
                    "interest",
                    "assessment",
                    "experience",
                    "self",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Компетенция
                <select
                  value={questionDraft.skill ?? ""}
                  onChange={(e) =>
                    setField("skill", e.target.value || undefined)
                  }
                >
                  <option value="">Без компетенции</option>
                  {Object.entries(skills).map(([id, title]) => (
                    <option key={id} value={id}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Вес
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  max={10}
                  value={questionDraft.weight}
                  onChange={(e) => setField("weight", Number(e.target.value))}
                />
              </label>
              {["choice", "multi", "rank"].includes(questionDraft.type) && (
                <label>
                  Варианты (по одному на строку)
                  <textarea
                    value={questionDraft.options?.join("\n") ?? ""}
                    onChange={(e) =>
                      setField("options", e.target.value.split("\n"))
                    }
                  />
                </label>
              )}
              {questionDraft.section === "assessment" && (
                <label>
                  Правильный ответ (для ранжирования — строки по порядку)
                  <textarea
                    value={
                      Array.isArray(questionDraft.correct)
                        ? questionDraft.correct.join("\n")
                        : (questionDraft.correct ?? "")
                    }
                    onChange={(e) =>
                      setField(
                        "correct",
                        ["rank", "multi"].includes(questionDraft.type)
                          ? e.target.value.split("\n")
                          : e.target.value,
                      )
                    }
                  />
                </label>
              )}
              <label>
                Условие показа — вопрос
                <select
                  value={questionDraft.dependsOn?.id ?? ""}
                  onChange={(e) =>
                    setField(
                      "dependsOn",
                      e.target.value
                        ? { id: e.target.value, value: "" }
                        : undefined,
                    )
                  }
                >
                  <option value="">Без условия</option>
                  {config.questions
                    .filter((q) => q.id !== questionDraft.id)
                    .map((q) => (
                      <option value={q.id} key={q.id}>
                        {q.title}
                      </option>
                    ))}
                </select>
              </label>
              {questionDraft.dependsOn && (
                <label>
                  Условие — ответ
                  <input
                    value={questionDraft.dependsOn.value}
                    onChange={(e) =>
                      setField("dependsOn", {
                        ...questionDraft.dependsOn,
                        value: e.target.value,
                      })
                    }
                  />
                </label>
              )}
              <button
                className="secondary"
                onClick={() => {
                  setPreview(!preview);
                  setPreviewAnswer(undefined);
                }}
              >
                {preview ? "Скрыть" : "Предпросмотр"}
              </button>
              {preview &&
                (questionSchema.safeParse(questionDraft).success ? (
                  <QuestionInput
                    q={questionDraft}
                    value={previewAnswer}
                    onChange={setPreviewAnswer}
                  />
                ) : (
                  <p className="error">Проверьте конфигурацию вопроса.</p>
                ))}
            </div>
          )}
          <details open={tab !== "questions"}>
            <summary>JSON конфигурации</summary>
            <textarea
              aria-label="Редактор конфигурации"
              spellCheck={false}
              value={draft ?? currentText}
              onChange={(e) => setDraft(e.target.value)}
              rows={18}
            />
          </details>
          <div className="actions">
            <button className="primary" onClick={apply}>
              Сохранить изменения
            </button>
          </div>
          {error && (
            <pre className="error" role="alert">
              {error}
            </pre>
          )}
          {tab === "questions" && (
            <details>
              <summary>Порядок вопросов (Drag & Drop)</summary>
              <Ranking
                items={config.questions.map((q) => q.id)}
                onChange={(ids) =>
                  commit({
                    ...config,
                    questions: ids.map(
                      (id) => config.questions.find((q) => q.id === id)!,
                    ),
                  })
                }
              />
            </details>
          )}
        </div>
      </div>
    </>
  );
}
