import { useState } from "react";
import { ExternalLink, Search, ArrowRight } from "lucide-react";
import { useStore } from "../../stores/useStore";
import { score } from "../assessment/engine";
export function Careers() {
  const { config, answers } = useStore(),
    [search, setSearch] = useState(""),
    [group, setGroup] = useState("Все"),
    [selected, setSelected] = useState<string[]>([]);
  const r = score(config, answers),
    groups = ["Все", ...new Set(config.careers.map((c) => c.group))];
  const filtered = r.matches.filter(
    (c) =>
      (group === "Все" || group === c.group) &&
      c.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">КАРЬЕРНАЯ КАРТА</span>
          <h1>Исследуйте направления</h1>
          <p>
            {config.careers.length} профессий от инженерии до
            предпринимательства.
          </p>
        </div>
      </div>
      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            aria-label="Поиск профессий"
            placeholder="Найти профессию"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs">
          {groups.map((g) => (
            <button
              className={group === g ? "active" : ""}
              key={g}
              onClick={() => setGroup(g)}
            >
              {g}
            </button>
          ))}
        </div>
      </div>
      {selected.length > 0 && (
        <div className="card">
          <h3>Сравнение ({selected.length}/3)</h3>
          <div className="compare">
            {r.matches
              .filter((c) => selected.includes(c.id))
              .map((c) => (
                <div key={c.id}>
                  <strong>{c.name}</strong>
                  <p>{c.description}</p>
                  <p>
                    Интерес {c.interest ?? "—"} · готовность{" "}
                    {c.readiness ?? "—"}
                  </p>
                  {c.requirements.map((x) => (
                    <div className="spread small" key={x.metric.skill}>
                      <span>{x.metric.label}</span>
                      <span>
                        {x.metric.score ?? "—"} / {x.target}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
          </div>
        </div>
      )}
      <div className="career-grid">
        {filtered.map((c) => (
          <article className="card career-card" key={c.id}>
            <div className="spread">
              <span className="pill">{c.group}</span>
              <label className="small">
                <input
                  type="checkbox"
                  checked={selected.includes(c.id)}
                  disabled={!selected.includes(c.id) && selected.length >= 3}
                  onChange={() =>
                    setSelected((s) =>
                      s.includes(c.id)
                        ? s.filter((x) => x !== c.id)
                        : [...s, c.id],
                    )
                  }
                />{" "}
                Сравнить
              </label>
            </div>
            <h3>{c.name}</h3>
            <p>{c.description}</p>
            <div className="career-scores">
              <div>
                <small>Интерес</small>
                <strong>{c.interest ?? "—"}</strong>
              </div>
              <div>
                <small>Готовность</small>
                <strong>{c.readiness ?? "—"}</strong>
              </div>
              <div>
                <small>Разрыв</small>
                <strong>{c.gap ?? "—"}</strong>
              </div>
            </div>
            <details>
              <summary>Компетенции и переход</summary>
              {c.requirements.map((x) => (
                <div className="spread small" key={x.metric.skill}>
                  <span>{x.metric.label}</span>
                  <strong>
                    {x.metric.score ?? "—"} / {x.target}
                  </strong>
                </div>
              ))}
              <p>
                <ArrowRight size={14} /> {c.transition}
              </p>
              <p className="muted">{c.limitations}</p>
            </details>
          </article>
        ))}
      </div>
      <section className="card">
        <h3>Рынок и работодатели</h3>
        <p className="muted">
          Справочные карьерные страницы. Данных о зарплатах и текущих вакансиях
          в каталоге нет.
        </p>
        {config.market.map((m) => (
          <div className="match" key={m.name}>
            <div>
              <strong>{m.name}</strong>
              <p>
                {m.area} · {m.note}
              </p>
              <small>{m.date}</small>
            </div>
            <a
              className="secondary"
              href={m.url}
              target="_blank"
              rel="noreferrer"
            >
              Карьера <ExternalLink size={14} />
            </a>
          </div>
        ))}
      </section>
    </>
  );
}
