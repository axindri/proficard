import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  ArrowUpRight,
  Target,
  Zap,
  ChartNoAxesColumn,
  Compass,
  Printer,
} from "lucide-react";
import { useStore } from "../../stores/useStore";
import { ShareButton } from "./ShareButton";
import type { SharedData } from "./share";
import { score } from "../assessment/engine";
export function Dashboard({ go, shared }: { go: (page: string) => void; shared?: SharedData }) {
  const local = useStore();
  const { config, answers } = shared ?? local;
  const history = shared ? [] : local.history;
  const r = score(config, answers);
  const checked = r.metrics.filter((m) => m.score !== null);
  const matches = r.matches
    .filter((c) => c.readiness !== null || c.interest !== null)
    .slice(0, 5);
  const sorted = [...checked].sort((a, b) => b.score! - a.score!);
  const baseline = history[1] ?? history[0];
  const previous = baseline ? score(config, baseline.answers) : null;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">АНАЛИТИКА</span>
          <h1>Профессиональный профиль</h1>
          <p>Результаты диагностики и предварительные карьерные гипотезы.</p>
        </div>
        <div className="actions">{!shared && <ShareButton answers={answers} config={config}/>}<button className="secondary" onClick={() => window.print()}><Printer size={17}/> Печать</button></div>
      </div>
      <div className="stat-grid report-stats">
        <div className="card stat">
          <Target size={21} />
          <span>Проверено заданий</span>
          <strong>{r.attempted}</strong>
          <small>
            {checked.length} из {r.metrics.length} областей
          </small>
        </div>
        <div className="card stat">
          <ChartNoAxesColumn size={21} />
          <span>Заполнено ответов</span>
          <strong>{r.answered}</strong>
          <small>из {config.questions.length} вопросов банка</small>
        </div>
        <div className="card stat">
          <Zap size={21} />
          <span>Сильная сторона</span>
          <strong className="stat-label">
            {sorted[0]?.label ?? "Пока нет данных"}
          </strong>
          <small>
            {sorted[0]
              ? sorted[0].score + " / 100 по заданиям"
              : "Начните диагностику"}
          </small>
        </div>
        <div className="card stat">
          <Compass size={21} />
          <span>Карьерная гипотеза</span>
          <strong className="stat-label">{matches[0]?.name ?? "—"}</strong>
          <small>По интересам и проверенным знаниям</small>
        </div>
      </div>
      {!r.attempted && (
        <div className="card callout">
          <div>
            <h3>Добавьте данные для анализа</h3>
            <p>После ответов здесь появятся графики и профиль навыков.</p>
          </div>
          <button className="primary" onClick={() => go("home")}>
            Начать диагностику
          </button>
        </div>
      )}
      <details className="report-disclosure"><summary>Диаграммы компетенций и интересов</summary><div className="two-grid">
        <section className="card">
          <h3>Карта компетенций</h3>
          <p className="muted small">Только области с проверенными заданиями</p>
          {checked.length >= 3 ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={checked}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} />
                  <Radar
                    dataKey="score"
                    stroke="#367e67"
                    fill="#75bca1"
                    fillOpacity={0.35}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="empty muted">
              Для диаграммы нужны минимум три проверенные области.
            </p>
          )}
        </section>
        <section className="card">
          <h3>Профессиональные интересы</h3>
          <p className="muted small">Индивидуальные предпочтения</p>
          {r.metrics.some((m) => m.interest !== null) ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={r.metrics.filter((m) => m.interest !== null)}
                  layout="vertical"
                  margin={{ left: 38, right: 12 }}
                >
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={104}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="interest"
                    name="Интерес"
                    fill="#75bca1"
                    radius={5}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="empty muted">Интересы ещё не указаны.</p>
          )}
        </section>
      </div></details>
      <details className="report-disclosure"><summary>Матрица навыков и ошибки</summary><div className="card">
        <div className="spread">
          <div>
            <h3>Матрица навыков</h3>
            <p className="muted small">
              Проверка и самооценка · баллы условные
            </p>
          </div>
          {!shared && <button className="secondary" onClick={() => go("profile")}>Редактировать</button>}
        </div>
        <div className="matrix">
          {r.metrics.map((m) => (
            <div className="matrix-row" key={m.skill}>
              <span>{m.label}</span>
              <div className="bar-track">
                <i style={{ width: (m.score ?? 0) + "%" }} />
              </div>
              <strong>{m.score === null ? "—" : m.score + "%"}</strong>
              <span className="muted small">
                {m.attempted}/{m.total} заданий · самооценка {m.self ?? "—"}
                {m.self !== null && m.score !== null
                  ? " · Δ " + (m.self - m.score)
                  : ""}
              </span>
            </div>
          ))}
        </div>
        {checked.filter((m) => m.errors.length).length > 0 && (
          <details>
            <summary>Ошибки и пробелы</summary>
            {checked
              .filter((m) => m.errors.length)
              .map((m) => (
                <div key={m.skill}>
                  <h4>{m.label}</h4>
                  <ul>
                    {m.errors.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </div>
              ))}
          </details>
        )}
      </div></details>
      <section className="card">
        <h3>Сводка профессионального профиля</h3>
        <div className="two-grid">
          <div>
            <h4>Сильные стороны</h4>
            <p>
              {sorted
                .filter((m) => m.score! >= 75)
                .map((m) => m.label)
                .join(", ") || "Недостаточно подтверждений"}
            </p>
          </div>
          <div>
            <h4>Темы для проверки</h4>
            <p>
              {sorted
                .filter((m) => m.score! < 60)
                .map((m) => m.label)
                .join(", ") || "Нет выявленных слабых областей"}
            </p>
          </div>
          <div>
            <h4>Практический опыт</h4>
            <p>{String(answers.projects ?? "Не описан")}</p>
          </div>
          <div>
            <h4>Управленческий и бизнес-опыт</h4>
            <p>
              {String(answers.leadership ?? "Не указан")} ·{" "}
              {String(answers.entrepreneurship ?? "Не указан")}
            </p>
          </div>
        </div>
        <p className="small muted">
          Уровень: 0–59 — пробелы в проверенных темах, 60–74 — базовая
          ориентированность, 75–100 — уверенные ответы в выборке. Грейд требует
          оценки практического опыта.
        </p>
      </section>
      <section className="card">
        <div className="spread">
          <div>
            <h3>Карьерные гипотезы</h3>
            <p className="small muted">
              Интерес и готовность по проверенным данным. Разрыв учитывает
              только проверенные навыки.
            </p>
          </div>
          {!shared && <button className="secondary" onClick={() => go("careers")}>Все профессии <ArrowUpRight size={15}/></button>}
        </div>
        {matches.length ? (
          matches.map((c, i) => (
            <article className="match" key={c.id}>
              <span className="match-rank">{i + 1}</span>
              <div>
                <strong>{c.name}</strong>
                <p>{c.description}</p>
                <small>
                  {i < 3 ? "Основное направление" : "Альтернатива"} ·{" "}
                  {c.limitations}
                </small>
              </div>
              <div>
                <strong>
                  {c.interest ?? "—"} / {c.readiness ?? "—"}
                </strong>
                <small>интерес / навыки</small>
                <small>
                  Разрыв {c.gap ?? "—"} · покрытие{" "}
                  {Math.round(c.coverage * 100)}%
                </small>
                <small>
                  Переход{" "}
                  {c.gap === null
                    ? "не оценён"
                    : c.gap > 35
                      ? "сложный"
                      : c.gap > 15
                        ? "умеренный"
                        : "небольшой разрыв"}
                </small>
              </div>
            </article>
          ))
        ) : (
          <p className="muted">Недостаточно данных для гипотез.</p>
        )}
      </section>
      {!shared && <section className="card callout dark-callout">
        <div>
          <span className="eyebrow">СЛЕДУЮЩИЙ ШАГ</span>
          <h2>Продолжите анализ в ChatGPT</h2>
          <p>
            Персональный запрос с результатами, ограничениями и задачами для
            независимого анализа.
          </p>
        </div>
        <button className="primary" onClick={() => go("prompt")}>
          Открыть промпт <ArrowUpRight size={18} />
        </button>
      </section>}
      {!shared && <section className="card">
        <h3>История диагностики</h3>
        {previous && (
          <div>
            <p className="muted">
              Сравнение с {new Date(baseline.date).toLocaleDateString("ru-RU")}
            </p>
            {checked
              .filter(
                (m) =>
                  previous.metrics.find((x) => x.skill === m.skill)?.score !==
                  null,
              )
              .map((m) => {
                const old = previous.metrics.find((x) => x.skill === m.skill);
                return (
                  <div className="spread small" key={m.skill}>
                    <span>{m.label}</span>
                    <strong>
                      {old?.score ?? "—"} → {m.score}
                    </strong>
                  </div>
                );
              })}
          </div>
        )}
        {history.length ? (
          history.map((h, i) => (
            <div className="match" key={h.date + i}>
              <div>{new Date(h.date).toLocaleString("ru-RU")}</div>
              <span>{score(config, h.answers).attempted} заданий</span>
              <span>{score(config, h.answers).answered} ответов</span>
            </div>
          ))
        ) : (
          <p className="muted">Завершённые диагностики будут здесь.</p>
        )}
      </section>}
    </>
  );
}
