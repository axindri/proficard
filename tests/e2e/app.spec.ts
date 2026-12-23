import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function addDiagnosticEvidence(page: Page) {
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("proficard-v1") ?? '{"state":{"answers":{}},"version":1}');
    data.state.answers = { ...data.state.answers, "interest-programming": 8, "interest-frontend": 7, experience: 4, grade: "Middle" };
    localStorage.setItem("proficard-v1", JSON.stringify(data));
  });
}

test("diagnosis progress and prompt", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Поймите, куда двигаться дальше." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Начать диагностику" }).click();
  await page.getByRole("button", { name: "Перейти к вопросам" }).click();
  await page
    .getByRole("textbox", { name: "Кем вы работаете сейчас?" })
    .fill("Data Engineer");
  await page.getByRole("button", { name: "Далее" }).click();
  await expect(
    page.getByRole("heading", { name: "Сколько лет профессионального опыта?" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Сколько лет профессионального опыта?" }),
  ).toBeVisible();
  await addDiagnosticEvidence(page);
  await page.reload();
  await page.goto("/#prompt");
  await expect(
    page.getByRole("textbox", { name: "Редактируемый промпт" }),
  ).toContainText("Data Engineer");
});
test("home accessibility and layout", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("finance scenarios and privacy", async ({ page }) => {
  await page.goto("/#finance");
  await page
    .getByLabel("Целевой доход в сегодняшних деньгах, ₽")
    .fill("500000");
  await page.getByLabel("Инфляционный сценарий, %").fill("15");
  await expect(page.getByRole("heading", { name: /760.438/ })).toBeVisible();
  await addDiagnosticEvidence(page);
  await page.reload();
  await page.goto("/#prompt");
  await expect(
    page.getByRole("textbox", { name: "Редактируемый промпт" }),
  ).toContainText("760438");
  await page.getByLabel("Исключить финансы").check();
  await expect(
    page.getByRole("textbox", { name: "Редактируемый промпт" }),
  ).not.toContainText("500000");
});
test("dark mode accessibility", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Переключить тему" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
  ).toEqual([]);
});

test("shared profile is portable and preserves recipient data", async ({ page, browser }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Начать диагностику" }).click();
  await page.getByRole("button", { name: "Перейти к вопросам" }).click();
  await page.getByRole("textbox", { name: "Кем вы работаете сейчас?" }).fill("Инженер №1");
  await page.getByRole("button", { name: "Далее" }).click();
  await addDiagnosticEvidence(page);
  await page.reload();
  await page.goto("/#dashboard");
  await page.getByRole("button", { name: "Поделиться результатами" }).click();
  await page.getByRole("button", { name: "Создать ссылку со всеми ответами" }).click();
  const input = page.getByRole("textbox", { name: "Ссылка на профиль" });
  await expect(input).toHaveValue(/#share\//);
  const link = await input.inputValue();
  const recipientContext = await browser.newContext();
  const receiver = await recipientContext.newPage();
  await receiver.goto("/");
  await receiver.getByRole("button", { name: "Начать диагностику" }).click();
  await receiver.getByRole("button", { name: "Перейти к вопросам" }).click();
  await receiver.getByRole("textbox", { name: "Кем вы работаете сейчас?" }).fill("Собственный профиль");
  await receiver.goto(link);
  await expect(receiver.getByRole("heading", { name: "Все ответы" })).toBeVisible();
  await expect(receiver.getByText("Инженер №1", {exact:true})).toBeVisible();
  await addDiagnosticEvidence(receiver);
  await receiver.reload();
  await receiver.goto("/#prompt");
  await expect(receiver.getByRole("textbox", { name: "Редактируемый промпт" })).toContainText("Собственный профиль");
  await expect(receiver.getByRole("textbox", { name: "Редактируемый промпт" })).not.toContainText("Инженер №1");
  await recipientContext.close();
});

test("offline salary filters and navigation", async ({ page }) => {
  await page.goto("/#salaries");
  await expect(page.getByRole("heading", { name: "Сколько платят в IT?" })).toBeVisible();
  await page.getByLabel("Профессия", { exact: true }).selectOption("Data Engineer");
  await expect(page.getByRole("table").getByText("287 000 ₽", { exact: true })).toBeVisible();
  await page.getByLabel("Грейд", { exact: true }).selectOption("2. Middle");
  await expect(page.getByRole("table").getByRole("rowheader", { name: "Data Engineer" })).toBeVisible();
  await page.getByRole("button", { name: "Компании", exact: true }).click();
  await page.getByLabel("Компания", { exact: true }).selectOption("Сбер");
  await expect(page.getByRole("table").getByRole("rowheader", { name: "Сбер" })).toBeVisible();
  await page.getByRole("button", { name: "Опыт", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Доход в зависимости от опыта" })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Шаг 6: Финансовые цели" }).click();
  await expect(page).toHaveURL(/#finance$/);
});

test("route navigation has one numbered menu and fits every page", async ({ page }) => {
  await page.goto("/");
  const sections = ["Старт", "Диагностика", "Результаты", "Карьерная карта", "Рынок зарплат", "Финансовые цели", "Промпт для ChatGPT", "Мой профиль", "Конструктор"];
  for (const [index, label] of sections.entries()) {
    const mobileMenu = page.getByRole("button", { name: "Открыть меню" });
    if (await mobileMenu.isVisible()) await mobileMenu.click();
    const menu = page.getByRole("navigation", { name: "Основная навигация" });
    const item = menu.getByRole("button", { name: label, exact: true });
    await expect(item).toBeVisible();
    expect(await item.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await item.click();
    await expect(page.locator("main h1, main h2").first()).toBeVisible();
    if (index < 7) await expect(page.locator(".step-status")).toContainText(`Шаг ${index + 1} из 7`);
    await expect(page.getByRole("navigation", { name: "Карьерный маршрут" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("personal sections remain locked without diagnostic evidence", async ({ page }) => {
  await page.goto("/#prompt");
  await expect(page.getByRole("heading", { name: "Недостаточно данных" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Редактируемый промпт" })).toHaveCount(0);
  await page.goto("/#careers");
  await expect(page.getByRole("heading", { name: "Недостаточно данных" })).toBeVisible();
  await addDiagnosticEvidence(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Исследуйте направления" })).toBeVisible();
});
