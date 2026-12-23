import { useState } from "react";
import { ArrowUpRight, ChartNoAxesCombined } from "lucide-react";
import { useStore } from "../../stores/useStore";

const source = "https://datalens.yandex/vm69hzdtvt5ef";
const metrics = [
  { label: "Средний месячный оклад", yandex: 350630, market: 316243 },
  { label: "Средний годовой бонус", yandex: 752834, market: 749640 },
  { label: "Средняя зарплата с бонусами", yandex: 399801, market: 346944 },
];
const rub = (value: number) => value.toLocaleString("ru-RU") + " ₽";

export function Salaries() {
  const theme = useStore(s => s.theme);
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="salary-page">
      <div className="salary-intro">
        <span className="eyebrow">Рынок IT / Россия</span>
        <h1>Сколько платят в IT?</h1>
        <p>Сравните доходы по профессиям, грейдам, компаниям и опыту.</p>
      </div>
      <div className="salary-summary">
        {metrics.map(metric => (
          <article key={metric.label}>
            <h2>{metric.label}</h2>
            <strong>{rub(metric.market)}</strong>
            <span>Рынок без Яндекса</span>
            <div className="salary-comparison"><span>Яндекс</span><b>{rub(metric.yandex)}</b></div>
          </article>
        ))}
      </div>
      <p className="muted small">Снимок без фильтров от 23.12.2026. Суммы из источника, оклады Gross (до налогов). Выборка анкет, дата сбора не указана. Для финансовых целей используйте доход на руки.</p>
      <div className="salary-live">
        <ChartNoAxesCombined size={32} />
        <h2>Изучите данные по своей специальности</h2>
        <p>Полный дашборд включает фильтры профессий и грейдов, сравнение работодателей, рейтинг компаний и распределение доходов по опыту.</p>
        <div className="toolbar">
          <button className="primary" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? "Свернуть дашборд" : "Показать все данные"}</button>
          <a className="secondary" href={source} target="_blank" rel="noreferrer">Открыть DataLens <ArrowUpRight size={16}/></a>
        </div>
        <small>Для просмотра полного дашборда нужен интернет. Ответы Proficard ему не передаются.</small>
      </div>
      {expanded && <iframe className="salary-frame" title="Дашборд рынка зарплат IT — DataLens" src={source + "?_embedded=1&_theme=" + theme} referrerPolicy="no-referrer" />}
      <p className="muted small">Источник: <a href={source} target="_blank" rel="noreferrer">DataLens — Дашборд рынка зарплат IT</a>, автор <a href="https://t.me/get_rejected" target="_blank" rel="noreferrer">Get Rejected / @ART16WS</a>.</p>
    </section>
  );
}
