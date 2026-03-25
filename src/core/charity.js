export function validateCharityPercent(percent) {
  const p = Number(percent);
  if (Number.isNaN(p) || p < 10) {
    throw new Error('Charity contribution must be at least 10%');
  }
  if (p > 100) {
    throw new Error('Charity contribution cannot exceed 100%');
  }
  return p;
}

export function charityAmount(subscriptionAmount, percent) {
  return Number(((subscriptionAmount * percent) / 100).toFixed(2));
}
