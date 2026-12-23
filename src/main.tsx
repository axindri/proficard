import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ClipboardList,
  Compass,
  Wallet,
  FileText,
  Settings2,
  UserRound,
  Sun,
  Moon,
  ArrowRight,
  ScanLine,
  ChartNoAxesCombined,
  PanelLeftClose,
  Menu,
  TrendingUp,
  Braces,
  Sparkles,
  LockKeyhole,
} from "lucide-react";
import { useStore } from "./stores/useStore";
const Questionnaire = lazy(() =>
  import("./features/questionnaire/Questionnaire").then((m) => ({
    default: m.Questionnaire,
  })),
);
const Dashboard = lazy(() =>
  import("./features/dashboard/Dashboard").then((m) => ({
    default: m.Dashboard,
  })),
);
const Careers = lazy(() =>
  import("./features/careers/Careers").then((m) => ({ default: m.Careers })),
);
const Salaries = lazy(() => import("./features/salaries/Salaries").then(m => ({ default: m.Salaries })));
const Finance = lazy(() =>
  import("./features/finance/Finance").then((m) => ({ default: m.Finance })),
);
const Prompt = lazy(() =>
  import("./features/prompt-generator/Prompt").then((m) => ({
    default: m.Prompt,
  })),
);
const Builder = lazy(() =>
  import("./features/builder/Builder").then((m) => ({ default: m.Builder })),
);
const SharedProfile = lazy(() => import("./features/dashboard/SharedProfile").then(m=>({default:m.SharedProfile})));
const Profile = lazy(() =>
  import("./features/questionnaire/Profile").then((m) => ({
    default: m.Profile,
  })),
);
import { skills, type Skill } from "./config/schema";
import { hasAnswer, type Mode } from "./features/assessment/engine";
import "./tailwind.css";
import "./style.css";
import { Button } from "./components/ui/button";
const nav = [
  ["home", "Старт", LayoutDashboard],
  ["quiz", "Диагностика", ClipboardList],
  ["dashboard", "Результаты", ChartNoAxesCombined],
  ["careers", "Карьерная карта", Compass],
  ["salaries", "Рынок зарплат", TrendingUp],
  ["finance", "Финансовые цели", Wallet],
  ["prompt", "Промпт для ChatGPT", FileText],
  ["profile", "Мой профиль", UserRound],
  ["builder", "Конструктор", Settings2],
] as const;
function Home({ go }: { go: (page: string) => void }) {
  const s = useStore();
  const [mode, setMode] = useState<Mode>("quick");
  const [focus, setFocus] = useState<Skill>("programming");
  const [choosing, setChoosing] = useState(false);
  const underway = s.sequence.length > 0 && !s.finished;
  const start = () => {
    if (underway && !confirm("Начать новую диагностику? Текущий прогресс будет сброшен.")) return;
    s.start(mode, focus);
    go("quiz");
  };
  return (
    <section className="start-page">
      <div className="start-content" key={String(choosing)}>
        
        {!choosing ? <>
          <h1>Поймите, куда двигаться дальше.</h1>
          <p className="start-lead">Разберитесь в своих навыках, интересах и карьерных возможностях. В конце получите профессиональный профиль и персональный запрос для ChatGPT.</p>
          <div className="start-actions">
            <Button className="primary" onClick={() => underway ? go("quiz") : setChoosing(true)}>{underway ? "Продолжить диагностику" : "Начать диагностику"} <ArrowRight size={20}/></Button>
            {s.finished && <button className="secondary" onClick={() => go("dashboard")}>Мои результаты</button>}
            {underway && <button className="text-button" onClick={() => setChoosing(true)}>Начать заново</button>}
          </div>
        </> : <>
          <button className="text-button" onClick={() => setChoosing(false)}>← Назад</button>
          <h1>Сколько времени у вас есть?</h1>
          <fieldset className="mode-list"><legend className="sr-only">Формат диагностики</legend>
            {([
              ["quick","Быстрая","26 вопросов · 15–20 мин"],
              ["detailed","Подробная","52 вопроса · 35–50 мин"],
              ["deep","Глубокая","До 100 вопросов · 60–90 мин"],
              ["skill","Одна компетенция","Выберите направление проверки"],
            ] as const).map(([id,title,description]) => <label key={id} className={mode===id?"mode-row selected":"mode-row"}><input type="radio" name="mode" checked={mode===id} onChange={()=>setMode(id)}/><span><strong>{title}</strong><small>{description}</small></span><ArrowRight size={18}/></label>)}
          </fieldset>
          {mode==="skill" && <select aria-label="Компетенция" value={focus} onChange={e=>setFocus(e.target.value as Skill)}>{Object.entries(skills).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select>}
          <Button className="primary" onClick={start}>Перейти к вопросам <ArrowRight size={20}/></Button>
        </>}
        
      </div>
      {!choosing && <div className="journey-gallery" aria-label="Что вы получите">
        {([
          [Braces, "Навыки", "Практическая проверка"],
          [Compass, "Интересы", "Работа, которая подходит"],
          [ScanLine, "Профиль", "Ваши сильные стороны"],
          [TrendingUp, "Рынок", "Зарплаты и компании"],
          [Sparkles, "Стратегия", "Персональный запрос"],
        ] as const).map(([Icon, title, label], i) => (
          <article className={"journey-tile tile-" + i} key={title}>
            <Icon size={36} strokeWidth={1.5}/>
            <div><strong>{title}</strong><small>{label}</small></div>
          </article>
        ))}
      </div>}
    </section>
  );
}
function App() {
  const s = useStore(),
    [page, setPage] = useState(() => location.hash.slice(1) || "home"),
    [mobile, setMobile] = useState(false),
    [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
  }, [s.theme]);
  useEffect(() => {
    const update = () => setPage(location.hash.slice(1) || "home");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const go = (p: string) => {
    location.hash = p;
    setPage(p);
    setMobile(false);
    window.scrollTo({ top: 0 });
  };
  const shared = page.startsWith("share/");
  const journey = ["home", "quiz", "dashboard", "careers", "salaries", "finance", "prompt"];
  const step = journey.indexOf(page);
  const answered = s.config.questions.filter(q => {
    const a = s.answers[q.id];
    return q.personal !== "finance" && hasAnswer(a) && (typeof a !== "string" || a.trim() !== "");
  });
  const evidence = answered.filter(q => q.section === "interest" || q.section === "assessment").length;
  const locks: Record<string, string | undefined> = {
    dashboard: answered.length < 3 || evidence < 1 ? "Ответьте хотя бы на 3 содержательных вопроса, включая интересы или практическое задание." : undefined,
    careers: answered.length < 3 || evidence < 2 ? "Нужны минимум 3 содержательных ответа, из них 2 об интересах или практических навыках." : undefined,
    prompt: answered.length < 3 || evidence < 1 ? "Для персонального запроса нужны минимум 3 содержательных ответа, включая интересы или практическое задание." : undefined,
  };
  const locked = locks[page];
  const next = step >= 2 && step < journey.length - 1 ? nav.find(n => n[0] === journey[step + 1]) : undefined;
  const previous = step > 1 ? nav.find(n => n[0] === journey[step - 1]) : undefined;
  return (
    <div className={"app " + (collapsed ? "collapsed" : "")}>
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Перейти к содержимому
      </a>
      <aside className={"sidebar " + (mobile ? "mobile-open" : "")}>
        <button className="brand" onClick={() => go("home")}>
          <span className="brand-icon">
            <ScanLine size={25} />
          </span>
          <span>
            proficard<span className="brand-dot">.</span>
            <small>Карьерная диагностика</small>
          </span>
        </button>
        <span className="nav-label">ВАШ МАРШРУТ</span>
        <nav aria-label="Основная навигация">
          {nav.map(([id, label, Icon], i) => (
            <div key={id}>
              {i === 7 && (
                <span className="nav-label second-label">НАСТРОЙКИ</span>
              )}
              <button
                title={locks[id] ?? label}
                aria-label={label}
                className={"nav-item " + (page === id ? "active" : "") + (locks[id] ? " nav-locked" : "")}
                onClick={() => go(id)}
                aria-current={page === id ? "page" : undefined}
              >
                {i < journey.length ? <span className="nav-number" aria-hidden="true">{i + 1}</span> : <Icon size={19} aria-hidden="true"/>}
                <span className="nav-text">{label}</span>{locks[id] && <LockKeyhole size={13} aria-label="Недостаточно данных"/>}
              </button>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <p className="privacy-note">Ответы хранятся на устройстве.</p>
        </div>
      </aside>
      {mobile && (
        <button
          className="overlay"
          aria-label="Закрыть меню"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button desktop-collapse"
              aria-label={collapsed ? "Развернуть меню" : "Свернуть меню"}
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeftClose size={20} />
            </button>
            <button
              className="icon-button mobile-menu"
              aria-label={mobile ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={22} />
            </button>
            {step >= 0 ? <div className="step-status" aria-label={`Шаг ${step + 1} из ${journey.length}`}>
              <strong>Шаг {step + 1} из {journey.length}</strong>
              <div className="step-segments" aria-hidden="true">{journey.map((id, i) => <i key={id} className={i === step ? "current" : ""}/>)}</div>
            </div> : <strong>{shared ? "Общий профиль" : "Настройки"}</strong>}
          </div>
          <div className="header-status">
            <button
              className="icon-button"
              aria-label="Переключить тему"
              onClick={s.themeToggle}
            >
              {s.theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>
          </div>
        </header>
        <main className={"main page-" + (shared ? "dashboard" : page)} id="main" tabIndex={-1}>
          <div className="page-transition" key={page}>
          <Suspense
            fallback={
              <div className="empty" role="status">
                Загрузка…
              </div>
            }
          >
            {shared ? <SharedProfile key={page} token={page.slice(6)} go={go}/> : locked ? (
              <section className="locked-section">
                <LockKeyhole size={32} aria-hidden="true"/>
                <h1>Недостаточно данных</h1>
                <p>{locked}</p>
                <p className="muted small">Сейчас: {answered.length} ответов, {evidence} об интересах или навыках.</p>
                <button className="primary" onClick={() => go(s.sequence.length && !s.finished ? "quiz" : s.finished ? "profile" : "home")}>{s.sequence.length && !s.finished ? "Продолжить диагностику" : s.finished ? "Дополнить профиль" : "Начать диагностику"} <ArrowRight size={18}/></button>
              </section>
            ) : page === "quiz" ? (
              <Questionnaire go={go} />
            ) : page === "dashboard" ? (
              <Dashboard go={go} />
            ) : page === "careers" ? (
              <Careers />
            ) : page === "salaries" ? (
              <Salaries />
            ) : page === "finance" ? (
              <Finance />
            ) : page === "prompt" ? (
              <Prompt />
            ) : page === "builder" ? (
              <Builder />
            ) : page === "profile" ? (
              <Profile />
            ) : (
              <Home go={go} />
            )}
          </Suspense>
          </div>
          {step >= 2 && !locked && <nav className="guided-next" aria-label="Переход между шагами">
            {previous && <button className="secondary" onClick={() => go(previous[0])}>← Шаг {step}: {previous[1]}</button>}
            {next && <button className="primary" onClick={() => go(next[0])}>Шаг {step + 2}: {next[1]} <ArrowRight size={18}/></button>}
          </nav>}
        </main>

      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
