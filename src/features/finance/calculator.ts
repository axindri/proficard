export const futureIncome = (
  target: number,
  inflation: number,
  years: number,
) =>
  Math.round(
    target * (1 + inflation / 100) ** years +
      Number.EPSILON * Math.abs(target * (1 + inflation / 100) ** years) * 2,
  );
export const rub = (value: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);
export const scenarios = [5, 10, 15, 20];
