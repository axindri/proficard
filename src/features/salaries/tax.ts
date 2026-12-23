// Standard annual employment income of a Russian tax resident, 2026.
// https://www.nalog.gov.ru/rn64/news/activities_fts/16639359/
export function estimatedMonthlyNet(gross: number): number {
  const annual = gross * 12;
  const bands = [
    [2_400_000, .13],
    [5_000_000, .15],
    [20_000_000, .18],
    [50_000_000, .20],
    [Infinity, .22],
  ] as const;
  let lower = 0;
  let tax = 0;
  for (const [upper, rate] of bands) {
    tax += Math.max(0, Math.min(annual, upper) - lower) * rate;
    lower = upper;
  }
  return (annual - tax) / 12;
}
