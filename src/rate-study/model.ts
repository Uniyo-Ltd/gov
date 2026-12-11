export type Region = 'US' | 'Global';
export type Level = 'Mid' | 'Senior' | 'Lead';

export interface ScenarioEstimate {
  hourlyRate: number;
  workDays: number;
  laborCost: number;
  totalCost: number;
  leadDays: number;
}

export interface Estimate {
  direct: ScenarioEstimate;
  agency: ScenarioEstimate;
  moneySaved: number;
  daysSaved: number;
}

const BASE_RATE: Record<Region, number> = { US: 100, Global: 70 };
const LEVEL_MULTIPLIER: Record<Level, number> = { Mid: 1, Senior: 1.35, Lead: 1.65 };

export function calculate(region: Region, level: Level, hours: number, capacity: number): Estimate {
  const safeHours = Math.max(0, hours);
  const safeCapacity = Math.max(1, capacity);
  const hourlyRate = BASE_RATE[region] * LEVEL_MULTIPLIER[level];
  const workDays = Math.ceil((safeHours / safeCapacity) * 5);
  const laborCost = safeHours * hourlyRate;
  const directTotal = laborCost;
  const agencyTotal = laborCost * 1.25 + 500;

  return {
    direct: { hourlyRate, workDays, laborCost, totalCost: directTotal, leadDays: 2 },
    agency: { hourlyRate, workDays, laborCost, totalCost: agencyTotal, leadDays: 7 },
    moneySaved: agencyTotal - directTotal,
    daysSaved: 5,
  };
}
