import { Target } from '../types';
import { 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  getDay,
  format,
  parseISO
} from 'date-fns';

/**
 * Calculates the target for a specific date range based on monthly target and weights.
 */
export function calculateRangeTarget(
  target: Target,
  startDate: Date,
  endDate: Date
): { revenue: number; pax: number } {
  // Prevent timezone shift by appending day/time explicitly or using parseISO
  const monthStart = startOfMonth(parseISO(`${target.month}-01T00:00:00`));
  const monthEnd = endOfMonth(monthStart);
  const allDaysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  let totalWeight = 0;
  let rangeWeight = 0;

  allDaysInMonth.forEach(day => {
    const dayOfWeek = getDay(day);
    const dateStr = format(day, 'yyyy-MM-dd');
    const weight = target.specialDays[dateStr] ?? target.dayWeights[dayOfWeek] ?? 1.0;
    
    totalWeight += weight;
    
    if (day >= startDate && day <= endDate) {
      rangeWeight += weight;
    }
  });

  const ratio = rangeWeight / totalWeight;
  
  return {
    revenue: target.revenueTarget * ratio,
    pax: target.paxTarget * ratio
  };
}

/**
 * Forecasts end-of-month revenue based on current performance and historical averages by day of week.
 */
export function forecastEndOfMonth(
  currentRevenue: number,
  dailyData: { date: string; revenue: number }[],
  month: string
): number {
  // Prevent timezone shift by appending day/time explicitly or using parseISO
  const monthStart = startOfMonth(parseISO(`${month}-01T00:00:00`));
  const monthEnd = endOfMonth(monthStart);
  const today = new Date();
  
  if (monthStart > today) return 0; // Future month
  if (monthEnd < today) return currentRevenue; // Past month

  // Calculate average revenue by day of week
  const dayAverages: Record<number, { total: number; count: number }> = {};
  dailyData.forEach(d => {
    const day = getDay(new Date(d.date));
    if (!dayAverages[day]) dayAverages[day] = { total: 0, count: 0 };
    dayAverages[day].total += d.revenue;
    dayAverages[day].count += 1;
  });

  const getDayAvg = (day: number) => {
    const data = dayAverages[day];
    if (data && data.count > 0) return data.total / data.count;
    // Fallback to overall average
    const overallTotal = dailyData.reduce((sum, d) => sum + d.revenue, 0);
    return dailyData.length > 0 ? overallTotal / dailyData.length : 0;
  };

  // Sum up expected revenue for remaining days
  let expectedRemaining = 0;
  const remainingDays = eachDayOfInterval({ 
    start: new Date(today.getTime() + 24 * 60 * 60 * 1000), 
    end: monthEnd 
  });

  remainingDays.forEach(day => {
    expectedRemaining += getDayAvg(getDay(day));
  });

  return currentRevenue + expectedRemaining;
}
