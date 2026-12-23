// 200,000 hours is 100 people working 40 hours a week for 50 weeks.
export function rates({ cases, serious, hours }) {
  if (!(hours > 0)) return { error: "Enter the hours everyone worked, added together." };
  if (cases < 0 || serious < 0) return { error: "Injuries cannot be below zero." };
  if (serious > cases) return { error: "Injuries with days away or lighter duty cannot be more than all injuries." };
  return { trir: (cases * 200_000) / hours, dart: (serious * 200_000) / hours };
}
/** Where a rate falls among the 5th, 10th … 95th percentiles of real sites. */
export function standing(rate, q) {
  if (rate < q[0]) return "Safer than 95% of sites";
  if (rate >= q.at(-1)) return "Worse than 95% of sites";
  const above = q.filter((v) => v <= rate).length * 5;
  return above <= 50 ? `Safer than about ${100 - above}% of sites` : `Worse than about ${above}% of sites`;
}
