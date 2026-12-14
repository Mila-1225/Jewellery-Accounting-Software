export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  branchId?: string;
  permissions: string[];
}

export interface AuthRequest extends Express.Request {
  user?: JwtPayload;
}

export interface PurityPercentages {
  K24: 1;
  K22: 0.916;
  K18: 0.750;
  K14: 0.585;
}

export const PURITY_PERCENTAGES: PurityPercentages = {
  K24: 1,
  K22: 0.916,
  K18: 0.750,
  K14: 0.585,
};

export function calculatePurityRates(baseRatePer10g: number) {
  const ratePerGram24K = baseRatePer10g / 10;
  return {
    rate24KPerGram: ratePerGram24K,
    rate22KPerGram: Math.round(ratePerGram24K * 0.916 * 100) / 100,
    rate18KPerGram: Math.round(ratePerGram24K * 0.750 * 100) / 100,
    rate14KPerGram: Math.round(ratePerGram24K * 0.585 * 100) / 100,
  };
}
