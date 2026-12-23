import {
  skills,
  UNKNOWN,
  type Answer,
  type Answers,
  type Config,
  type Question,
  type Skill,
} from "../../config/schema";
export type Mode = "quick" | "detailed" | "deep" | "skill";
export const limits = { quick: 26, detailed: 52, deep: 100, skill: 12 };
export function hasAnswer(value: Answer | undefined) {
  return (
    value !== undefined &&
    value !== "" &&
    value !== UNKNOWN &&
    (!Array.isArray(value) || value.length > 0)
  );
}
export function check(q: Question, a: Answer | undefined): boolean | null {
  if (a === undefined || a === "") return null;
  if (a === UNKNOWN) return false;
  if (q.correct === undefined) return null;
  const normalize = (s: string) =>
    s.trim().replace(/\s+/g, " ").replace(/;$/, "");
  if (q.type === "rank" || q.type === "multi")
    return (
      Array.isArray(a) &&
      Array.isArray(q.correct) &&
      JSON.stringify(a) === JSON.stringify(q.correct)
    );
  return (Array.isArray(q.correct) ? q.correct : [q.correct]).some(
    (c) =>
      normalize(c) === normalize(String(a)) ||
      (q.language === "sql" &&
        normalize(c).toLowerCase() === normalize(String(a)).toLowerCase()),
  );
}
export function score(config: Config, answers: Answers) {
  const metrics = Object.keys(skills).map((key) => {
    const skill = key as Skill;
    const tasks = config.questions.filter(
      (q) => q.section === "assessment" && q.skill === skill,
    );
    const checked = tasks.filter((q) => check(q, answers[q.id]) !== null);
    const denominator = checked.reduce((n, q) => n + q.weight, 0);
    const correct = checked
      .filter((q) => check(q, answers[q.id]))
      .reduce((n, q) => n + q.weight, 0);
    const self = answers["self-" + skill],
      interest = answers["interest-" + skill];
    return {
      skill,
      label: skills[skill],
      score: denominator ? Math.round((100 * correct) / denominator) : null,
      self: typeof self === "number" ? self * 10 : null,
      interest: typeof interest === "number" ? interest * 10 : null,
      attempted: checked.length,
      total: tasks.length,
      errors: checked
        .filter((q) => !check(q, answers[q.id]))
        .map((q) => q.title),
    };
  });
  const matches = config.careers
    .map((c) => {
      const requirements = Object.entries(c.requirements).map(
        ([skill, target]) => ({
          metric: metrics.find((m) => m.skill === skill)!,
          target,
        }),
      );
      const known = requirements.filter((x) => x.metric.score !== null);
      const interestValues = c.interests
        .map((s) => metrics.find((m) => m.skill === s)?.interest)
        .filter((n): n is number => n !== null && n !== undefined);
      const readiness = known.length
        ? Math.round(
            known.reduce(
              (n, x) =>
                n +
                (x.target === 0
                  ? 100
                  : Math.min(100, (x.metric.score! / x.target) * 100)),
              0,
            ) / known.length,
          )
        : null;
      const interest = interestValues.length
        ? Math.round(
            interestValues.reduce((a, b) => a + b, 0) / interestValues.length,
          )
        : null;
      const coverage = known.length / requirements.length;
      const gap = known.length
        ? Math.round(
            known.reduce(
              (n, x) => n + Math.max(0, x.target - x.metric.score!),
              0,
            ) / known.length,
          )
        : null;
      const rank =
        (interest ?? 0) * (config.scoring?.interestWeight ?? 0.6) +
        (readiness ?? 0) * (config.scoring?.readinessWeight ?? 0.4) * coverage;
      return { ...c, interest, readiness, coverage, gap, rank, requirements };
    })
    .sort((a, b) => b.rank - a.rank || b.coverage - a.coverage);
  return {
    metrics,
    matches,
    answered: config.questions.filter(
      (q) => hasAnswer(answers[q.id]) || answers[q.id] === UNKNOWN,
    ).length,
    attempted: metrics.reduce((n, m) => n + m.attempted, 0),
  };
}
export function nextQuestion(
  config: Config,
  answers: Answers,
  visited: string[],
  mode: Mode,
  focus: Skill,
): Question | undefined {
  const pool = config.questions.filter(
    (q) =>
      !visited.includes(q.id) &&
      (!q.dependsOn || answers[q.dependsOn.id] === q.dependsOn.value),
  );
  if (visited.length >= limits[mode]) return;
  const languageSelection = Array.isArray(answers.programmingLanguages)
    ? answers.programmingLanguages.map(String)
    : [];
  const languageAllowed = (q: Question) =>
    !q.interviewLanguage || languageSelection.includes(q.interviewLanguage);
  if (mode === "skill" && focus === "programming") {
    const languageQuestion = pool.find((q) => q.id === "programmingLanguages");
    if (languageQuestion) return languageQuestion;
  }
  if (mode === "skill")
    return pool
      .filter(
        (q) =>
          q.skill === focus &&
          languageAllowed(q) &&
          (q.section === "assessment" || q.section === "self"),
      )
      .sort(
        (a, b) =>
          (a.section === "self" ? -1 : 0) - (b.section === "self" ? -1 : 0) ||
          Math.abs((a.difficulty ?? 1) - difficulty(a)) -
            Math.abs((b.difficulty ?? 1) - difficulty(b)),
      )[0];
  function difficulty(q: Question) {
    const m = config.questions.filter(
      (x) =>
        x.skill === q.skill &&
        visited.includes(x.id) &&
        x.section === "assessment",
    );
    return m.length
      ? check(m[m.length - 1], answers[m[m.length - 1].id])
        ? 3
        : 1
      : 2;
  }
  const profileLimit = mode === "quick" ? 13 : mode === "detailed" ? 23 : 27;
  const interestLimit =
    mode === "quick"
      ? 4
      : mode === "detailed"
        ? 12
        : Object.keys(skills).length - 1;
  const count = (section: string) =>
    visited.filter(
      (id) => config.questions.find((q) => q.id === id)?.section === section,
    ).length;
  if (count("profile") < profileLimit) {
    const quickOrder = [
      "profession",
      "experience",
      "stack",
      "programmingLanguages",
      "grade",
      "workSchedule",
      "workFormat",
      "weeklyAvailability",
      "weeklyHours",
      "currentIncome",
      "targetIncome",
      "preferredTasks",
      "priorities",
    ];
    const list =
      mode === "quick"
        ? quickOrder.map((id) => pool.find((q) => q.id === id)).filter(Boolean)
        : pool.filter((q) => q.section === "profile");
    if (list[0]) return list[0];
  }
  const preferred = String(answers.preferredTasks ?? "");
  const taskTopics: Partial<Record<Skill, string>> = {
    programming: "Разрабатывать",
    frontend: "интерфейсы",
    backend: "сервисы",
    architecture: "Проектировать системы",
    data: "Работать с данными",
    dataAnalysis: "Анализировать данные и метрики",
    systemsAnalysis: "Собирать системные требования",
    businessAnalysis: "Анализировать бизнес-процессы",
    qa: "Тестировать качество",
    ux: "Исследовать пользовательский опыт",
    support: "Поддерживать пользователей",
    ai: "моделями",
    infra: "инфраструктуру",
    security: "Защищать",
    product: "продукт",
    leadership: "командой",
    business: "продажи",
  };
  const taskMatch = (q: Question) =>
    preferred.includes(taskTopics[q.skill!] ?? "___");
  if (
    count("interest") < interestLimit &&
    pool.some((q) => q.section === "interest")
  ) {
    return pool
      .filter((q) => q.section === "interest")
      .sort((a, b) => Number(taskMatch(b)) - Number(taskMatch(a)))[0];
  }
  if (count("self") < (mode === "quick" ? 2 : mode === "detailed" ? 5 : 13)) {
    return pool
      .filter((q) => q.section === "self")
      .sort(
        (a, b) =>
          Number(answers["interest-" + b.skill] ?? 0) -
            Number(answers["interest-" + a.skill] ?? 0) ||
          Number(taskMatch(b)) - Number(taskMatch(a)),
      )[0];
  }
  const assessment = pool.filter(
    (q) =>
      q.section === "assessment" &&
      languageAllowed(q) &&
      !(
        q.skill === "programming" &&
        languageSelection.includes("Не программирую") &&
        !languageSelection.some((language) => language !== "Не программирую")
      ),
  );
  const quickBaseline: Skill[] = [
    "systemsAnalysis",
    "businessAnalysis",
    "qa",
    "product",
    "leadership",
    "support",
  ];
  if (
    preferred.includes(taskTopics.programming!) ||
    languageSelection.some((language) => language !== "Не программирую")
  ) {
    quickBaseline.push("programming", "backend");
  }
  const candidates =
    mode === "quick"
      ? assessment.filter(
          (q) =>
            quickBaseline.includes(q.skill!) ||
            Number(answers["interest-" + q.skill] ?? 0) >= 5 ||
            taskMatch(q),
        )
      : assessment;
  return candidates.sort((a, b) => {
    const priority = (q: Question) => {
      const interest = answers["interest-" + q.skill];
      const tested = config.questions.filter(
        (item) =>
          item.section === "assessment" &&
          item.skill === q.skill &&
          visited.includes(item.id),
      ).length;
      const selectedTask =
        taskMatch(q) || (q.skill === "programming" && !!q.interviewLanguage);
      const baseline =
        mode === "quick" && quickBaseline.includes(q.skill!) ? 1 : 0;
      return (
        (selectedTask ? 8 : 0) +
        (typeof interest === "number" ? interest * 0.7 : 0) +
        (q.interviewLanguage ? 2 : 0) +
        baseline -
        tested * 3 -
        Math.abs((q.difficulty ?? 1) - difficulty(q))
      );
    };
    return priority(b) - priority(a);
  })[0];
}
