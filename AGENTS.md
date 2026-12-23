# Proficard

Русскоязычная автономная SPA. React/TS/Vite, Zustand Persist, Zod, Recharts, CodeMirror, dnd-kit. Никаких runtime API, секретов, нейросетей, backend или генератора Roadmap.
- Вопросы и карьеры в src/config, типы и Zod-валидация в schema.ts.
- Детерминированная диагностика в features/assessment/engine.ts. Не подменять неизвестные данные нулевыми навыками. Интересы, самооценка и проверка независимы.
- Промпт локален и обновляется вместе с ответами. Персональные данные передаются только по явному решению пользователя. Ссылка для обмена содержит сжатые ответы в URL-фрагменте, без сервера; получатель просматривает снимок без перезаписи своего профиля.
- Не выдумывать рыночные факты, зарплаты или вакансии. Источники и даты хранить вместе с фактами.
- Команды: npm run typecheck, npm run lint, npm test, npm run e2e, npm run build; Docker: docker compose up -d --build.
- Основной скилл: alirezarezvani/claude-skills senior-fullstack (MIT, проверен SKILL.md; использованы принципы модульности и проверок). Дополнительные: find-skills, shadcn, Vercel web-design-guidelines. Использовать выборочно, без автоматического исполнения внешних скриптов.
