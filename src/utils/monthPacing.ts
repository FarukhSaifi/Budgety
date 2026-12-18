/** Calendar month progress for budget pacing (day X of Y). */
export function getMonthPacing(now = new Date()): {
  elapsed: number;
  totalDays: number;
  percentElapsed: number;
  label: string;
} {
  const year = now.getFullYear();
  const month = now.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const elapsed = now.getDate();
  const percentElapsed = totalDays > 0 ? Math.round((elapsed / totalDays) * 100) : 0;
  return {
    elapsed,
    totalDays,
    percentElapsed,
    label: `Day ${elapsed} of ${totalDays} (${percentElapsed}% of month)`,
  };
}