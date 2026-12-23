import { useState } from "react";
import { Copy, Download, ExternalLink, ShieldCheck } from "lucide-react";
import { useStore } from "../../stores/useStore";
import { generate } from "./generate";
import { download } from "../../lib/files";
export function Prompt() {
  const { config, answers } = useStore();
  const [detail, setDetail] = useState(false),
    [finance, setFinance] = useState(false),
    [personal, setPersonal] = useState(false),
    [draft, setDraft] = useState<{ base: string; text: string } | null>(null),
    [status, setStatus] = useState("");
  const result = generate(config, answers, detail, finance, personal),
    prompt = draft?.base === result.prompt ? draft.text : result.prompt;
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Скопировано в буфер обмена");
    } catch {
      setStatus("Копирование недоступно. Выделите текст в поле.");
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Промпт для ChatGPT</h1>
          <p>
            Скопируйте готовый контекст, чтобы получить независимый анализ и
            Roadmap.
          </p>
        </div>

      </div>
      <div className="prompt-layout">
        <aside className="card">
          <h2>1. Настройте запрос</h2>
          <label className="toggle-label">
            <input
              type="radio"
              checked={!detail}
              onChange={() => setDetail(false)}
            />{" "}
            Компактный
          </label>
          <label className="toggle-label">
            <input
              type="radio"
              checked={detail}
              onChange={() => setDetail(true)}
            />{" "}
            Подробный
          </label>
          <hr />
          <h3>Конфиденциальность</h3>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={finance}
              onChange={(e) => setFinance(e.target.checked)}
            />{" "}
            Исключить финансы
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={personal}
              onChange={(e) => setPersonal(e.target.checked)}
            />{" "}
            Исключить личные ограничения
          </label>
          <div className="hint">
            <ShieldCheck size={19} /> Данные остаются в браузере. Перед
            отправкой проверьте текст.
          </div>
          <button className="secondary full" onClick={() => copy(result.brief)}>
            <Copy size={16} /> Копировать краткий профиль
          </button>
        </aside>
        <section className="card prompt-editor">
          <div className="spread">
            <h2>2. Проверьте и скопируйте</h2>
            <span className="pill">
              {prompt.length.toLocaleString("ru-RU")} символов
            </span>
          </div>
          <textarea
            aria-label="Редактируемый промпт"
            value={prompt}
            onChange={(e) =>
              setDraft({ base: result.prompt, text: e.target.value })
            }
          />
          <div className="actions">
            <button className="primary" onClick={() => copy(prompt)}>
              <Copy size={16} /> Скопировать промпт
            </button>
            <button
              className="secondary"
              onClick={() =>
                download("proficard-prompt.md", prompt, "text/markdown")
              }
            >
              <Download size={16} /> Markdown
            </button>
            <button
              className="secondary"
              onClick={() =>
                download("proficard-prompt.txt", prompt, "text/plain")
              }
            >
              TXT
            </button>
            <button
              className="secondary"
              onClick={() => download("proficard-profile.json", result.brief)}
            >
              JSON
            </button>
          </div>
          <p role="status" className="muted small">
            {status}
          </p>
        </section>
      </div>
      <section className="guided-next">
        <div><h2>3. Получите карьерную стратегию</h2><p>Вставьте скопированный запрос в ChatGPT.</p></div>
        <a
          className="primary"
          href="https://chatgpt.com"
          target="_blank"
          rel="noreferrer"
        >
          Открыть ChatGPT <ExternalLink size={16} />
        </a>
      </section>
    </>
  );
}
