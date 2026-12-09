import Decimal from "decimal.js";

export interface RateInput {
  hourlyRate: string | number;
  minimumCharge: string | number;
  gracePeriodMinutes: number;
  maxDailyCharge?: string | number | null;
  roundingPolicy: "CEIL_TO_HOUR" | "PER_MINUTE";
}

export interface FeeResult {
  durationMinutes: number;
  billableHours: number;
  fee: string; // decimal string
}

function max(amount: Decimal, cap: Decimal | null): Decimal {
  return cap !== null && cap.gt(0) && amount.gt(cap) ? cap : amount;
}

/**
 * Calculate parking fee using decimal.js (never JavaScript floats).
 * - duration computed server-side from configured grace period
 * - grace period is free
 * - rounding policy: CEIL_TO_HOUR rounds billable minutes up to whole hours,
 *   PER_MINUTE bills per minute
 * - minimum charge applies when a positive amount is billed and it is below the minimum
 * - optional max daily charge caps each 24-hour window
 */
export function calculateFee(entryAt: Date, exitAt: Date, rate: RateInput): FeeResult {
  const ms = Math.max(0, exitAt.getTime() - entryAt.getTime());
  const durationMinutes = Math.max(0, Math.ceil(ms / 60000));

  const billableMinutes = Math.max(0, durationMinutes - rate.gracePeriodMinutes);

  const hourlyRate = new Decimal(rate.hourlyRate);
  const minimumCharge = new Decimal(rate.minimumCharge);
  const maxDaily = rate.maxDailyCharge != null ? new Decimal(rate.maxDailyCharge) : null;

  let fee: Decimal;
  if (billableMinutes === 0) {
    fee = new Decimal(0);
  } else {
    if (rate.roundingPolicy === "CEIL_TO_HOUR") {
      const hours = Math.ceil(billableMinutes / 60);
      fee = hourlyRate.mul(hours);
      if (fee.lt(minimumCharge)) fee = minimumCharge;
      if (maxDaily !== null) {
        const fullDays = Math.floor(billableMinutes / (24 * 60));
        const remainder = billableMinutes % (24 * 60);
        const remainderFee = hourlyRate.mul(Math.ceil(remainder / 60));
        fee = maxDaily.mul(fullDays).add(max(remainderFee, maxDaily));
      }
    } else {
      // PER_MINUTE: hourlyRate/60 per minute, still respecting minimum and daily cap.
      fee = hourlyRate.div(60).mul(billableMinutes);
      if (fee.lt(minimumCharge)) fee = minimumCharge;
      if (maxDaily !== null) {
        const fullDays = Math.floor(billableMinutes / (24 * 60));
        const remainder = billableMinutes % (24 * 60);
        fee = maxDaily.mul(fullDays).add(max(hourlyRate.div(60).mul(remainder), maxDaily));
      }
    }
  }

  const billableHours = new Decimal(billableMinutes).div(60).toDecimalPlaces(2).toNumber();

  return {
    durationMinutes,
    billableHours,
    fee: fee.toDecimalPlaces(2).toString(),
  };
}
