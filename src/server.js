import http from 'node:http';
import { signToken, verifyToken } from './core/auth.js';
import { db, seedAdmin, createSubscriber, getUserByEmail, getUserSubscription, createClaim } from './core/store.js';
import { validateCharityPercent, charityAmount } from './core/charity.js';
import { addScore, listScores } from './core/scores.js';
import { hasActiveSubscription } from './core/subscription.js';
import { computePrizePools, matchCount, randomDraw, splitTier, weightedDraw } from './core/draw.js';
import { ROLES, PAYOUT_STATUS } from './core/constants.js';
import { getBearer, readJson, sendJson } from './http/utils.js';

seedAdmin();

function authUser(req) {
  const token = getBearer(req);
  const payload = verifyToken(token);
  if (!payload) return null;
  return db.users.find((u) => u.id === payload.userId) || null;
}

function requireActive(user) {
  const sub = getUserSubscription(user.id);
  return hasActiveSubscription(sub);
}

function activeSubscribers() {
  return db.users.filter((u) => {
    const sub = getUserSubscription(u.id);
    return u.role === ROLES.SUBSCRIBER && hasActiveSubscription(sub);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const { method, url } = req;

    if (method === 'GET' && url === '/') {
      return sendJson(res, 200, { name: 'Golf Charity Platform API', version: '1.0.0' });
    }

    if (method === 'GET' && url === '/charities') {
      return sendJson(res, 200, db.charities);
    }

    if (method === 'POST' && url === '/auth/signup') {
      const body = await readJson(req);
      const charityPercent = validateCharityPercent(body.charityPercent ?? 10);
      if (getUserByEmail(body.email)) return sendJson(res, 409, { error: 'Email already registered' });
      const charityId = Number(body.charityId) || db.charities[0].id;
      const userId = createSubscriber({
        name: body.name,
        email: body.email,
        password: body.password,
        charityId,
        charityPercent,
        plan: body.plan === 'yearly' ? 'yearly' : 'monthly',
      });
      const token = signToken({ userId });
      return sendJson(res, 201, { token, userId });
    }

    if (method === 'POST' && url === '/auth/login') {
      const body = await readJson(req);
      const user = getUserByEmail(body.email);
      if (!user || user.password !== body.password) return sendJson(res, 401, { error: 'Invalid credentials' });
      return sendJson(res, 200, { token: signToken({ userId: user.id }), role: user.role });
    }

    if (method === 'POST' && url === '/scores') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      if (!requireActive(user)) return sendJson(res, 403, { error: 'Active subscription required' });
      const body = await readJson(req);
      const scores = addScore(db.scores, user.id, body.score, body.date);
      return sendJson(res, 201, scores);
    }

    if (method === 'GET' && url === '/scores') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      return sendJson(res, 200, listScores(db.scores, user.id));
    }

    if (method === 'GET' && url === '/me/dashboard') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const subscription = getUserSubscription(user.id);
      const myScores = listScores(db.scores, user.id);
      const myClaims = db.winnerClaims.filter((c) => c.userId === user.id);
      return sendJson(res, 200, {
        profile: { name: user.name, email: user.email, role: user.role },
        subscription,
        charity: {
          selected: db.charities.find((c) => c.id === user.charityId),
          percent: user.charityPercent,
          estimatedContribution: charityAmount(subscription?.amount || 0, user.charityPercent),
        },
        scores: myScores,
        participation: {
          drawsEntered: db.draws.length,
          upcomingDrawMonth: new Date().toISOString().slice(0, 7),
        },
        winnings: {
          totalWon: myClaims.reduce((sum, c) => sum + c.amount, 0),
          paymentStatus: myClaims.map((c) => ({ claimId: c.id, payoutStatus: c.payoutStatus })),
        },
      });
    }

    if (method === 'POST' && (url === '/draws/simulate' || url === '/draws/publish')) {
      const user = authUser(req);
      if (!user || user.role !== ROLES.ADMIN) return sendJson(res, 403, { error: 'Admin access only' });
      const body = await readJson(req);
      const mode = body.mode === 'weighted' ? 'weighted' : 'random';
      const numbers = mode === 'weighted' ? weightedDraw(db.scores) : randomDraw();

      const members = activeSubscribers();
      const totalPrizeBase = members.reduce((sum, m) => {
        const sub = getUserSubscription(m.id);
        return sum + (sub?.amount || 0) * 0.5;
      }, 0);

      const pools = computePrizePools(totalPrizeBase, db.jackpotRollover);
      const result = { five: [], four: [], three: [] };

      for (const member of members) {
        const count = matchCount(listScores(db.scores, member.id), numbers);
        if (count >= 5) result.five.push(member.id);
        else if (count === 4) result.four.push(member.id);
        else if (count === 3) result.three.push(member.id);
      }

      const draw = {
        id: db.draws.length + 1,
        month: new Date().toISOString().slice(0, 7),
        mode,
        numbers,
        status: url.endsWith('publish') ? 'published' : 'simulated',
        pools,
        winners: result,
      };

      if (url.endsWith('publish')) {
        db.draws.push(draw);
        db.jackpotRollover = result.five.length === 0 ? pools.five : 0;
        const tierPayouts = {
          five: splitTier(pools.five, result.five.length),
          four: splitTier(pools.four, result.four.length),
          three: splitTier(pools.three, result.three.length),
        };

        for (const id of result.five) createClaim({ userId: id, drawId: draw.id, matches: 5, amount: tierPayouts.five, proofUrl: null });
        for (const id of result.four) createClaim({ userId: id, drawId: draw.id, matches: 4, amount: tierPayouts.four, proofUrl: null });
        for (const id of result.three) createClaim({ userId: id, drawId: draw.id, matches: 3, amount: tierPayouts.three, proofUrl: null });
      }

      return sendJson(res, 200, { draw, jackpotRollover: db.jackpotRollover });
    }

    if (method === 'POST' && url.startsWith('/winners/') && url.endsWith('/verify')) {
      const user = authUser(req);
      if (!user || user.role !== ROLES.ADMIN) return sendJson(res, 403, { error: 'Admin access only' });
      const id = Number(url.split('/')[2]);
      const claim = db.winnerClaims.find((w) => w.id === id);
      if (!claim) return sendJson(res, 404, { error: 'Claim not found' });
      const body = await readJson(req);
      claim.verificationStatus = body.approved ? 'approved' : 'rejected';
      return sendJson(res, 200, claim);
    }

    if (method === 'POST' && url.startsWith('/winners/') && url.endsWith('/payout')) {
      const user = authUser(req);
      if (!user || user.role !== ROLES.ADMIN) return sendJson(res, 403, { error: 'Admin access only' });
      const id = Number(url.split('/')[2]);
      const claim = db.winnerClaims.find((w) => w.id === id);
      if (!claim) return sendJson(res, 404, { error: 'Claim not found' });
      if (claim.verificationStatus !== 'approved') return sendJson(res, 400, { error: 'Claim must be approved first' });
      claim.payoutStatus = PAYOUT_STATUS.PAID;
      return sendJson(res, 200, claim);
    }

    if (method === 'GET' && url === '/admin/dashboard') {
      const user = authUser(req);
      if (!user || user.role !== ROLES.ADMIN) return sendJson(res, 403, { error: 'Admin access only' });
      const totalPrizePool = db.draws.reduce((sum, d) => sum + d.pools.five + d.pools.four + d.pools.three, 0);
      const charityTotals = activeSubscribers().reduce((sum, s) => {
        const sub = getUserSubscription(s.id);
        return sum + charityAmount(sub?.amount || 0, s.charityPercent);
      }, 0);

      return sendJson(res, 200, {
        users: {
          total: db.users.length,
          subscribers: db.users.filter((u) => u.role === ROLES.SUBSCRIBER).length,
        },
        totalPrizePool,
        charityContributionTotals: Number(charityTotals.toFixed(2)),
        draws: {
          total: db.draws.length,
          last: db.draws.at(-1) || null,
          jackpotRollover: db.jackpotRollover,
        },
        winners: db.winnerClaims,
      });
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (error) {
    sendJson(res, 400, { error: error.message });
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
