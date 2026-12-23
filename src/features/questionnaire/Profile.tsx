import { useState, useRef } from "react";
import { useStore } from "../../stores/useStore";
import { QuestionInput } from "./QuestionInput";
import { download, readFile } from "../../lib/files";
import { z } from "zod";
import { answerSchema } from "../../config/schema";
import { Download, Upload, Trash2 } from "lucide-react";
export function Profile() {
  const s = useStore(),
    [filter, setFilter] = useState("profile"),
    [status, setStatus] = useState("");
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ЛОКАЛЬНЫЕ ДАННЫЕ</span>
          <h1>Мой профиль</h1>
          <p>
            Редактируйте ответы в любое время. Результаты пересчитываются сразу.
          </p>
        </div>
      </div>
      <div className="toolbar">
        <button
          className="secondary"
          onClick={() =>
            download(
              "proficard-results.json",
              JSON.stringify(
                { answers: s.answers, history: s.history },
                null,
                2,
              ),
            )
          }
        >
          <Download size={16} /> Экспорт результатов
        </button>
        <button className="secondary" onClick={() => file.current?.click()}>
          <Upload size={16} /> Импорт
        </button>
        <input
          ref={file}
          hidden
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              if (e.target.files?.[0]) {
                const data = await readFile(e.target.files[0]);
                s.setAnswers(
                  z.record(z.string(), answerSchema).parse(data.answers),
                  z
                    .array(
                      z.object({
                        date: z.string(),
                        answers: z.record(z.string(), answerSchema),
                        mode: z.enum(["quick", "detailed", "deep", "skill"]),
                      }),
                    )
                    .optional()
                    .parse(data.history),
                );
                setStatus("Импортировано");
              }
            } catch (err) {
              setStatus(String(err));
            }
            e.target.value = "";
          }}
        />
        <button
          className="secondary danger"
          onClick={() => {
            if (
              confirm(
                "Удалить все ответы, историю и пользовательские настройки?",
              )
            )
              s.clear();
          }}
        >
          <Trash2 size={16} /> Удалить данные
        </button>
        <span role="status">{status}</span>
      </div>
      <div className="tabs">
        {["profile", "interest", "self", "assessment"].map((x, i) => (
          <button
            key={x}
            className={filter === x ? "active" : ""}
            onClick={() => setFilter(x)}
          >
            {["Профиль", "Интересы", "Самооценка", "Задания"][i]}
          </button>
        ))}
      </div>
      <div className="profile-grid">
        {s.config.questions
          .filter((q) => q.section === filter)
          .map((q) => (
            <section className="card" key={q.id}>
              <h3>{q.title}</h3>
              <QuestionInput
                q={q}
                value={s.answers[q.id]}
                onChange={(v) => s.setAnswer(q.id, v)}
                dark={s.theme === "dark"}
              />
              <button
                className="text-button"
                onClick={() => s.setAnswer(q.id, "")}
              >
                Очистить ответ
              </button>
            </section>
          ))}
      </div>
    </>
  );
}
