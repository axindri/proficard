import { z } from "zod";
export const skills = {
  programming: "Программирование",
  frontend: "Frontend",
  backend: "Backend",
  architecture: "Архитектура",
  data: "Data Engineering",
  dataAnalysis: "Анализ данных и BI",
  systemsAnalysis: "Системный анализ",
  businessAnalysis: "Бизнес-анализ",
  qa: "Тестирование и QA",
  ux: "UX/UI и исследования",
  support: "IT-поддержка и внедрение",
  infra: "Инфраструктура",
  security: "Безопасность",
  ai: "Искусственный интеллект",
  ml: "ML и исследования",
  product: "Продукт",
  leadership: "Управление",
  business: "Бизнес",
  aiTools: "Работа с ИИ",
} as const;
export type Skill = keyof typeof skills;
export const skillSchema = z.enum(Object.keys(skills) as [Skill, ...Skill[]]);
export const questionSchema = z
  .object({
    id: z.string().min(1),
    section: z.enum([
      "profile",
      "interest",
      "assessment",
      "experience",
      "self",
    ]),
    title: z.string().min(1),
    description: z.string().optional(),
    type: z.enum([
      "text",
      "number",
      "choice",
      "multi",
      "range",
      "rank",
      "week",
      "code",
    ]),
    options: z.array(z.string()).optional(),
    correct: z.union([z.string(), z.array(z.string())]).optional(),
    skill: skillSchema.optional(),
    weight: z.number().positive().max(10).default(1),
    difficulty: z.number().int().min(1).max(3).optional(),
    code: z.string().optional(),
    interviewLanguage: z.string().optional(),
    language: z.enum(["javascript", "python", "sql"]).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    personal: z.enum(["finance", "personal"]).optional(),
    explanation: z.string().optional(),
    dependsOn: z.object({ id: z.string(), value: z.string() }).optional(),
  })
  .superRefine((q, ctx) => {
    if (
      ["choice", "multi", "rank"].includes(q.type) &&
      (!q.options || q.options.length < 2)
    )
      ctx.addIssue({
        code: "custom",
        message: "Нужно минимум два варианта",
        path: ["options"],
      });
    if (q.section === "assessment" && (!q.skill || q.correct === undefined))
      ctx.addIssue({
        code: "custom",
        message: "Нужен проверяемый ответ и компетенция",
        path: ["correct"],
      });
    if (
      q.type === "choice" &&
      q.correct !== undefined &&
      !q.options?.includes(String(q.correct))
    )
      ctx.addIssue({
        code: "custom",
        message: "Ответ должен входить в варианты",
        path: ["correct"],
      });
  });
export type Question = z.infer<typeof questionSchema>;
export const careerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  group: z.string(),
  description: z.string(),
  requirements: z.partialRecord(skillSchema, z.number().min(0).max(100)),
  interests: z.array(skillSchema).min(1),
  transition: z.string(),
  limitations: z.string(),
});
export type Career = z.infer<typeof careerSchema>;
export const marketSchema = z.object({
  name: z.string(),
  area: z.string(),
  url: z.url().refine((v) => /^https?:\/\//.test(v)),
  date: z.string(),
  note: z.string(),
});
export const configSchema = z
  .object({
    questions: z.array(questionSchema).min(1),
    careers: z.array(careerSchema).min(1),
    market: z.array(marketSchema),
    scoring: z
      .object({
        interestWeight: z.number().min(0).max(1),
        readinessWeight: z.number().min(0).max(1),
      })
      .refine(
        (x) => Math.abs(x.interestWeight + x.readinessWeight - 1) < 1e-6,
        "Сумма весов должна быть равна 1",
      )
      .optional(),
    prompt: z
      .string()
      .min(1)
      .refine(
        (s) => s.includes("{{profile}}"),
        "Шаблон должен включать {{profile}}",
      ),
  })
  .superRefine((v, ctx) => {
    for (const key of ["questions", "careers"] as const)
      if (new Set(v[key].map((x) => x.id)).size !== v[key].length)
        ctx.addIssue({
          code: "custom",
          message: "Идентификаторы должны быть уникальными",
          path: [key],
        });
    for (const q of v.questions)
      if (q.dependsOn && !v.questions.some((x) => x.id === q.dependsOn?.id))
        ctx.addIssue({
          code: "custom",
          message: "Условие ссылается на неизвестный вопрос",
          path: ["questions"],
        });
  });
export type Config = z.infer<typeof configSchema>;
export const answerSchema = z.union([
  z.string(),
  z.number(),
  z.array(z.string()),
  z.array(z.number()),
]);
export type Answer = z.infer<typeof answerSchema>;
export type Answers = Record<string, Answer>;
export const UNKNOWN = "Не знаю";
