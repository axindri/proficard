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
  ShieldCheck,
  ScanLine,
  ChartNoAxesCombined,
  PanelLeftClose,
  Menu,
  ChevronRight,
  Check,
  TrendingUp,
  Braces,
  Sparkles,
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
import { type Mode } from "./features/assessment/engine";
import "./tailwind.css";
import "./style.css";
import { Button } from "./components/ui/button";
const nav = [
  ["home", "Обзор", LayoutDashboard],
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
        <div className="journey-caption"><span>Proficard / Диагностика</span><span>{choosing ? "02" : "01"} / 03</span></div>
        <div className={"journey-line " + (choosing ? "choosing" : "")}><span/><span/><span/></div>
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
        <p className="privacy-note"><ShieldCheck size={16}/> Ответы сохраняются на вашем устройстве.</p>
      </div>
      <div className="journey-gallery" aria-label="Что вы получите">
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
      </div>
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
  const next = step >= 2 && step < journey.length - 1 ? nav.find(n => n[0] === journey[step + 1]) : undefined;
  const active = nav.find((n) => n[0] === page) ?? nav[0];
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
        <span className="nav-label">PROFICARD</span>
        <nav aria-label="Основная навигация">
          {nav.map(([id, label, Icon], i) => (
            <div key={id}>
              {i === 7 && (
                <span className="nav-label second-label">НАСТРОЙКИ</span>
              )}
              <button
                title={label}
                className={"nav-item " + (page === id ? "active" : "")}
                onClick={() => go(id)}
                aria-current={page === id ? "page" : undefined}
              >
                <Icon size={19} />
                <span>{label}</span>
                {page === id && <span className="nav-indicator" />}
              </button>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-badge">
            <ShieldCheck size={18} />
            <div>
              <strong>Приватный режим</strong>
              <small>Данные на устройстве</small>
            </div>
          </div>
          <button className="nav-item theme-toggle" onClick={s.themeToggle}>
            {s.theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            <span>{s.theme === "light" ? "Тёмная тема" : "Светлая тема"}</span>
          </button>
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
              aria-label="Свернуть меню"
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeftClose size={20} />
            </button>
            <button
              className="icon-button mobile-menu"
              aria-label="Открыть меню"
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={22} />
            </button>
            <span>Proficard</span>
            <ChevronRight size={15} />
            <strong>{active[1]}</strong>
          </div>
          <div className="header-status">
            <span>
              <Check size={15} /> Локальное сохранение
            </span>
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
          {step > 0 && <nav className="guided-path" aria-label="Карьерный маршрут">
            {journey.slice(1).map((id, i) => <button key={id} className={id === page ? "current" : ""} aria-current={id === page ? "step" : undefined} onClick={() => go(id)}><span>{i + 1}</span>{nav.find(n => n[0] === id)?.[1]}</button>)}
          </nav>}
          <div className="page-transition" key={page}>
          <Suspense
            fallback={
              <div className="empty" role="status">
                Загрузка…
              </div>
            }
          >
            {shared ? <SharedProfile key={page} token={page.slice(6)} go={go}/> : page === "quiz" ? (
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
          {next && <section className="guided-next"><div><small>Следующий шаг</small><strong>{next[1]}</strong></div><button className="primary" onClick={() => go(next[0])}>Продолжить <ArrowRight size={18}/></button></section>}
        </main>
        <footer>
          Proficard <span>·</span> Локальная профессиональная диагностика{" "}

        </footer>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
