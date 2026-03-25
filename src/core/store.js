import { ROLES, SUBSCRIPTION_STATUS, PAYOUT_STATUS } from './constants.js';

let id = 1;
const nextId = () => id++;

export const db = {
  users: [],
  scores: [],
  charities: [
    { id: nextId(), name: 'First Tee Youth Fund', description: 'Junior golf access program', featured: true },
    { id: nextId(), name: 'Green Hearts Foundation', description: 'Sports + education nonprofit', featured: false },
  ],
  subscriptions: [],
  draws: [],
  winnerClaims: [],
  jackpotRollover: 0,
};

export function seedAdmin() {
  if (db.users.some((u) => u.role === ROLES.ADMIN)) return;
  const adminId = nextId();
  db.users.push({
    id: adminId,
    name: 'Admin',
    email: 'admin@example.com',
    password: 'admin123',
    role: ROLES.ADMIN,
    charityId: db.charities[0].id,
    charityPercent: 10,
  });
  db.subscriptions.push({
    userId: adminId,
    plan: 'yearly',
    amount: 999,
    status: SUBSCRIPTION_STATUS.ACTIVE,
    renewalDate: new Date(Date.now() + 86400 * 1000 * 30).toISOString(),
  });
}

export function createSubscriber({ name, email, password, charityId, charityPercent, plan }) {
  const userId = nextId();
  db.users.push({
    id: userId,
    name,
    email,
    password,
    role: ROLES.SUBSCRIBER,
    charityId,
    charityPercent,
  });
  db.subscriptions.push({
    userId,
    plan,
    amount: plan === 'yearly' ? 999 : 99,
    status: SUBSCRIPTION_STATUS.ACTIVE,
    renewalDate: new Date(Date.now() + 86400 * 1000 * (plan === 'yearly' ? 365 : 30)).toISOString(),
  });
  return userId;
}

export function getUserByEmail(email) {
  return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function getUserSubscription(userId) {
  return db.subscriptions.find((s) => s.userId === userId);
}

export function createClaim({ userId, drawId, matches, amount, proofUrl }) {
  const claim = {
    id: nextId(),
    userId,
    drawId,
    matches,
    amount,
    proofUrl,
    verificationStatus: 'pending',
    payoutStatus: PAYOUT_STATUS.PENDING,
  };
  db.winnerClaims.push(claim);
  return claim;
}
