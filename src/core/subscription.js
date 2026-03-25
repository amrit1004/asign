import { SUBSCRIPTION_STATUS } from './constants.js';

export function hasActiveSubscription(subscription) {
  if (!subscription) return false;
  if (subscription.status !== SUBSCRIPTION_STATUS.ACTIVE) return false;
  return new Date(subscription.renewalDate).getTime() >= Date.now();
}
