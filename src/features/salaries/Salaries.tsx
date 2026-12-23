import { useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LineChart, Line, Legend, ScatterChart, Scatter } from "recharts";
import { download } from "../../lib/files";
import snapshot from "./marketSnapshot.json";
import { useStore } from "../../stores/useStore";
import { estimatedMonthlyNet } from "./tax";

const rub = (value: number | null) => value === null ? "—" : Math.round(value).toLocaleString("ru-RU") + " ₽";
const grades = [...new Set(snapshot.roleGrades.map(row => row.grade ?? ""))].sort();
const gradeName = (grade: string) => grade.replace(/^\d+\. /, "");
const companies = [...new Set(snapshot.companies.map(row => row.company))].sort((a,b) => a.localeCompare(b, "ru"));
const professions = snapshot.roles.map(row => row.profession).sort();
const axisRub = (value: number) => Math.round(value / 1000) + " тыс.";
type Metric = "salary" | "total" | "bonus";
const labels: Record<Metric, string> = { salary: "Месячный оклад", total: "Доход с бонусами в месяц", bonus: "Годовой бонус" };
function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
export function Salaries() {
  const target = useStore(s => s.answers.targetIncome);
  const [tab, setTab] = useState<"roles" | "companies" | "experience">("roles");
  const [grade, setGrade] = useState("");
  const [profession, setProfession] = useState("");
  const [company, setCompany] = useState("");
  const [metric, setMetric] = useState<Metric>("total");
  const [search, setSearch] = useState("");
  const [minimum, setMinimum] = useState(1);
  const [limit, setLimit] = useState(15);
  const roleRows = (grade ? snapshot.roleGrades.filter(row => row.grade === grade) : snapshot.roles)
    .filter(row => (!profession || row.profession === profession) && row.count >= minimum)
    .sort((a,b) => (b[metric] ?? -1) - (a[metric] ?? -1));
  const companyRows = snapshot.companies.filter(row => (!grade || row.grade === grade) && (!company || row.company === company) && row.company.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
    .sort((a,b) => b.total - a.total);
  const points = snapshot.experience.filter(row => (!grade || row.grade === grade) && (!company || row.company === company));
  const experienceRows = [...new Set(points.map(row => row.years))].sort((a,b) => a-b).map(years => {
    const values = points.filter(row => row.years === years).map(row => row.total);
    return { years, count:values.length, median:median(values), min:Math.min(...values), max:Math.max(...values) };
  });
  const total = snapshot.roles.reduce((sum,row) => sum + row.count, 0);

  return <section className="salary-page">
    <div className="salary-intro"><h1>Сколько платят в IT?</h1><p>Интерактивная статистика окладов, бонусов, профессий и работодателей на основе выгрузки DataLens.</p></div>
    <div className="salary-summary">
      {snapshot.overview.map(metric => <article key={metric.label}><h2>{metric.label}</h2><strong>{rub(metric.market)}</strong><span>Рынок без Яндекса</span><div className="salary-comparison"><span>Яндекс</span><b>{rub(metric.yandex)}</b></div></article>)}
    </div>
    <p className="muted small">Суммы Gross, до налогов. Снимок от 23.12.2026: {total.toLocaleString("ru-RU")} записей, {professions.length} профессий, {companies.length} названий компаний и групп. Дата сбора анкет не указана. Малые выборки могут существенно искажать сравнение.</p>
    <div className="salary-tabs" role="group" aria-label="Раздел статистики">
      {([["roles","Профессии и грейды"],["companies","Компании"],["experience","Опыт"]] as const).map(([id,label]) => <button key={id} aria-pressed={tab===id} className={tab===id?"selected":""} onClick={() => {setTab(id);setLimit(15);}}>{label}</button>)}
    </div>
    <section className="salary-analysis">
      <div className="salary-filters">
        <label>Грейд<select aria-label="Грейд" value={grade} onChange={e=>{setGrade(e.target.value);setLimit(15);}}><option value="">Все грейды</option>{grades.map(g=><option key={g} value={g}>{gradeName(g)}</option>)}</select></label>
        {tab==="roles" ? <>
          <label>Профессия<select aria-label="Профессия" value={profession} onChange={e=>{setProfession(e.target.value);setLimit(15);}}><option value="">Все профессии</option>{professions.map(p=><option key={p}>{p}</option>)}</select></label>
          <label>Показатель<select aria-label="Показатель" value={metric} onChange={e=>setMetric(e.target.value as Metric)}>{Object.entries(labels).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
          <label>Минимум записей<select aria-label="Минимум записей" value={minimum} onChange={e=>setMinimum(Number(e.target.value))}><option value={1}>От 1</option><option value={5}>От 5</option><option value={10}>От 10</option><option value={30}>От 30</option></select></label>
        </> : <label>Компания<select aria-label="Компания" value={company} onChange={e=>{setCompany(e.target.value);setLimit(15);}}><option value="">Все компании</option>{companies.map(c=><option key={c}>{c}</option>)}</select></label>}
        {tab==="companies" && <label>Поиск компании<input value={search} onChange={e=>{setSearch(e.target.value);setLimit(15);}} placeholder="Название компании…" /></label>}
      </div>
      {tab==="roles" && <>
        <h2>{labels[metric]} — медиана</h2>
        {roleRows.length ? <>
          <div className="market-chart" style={{height:Math.max(210,Math.min(roleRows.length,12)*37+52)}}>
            <ResponsiveContainer width="100%" height="100%"><BarChart data={roleRows.slice(0,12)} layout="vertical" margin={{right:16,left:4}}><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" tickFormatter={axisRub}/><YAxis type="category" dataKey="profession" width={115} tick={{fontSize:10}}/><Tooltip formatter={(v)=>rub(Number(v))}/><Bar dataKey={metric} name={labels[metric]} fill="#6255d9" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer>
          </div>
          {profession && roleRows.length === 1 && typeof target === "number" && target > 0 && roleRows[0].salary !== null && <div className="salary-goal">
            <h3>Сравнение с вашей целью</h3>
            <p>Оценка медианного оклада на руки: <strong>{rub(estimatedMonthlyNet(roleRows[0].salary))}</strong>. Ваша цель: <strong>{rub(target)}</strong> в месяц.</p>
            <p className="muted small">Расчёт по обычной шкале НДФЛ 2026 для налогового резидента России, без вычетов, иных доходов и особых ставок. Среднее за год. <a href="https://www.nalog.gov.ru/rn64/news/activities_fts/16639359/" target="_blank" rel="noreferrer">ФНС России</a>.</p>
          </div>}
          <div className="market-table-wrap" tabIndex={0} role="region" aria-label="Таблица медиан по профессиям"><table className="market-table"><thead><tr><th>Профессия</th><th>Оклад / мес.</th><th>С бонусами / мес.</th><th>Бонус / год</th><th>Анкеты</th></tr></thead><tbody>{roleRows.slice(0,limit).map(r=><tr key={r.profession}><th scope="row">{r.profession}</th><td>{rub(r.salary)}</td><td>{rub(r.total)}</td><td>{rub(r.bonus)}</td><td>{r.count}</td></tr>)}</tbody></table></div>
          {roleRows.length>limit && <button className="secondary" onClick={()=>setLimit(n=>n+15)}>Показать ещё ({roleRows.length-limit})</button>}
        </> : <p>Нет данных для выбранных фильтров.</p>}
      </>}
      {tab==="companies" && <>
        <h2>Медианный доход с бонусами</h2><p className="muted small">Каждая строка — отдельная компания или группа (как в DataLens) и грейд. Источник не предоставил количество анкет для этого среза.</p>
        {companyRows.length ? <>
          <div className="market-chart" style={{height:Math.max(180,Math.min(companyRows.length,12)*36+50)}}><ResponsiveContainer width="100%" height="100%"><BarChart data={companyRows.slice(0,12).map(r=>({...r,label:r.company+" · "+gradeName(r.grade)}))} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" tickFormatter={axisRub}/><YAxis dataKey="label" type="category" width={125} tick={{fontSize:10}}/><Tooltip formatter={v=>rub(Number(v))}/><Bar dataKey="total" name="Доход / мес." fill="#6255d9" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div>
          <div className="market-table-wrap" tabIndex={0} role="region" aria-label="Сравнение компаний"><table className="market-table"><thead><tr><th>Компания</th><th>Грейд</th><th>Доход / мес.</th></tr></thead><tbody>{companyRows.slice(0,limit).map(r=><tr key={r.company+r.grade}><th scope="row">{r.company}</th><td>{gradeName(r.grade)}</td><td>{rub(r.total)}</td></tr>)}</tbody></table></div>
          {companyRows.length>limit && <button className="secondary" onClick={()=>setLimit(n=>n+15)}>Показать ещё ({companyRows.length-limit})</button>}
        </> : <p>Нет данных для выбранных фильтров.</p>}
      </>}
      {tab==="experience" && <>
        <h2>Доход в зависимости от опыта</h2><p className="muted small">{points.length} точек в выбранной группе. Медиана и диапазон рассчитаны по доступным точкам, без восстановления отсутствующих значений.</p>
        {points.length ? <>
          <div className="market-chart experience-chart"><ResponsiveContainer width="100%" height="100%"><ScatterChart><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" dataKey="years" name="Опыт" unit=" лет"/><YAxis type="number" dataKey="total" name="Доход" tickFormatter={axisRub}/><Tooltip formatter={(v,name)=>name==="Доход"?rub(Number(v)):v+" лет"}/><Scatter name="Записи" data={points} fill="#6255d9" fillOpacity={.45} isAnimationActive={false}/></ScatterChart></ResponsiveContainer></div>
          <h3>Медиана и диапазон по годам</h3>
          <div className="market-chart experience-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={experienceRows}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="years" tickFormatter={v=>v+" г."}/><YAxis tickFormatter={axisRub}/><Tooltip formatter={v=>rub(Number(v))}/><Legend/><Line dataKey="median" name="Медиана" stroke="#6255d9" strokeWidth={3}/><Line dataKey="min" name="Минимум" stroke="#16866a" strokeDasharray="4 4"/><Line dataKey="max" name="Максимум" stroke="#cc7550" strokeDasharray="4 4"/></LineChart></ResponsiveContainer></div>
          <div className="market-table-wrap" tabIndex={0} role="region" aria-label="Доход по годам опыта"><table className="market-table"><thead><tr><th>Опыт, лет</th><th>Медиана / мес.</th><th>Минимум</th><th>Максимум</th><th>Точек</th></tr></thead><tbody>{experienceRows.map(r=><tr key={r.years}><th scope="row">{r.years}</th><td>{rub(r.median)}</td><td>{rub(r.min)}</td><td>{rub(r.max)}</td><td>{r.count}</td></tr>)}</tbody></table></div>
        </> : <p>Нет точек для выбранных фильтров.</p>}
      </>}
    </section>
    <details className="card"><summary>Источник и полнота данных</summary><p>Выгружены все доступные строки сводок: {snapshot.roles.length} профессий, {snapshot.roleGrades.length} сочетаний профессии и грейда, {snapshot.companies.length} сочетаний компании и грейда. График опыта содержит {snapshot.experience.length} точек из {total} записей сводки. Исходные анкеты целиком и связь профессии с компанией в выгрузке не доступны. Цели Proficard указываются на руки; при выборе профессии сравнение использует оценку чистого оклада по шкале НДФЛ.</p><div className="toolbar"><button className="secondary" onClick={()=>download("proficard-market-2026-12-23.json",JSON.stringify(snapshot,null,2))}><Download size={16}/> Скачать данные JSON</button><a className="secondary" href={snapshot.source} target="_blank" rel="noreferrer">DataLens <ArrowUpRight size={16}/></a></div><p className="muted small">Автор: <a href="https://t.me/get_rejected" target="_blank" rel="noreferrer">{snapshot.author}</a>.</p></details>
  </section>;
}
