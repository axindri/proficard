import { describe, it, expect } from "vitest";
import { defaultConfig } from "../src/config/default";
import { configSchema } from "../src/config/schema";
import {
  score,
  check,
  nextQuestion,
  limits,
} from "../src/features/assessment/engine";
import { futureIncome } from "../src/features/finance/calculator";
import { generate } from "../src/features/prompt-generator/generate";
describe("diagnostics", () => {
  it("has valid expandable configuration", () => {
    expect(configSchema.safeParse(defaultConfig).success).toBe(true);
    expect(defaultConfig.questions.length).toBeGreaterThanOrEqual(100);
    expect(defaultConfig.questions.length).toBeGreaterThanOrEqual(200);
  });
  it("leaves missing skills unverified", () => {
    expect(
      score(defaultConfig, {}).metrics.every((m) => m.score === null),
    ).toBe(true);
  });
  it("checks deterministic responses and unknown", () => {
    const q = defaultConfig.questions.find((q) => q.id === "code-sql")!;
    expect(check(q, "email is null")).toBe(true);
    expect(check(q, "Не знаю")).toBe(false);
    expect(check(q, undefined)).toBeNull();
  });
  it("uses the chosen competence and limits", () => {
    expect(
      nextQuestion(defaultConfig, {}, [], "skill", "security")?.skill,
    ).toBe("security");
    const visited = defaultConfig.questions
      .slice(0, limits.quick)
      .map((q) => q.id);
    expect(
      nextQuestion(defaultConfig, {}, visited, "quick", "data"),
    ).toBeUndefined();
  });
  it("calculates nominal targets", () => {
    expect(futureIncome(500000, 15, 3)).toBe(760438);
    expect(futureIncome(500000, 20, 3)).toBe(864000);
  });
  it("exports data engineer profile with time and privacy options", () => {
    const answers = {
      profession: "Data Engineer",
      experience: 4,
      workSchedule: "5/2",
      workFormat: "Удалёнка",
      weeklyHours: 20,
      weeklyAvailability: [2, 2, 2, 2, 2, 5, 5],
      currentIncome: 250000,
      targetIncome: 500000,
      constraints: "PRIVATE_VALUE",
    };
    const { prompt } = generate(defaultConfig, answers, true, true, true);
    expect(prompt).toContain("Data Engineer");
    expect(prompt).toContain("20");
    expect(prompt).toContain("5/2");
    expect(prompt).not.toContain("250000");
    expect(prompt).not.toContain("500000");
    expect(prompt).not.toContain("PRIVATE_VALUE");
    expect(prompt).not.toMatch(/\{\{[^{}]+\}\}/);
  });
  it("does not bias based on profession", () => {
    expect(
      score(defaultConfig, { profession: "Data Engineer" }).matches.map(
        (x) => x.rank,
      ),
    ).toEqual(
      score(defaultConfig, { profession: "CTO" }).matches.map((x) => x.rank),
    );
  });
});
it("adapts the assessment and terminates all three modes", () => {
  for (const mode of ["quick", "detailed", "deep"] as const) {
    const answers: Record<string, string | number> = {},
      visited: string[] = [];
    for (let i = 0; i < limits[mode]; i++) {
      const q = nextQuestion(defaultConfig, answers, visited, mode, "data");
      expect(q).toBeDefined();
      expect(visited).not.toContain(q!.id);
      visited.push(q!.id);
      answers[q!.id] = q!.section === "interest" ? 9 : "Не знаю";
    }
    expect(
      nextQuestion(defaultConfig, answers, visited, mode, "data"),
    ).toBeUndefined();
  }
});

it("keeps quick assessment broad unless data is selected", () => {
  const visited = defaultConfig.questions
    .filter((q) => q.section !== "assessment")
    .map((q) => q.id);
  const answers = {
    "interest-programming": 5,
    "interest-frontend": 3,
    "interest-backend": 4,
    "interest-architecture": 2,
    preferredTasks: ["Разрабатывать сервисы"],
  };
  const q = nextQuestion(
    defaultConfig,
    answers,
    visited.slice(0, 18),
    "quick",
    "data",
  );
  expect(q?.skill).not.toBe("data");
});

it("routes selected language questions and non-coding roles independently", () => {
  const profile = defaultConfig.questions
    .filter((q) => q.section === "profile")
    .map((q) => q.id);
  const visited = [
    ...profile.slice(0, 13),
    "interest-systemsAnalysis",
    "interest-businessAnalysis",
    "interest-qa",
    "interest-dataAnalysis",
    "self-systemsAnalysis",
    "self-businessAnalysis",
  ];
  const analyst = {
    preferredTasks: ["Собирать системные требования"],
    programmingLanguages: ["Не программирую"],
    "interest-systemsAnalysis": 10,
  };
  expect(
    nextQuestion(defaultConfig, analyst, visited, "quick", "programming")
      ?.skill,
  ).toBe("systemsAnalysis");
  const developer = {
    preferredTasks: ["Разрабатывать сервисы"],
    programmingLanguages: ["Java"],
    "interest-programming": 10,
  };
  const question = nextQuestion(
    defaultConfig,
    developer,
    visited,
    "quick",
    "programming",
  );
  expect(question?.interviewLanguage).toBe("Java");
  expect(nextQuestion(defaultConfig, {}, [], "skill", "programming")?.id).toBe(
    "programmingLanguages",
  );
  expect(defaultConfig.careers.some((c) => c.name === "Data Analyst")).toBe(
    true,
  );
});

it("uses marginal 2026 salary tax brackets", async () => {
  const { estimatedMonthlyNet } = await import("../src/features/salaries/tax");
  expect(estimatedMonthlyNet(200_000)).toBe(174_000);
  expect(estimatedMonthlyNet(300_000)).toBe(259_000);
  expect(estimatedMonthlyNet(500_000)).toBeCloseTo(426_500, 0);
});
