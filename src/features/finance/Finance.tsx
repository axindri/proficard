import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useStore } from "../../stores/useStore";
import { rub, futureIncome, scenarios } from "./calculator";
export function Finance() {
  const { answers, setAnswer } = useStore();
  const target =
      typeof answers.targetIncome === "number" ? answers.targetIncome : 0,
    years = typeof answers.horizon === "number" ? answers.horizon : 3,
    rate = typeof answers.inflation === "number" ? answers.inflation : 10;
  const fields = [
    ["currentIncome", "Текущий доход на руки, ₽", 0, 100000000],
    ["targetIncome", "Целевой доход в сегодняшних деньгах, ₽", 0, 100000000],
    ["horizon", "Горизонт, лет", 1, 5],
    ["inflation", "Инфляционный сценарий, %", 0, 100],
    ["incomeRiskTolerance", "Допустимое снижение дохода, %", 0, 100],
    ["additionalIncome", "Дополнительный доход, ₽", 0, 100000000],
  ] as const;
  const chart = Array.from({ length: years + 1 }, (_, year) => ({
    year,
    real: target,
    nominal: futureIncome(target, rate, year),
  }));
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Стоимость цели</h1>
          <p>Сценарии покупательной способности и номинального дохода.</p>
        </div>
      </div>
      <div className="two-grid">
        <section className="card">
          <h3>Ваши параметры</h3>
          <div className="fields">
            {fields.map(([id, label, min, max]) => (
              <label key={id}>
                {label}
                <input
                  type="number"
                  min={min}
                  max={max}
                  value={
                    typeof answers[id] === "number"
                      ? answers[id]
                      : id === "horizon"
                        ? years
                        : id === "inflation"
                          ? rate
                          : ""
                  }
                  onChange={(e) =>
                    setAnswer(
                      id,
                      e.target.value === ""
                        ? ""
                        : Math.min(max, Math.max(min, Number(e.target.value))),
                    )
                  }
                />
              </label>
            ))}
          </div>
        </section>
        <section className="card finance-result">
          <span className="eyebrow">ЦЕЛЕВОЙ НОМИНАЛЬНЫЙ ДОХОД</span>
          {typeof answers.targetIncome !== "number" || target <= 0 ? <div className="locked-section"><h2>Укажите целевой доход</h2><p>График и сценарии появятся после заполнения цели.</p></div> : <>
          <h2>{rub(futureIncome(target, rate, years))}</h2>
          <p>
            В месяц через {years} г. при инфляции {rate}%.
          </p>
          <p>Сегодняшняя покупательная способность: {rub(target)}</p>
          {typeof answers.currentIncome === "number" &&
            typeof answers.incomeRiskTolerance === "number" && (
              <p>
                Минимальный доход на переходе:{" "}
                {rub(
                  answers.currentIncome *
                    (1 - answers.incomeRiskTolerance / 100),
                )}
              </p>
            )}
          {typeof answers.additionalIncome === "number" && (
            <p>Дополнительный доход: {rub(answers.additionalIncome)}</p>
          )}
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis tickFormatter={(n) => Math.round(n / 1000) + "к"} />
                <Tooltip formatter={(v) => rub(Number(v))} />
                <Line
                  type="monotone"
                  dataKey="nominal"
                  name="Номинальный"
                  stroke="#367e67"
                  strokeWidth={3}
                />
                <Line
                  dataKey="real"
                  name="В сегодняшних деньгах"
                  stroke="#9c9c98"
                  strokeDasharray="5 5"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="small muted">
            Сценарный расчёт, не прогноз инфляции или зарплаты.
          </p>
          </>}
        </section>
      </div>
      {target > 0 && <div className="stat-grid">
        {scenarios.map((i) => (
          <div className="card stat" key={i}>
            <span>{i}% в год</span>
            <strong className="stat-label">
              {rub(futureIncome(target, i, years))}
            </strong>
            <small>через {years} г.</small>
          </div>
        ))}
      </div>}
    </>
  );
}
