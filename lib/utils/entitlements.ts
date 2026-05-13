export interface BetaToolEntitlements {
  canUsePpt: boolean;
  canUseImage: boolean;
  canUsePrompt: boolean;
  reason: 'dev-open' | 'pro' | 'locked';
}

function isBetaUnlockedForTesting() {
  return process.env.NODE_ENV !== 'production' || process.env.BETA_TOOLS_OPEN === 'true';
}

export function getBetaToolEntitlements(subscription: 'free' | 'pro' | undefined): BetaToolEntitlements {
  if (isBetaUnlockedForTesting()) {
    return {
      canUsePpt: true,
      canUseImage: true,
      canUsePrompt: true,
      reason: 'dev-open',
    };
  }

  if (subscription === 'pro') {
    return {
      canUsePpt: true,
      canUseImage: true,
      canUsePrompt: true,
      reason: 'pro',
    };
  }

  return {
    canUsePpt: false,
    canUseImage: false,
    canUsePrompt: false,
    reason: 'locked',
  };
}
