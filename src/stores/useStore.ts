import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultConfig } from "../config/default";
import {
  type Config,
  type Answer,
  type Answers,
  type Skill,
} from "../config/schema";
import { nextQuestion, type Mode } from "../features/assessment/engine";
type Snapshot = { date: string; answers: Answers; mode: Mode };
type State = {
  config: Config;
  answers: Answers;
  mode: Mode;
  focus: Skill;
  sequence: string[];
  index: number;
  history: Snapshot[];
  theme: "light" | "dark";
  finished: boolean;
  setAnswer: (id: string, value: Answer) => void;
  start: (mode: Mode, focus?: Skill) => void;
  forward: () => void;
  back: () => void;
  finish: () => void;
  setConfig: (config: Config) => void;
  themeToggle: () => void;
  setAnswers: (answers: Answers, history?: Snapshot[]) => void;
  clear: () => void;
};
export const useStore = create<State>()(
  persist(
    (set, get) => ({
      config: defaultConfig,
      answers: {},
      mode: "quick",
      focus: "programming",
      sequence: [],
      index: 0,
      history: [],
      theme: "light",
      finished: false,
      setAnswer: (id, value) =>
        set((s) => ({ answers: { ...s.answers, [id]: value } })),
      start: (mode, focus = "programming") => {
        const q = nextQuestion(get().config, {}, [], mode, focus);
        set({
          mode,
          focus,
          answers: {},
          sequence: q ? [q.id] : [],
          index: 0,
          finished: false,
        });
      },
      forward: () => {
        const s = get();
        if (s.index < s.sequence.length - 1) {
          set({ index: s.index + 1 });
          return;
        }
        const q = nextQuestion(
          s.config,
          s.answers,
          s.sequence,
          s.mode,
          s.focus,
        );
        if (q) set({ sequence: [...s.sequence, q.id], index: s.index + 1 });
        else s.finish();
      },
      back: () => set((s) => ({ index: Math.max(0, s.index - 1) })),
      finish: () =>
        set((s) =>
          s.finished
            ? {}
            : {
                finished: true,
                history: [
                  {
                    date: new Date().toISOString(),
                    answers: { ...s.answers },
                    mode: s.mode,
                  },
                  ...s.history,
                ],
              },
        ),
      setConfig: (config) =>
        set({
          config,
          sequence: get().sequence.filter((id) =>
            config.questions.some((q) => q.id === id),
          ),
          index: 0,
        }),
      themeToggle: () =>
        set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
      setAnswers: (answers, history) =>
        set((s) => ({ answers, history: history ?? s.history })),
      clear: () =>
        set({
          answers: {},
          sequence: [],
          history: [],
          index: 0,
          finished: false,
          config: defaultConfig,
        }),
    }),
    {
      name: "proficard-v1",
      version: 1,
      migrate: (persisted) => {
        const state = persisted as State;
        const oldConfig = state.config;
        if (!oldConfig) return state;
        const questions = defaultConfig.questions.map((current) => {
          const saved = oldConfig.questions.find((q) => q.id === current.id);
          if (!saved) return current;
          if (current.id === "preferredTasks") {
            return {
              ...saved,
              options: [
                ...new Set([
                  ...(saved.options ?? []),
                  ...(current.options ?? []),
                ]),
              ],
            };
          }
          return {
            ...saved,
            interviewLanguage:
              saved.interviewLanguage ?? current.interviewLanguage,
          };
        });
        return {
          ...state,
          config: {
            ...oldConfig,
            questions: [
              ...questions,
              ...oldConfig.questions.filter(
                (q) => !questions.some((item) => item.id === q.id),
              ),
            ],
            careers: [
              ...oldConfig.careers,
              ...defaultConfig.careers.filter(
                (c) => !oldConfig.careers.some((item) => item.id === c.id),
              ),
            ],
          },
        };
      },
    },
  ),
);
