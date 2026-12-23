import { type Answers, type Config } from "../../config/schema";
import { hasAnswer, score, check } from "../assessment/engine";
import { futureIncome, scenarios } from "../finance/calculator";
const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export function generate(
  config: Config,
  answers: Answers,
  detail: boolean,
  excludeFinance: boolean,
  excludePersonal: boolean,
) {
  const result = score(config, answers);
  const profile: Record<string, unknown> = {};
  config.questions
    .filter(
      (q) =>
        q.section === "profile" &&
        hasAnswer(answers[q.id]) &&
        !(excludeFinance && q.personal === "finance") &&
        !(excludePersonal && q.personal === "personal"),
    )
    .forEach((q) => {
      profile[q.title] =
        q.type === "week"
          ? Array.isArray(answers[q.id])
            ? (answers[q.id] as number[])
                .map((x, i) => days[i] + ": " + x + " ч")
                .join(", ")
            : answers[q.id]
          : answers[q.id];
    });
  if (!excludeFinance && typeof answers.targetIncome === "number") {
    const years = typeof answers.horizon === "number" ? answers.horizon : 3;
    profile["Сценарии будущего номинального дохода на " + years + " г."] = [
      ...new Set([
        ...scenarios,
        ...(typeof answers.inflation === "number" ? [answers.inflation] : []),
      ]),
    ].map((i) => ({
      инфляция: i + "%",
      рублей: futureIncome(answers.targetIncome as number, i, years),
    }));
  }
  profile["Проверенные компетенции"] = result.metrics
    .filter((m) => m.score !== null)
    .map((m) => ({
      компетенция: m.label,
      балл: m.score,
      проверено: m.attempted,
      всего: m.total,
      ошибки: detail ? m.errors : undefined,
      самооценка: m.self ?? undefined,
    }));
  profile["Непроверенные компетенции"] = result.metrics
    .filter((m) => m.score === null)
    .map((m) => m.label);
  profile["Интересы"] = result.metrics
    .filter((m) => m.interest !== null)
    .map((m) => ({ компетенция: m.label, балл: m.interest }));
  profile["Самооценка"] = result.metrics
    .filter((m) => m.self !== null)
    .map((m) => ({ компетенция: m.label, балл: m.self }));
  if (detail)
    profile["Ответы на задания"] = config.questions
      .filter(
        (q) => q.section === "assessment" && check(q, answers[q.id]) !== null,
      )
      .map((q) => ({
        задание: q.title,
        ответ: answers[q.id],
        правильно: check(q, answers[q.id]),
        ожидалось: q.correct,
      }));
  profile["Карьерные гипотезы"] = result.matches
    .filter((c) => c.interest !== null || c.readiness !== null)
    .slice(0, 5)
    .map((c) => ({
      роль: c.name,
      интерес: c.interest,
      готовностьПоПроверенным: c.readiness,
      покрытие: c.coverage,
      разрыв: c.gap,
    }));
  profile["Ограничения"] =
    "Эвристическая диагностика. Заданий проверено " +
    result.attempted +
    ". Баллы условные, опыт сообщён пользователем, неизвестные навыки не оценены.";
  const brief = JSON.stringify(profile, null, 2)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e");
  return {
    brief,
    prompt: config.prompt.replace(/\{\{[^{}]*\}\}/g, (token) =>
      token === "{{profile}}"
        ? "**Мой профиль (данные JSON):**\n<profile_data>\n" +
          brief +
          "\n</profile_data>"
        : "",
    ),
  };
}
