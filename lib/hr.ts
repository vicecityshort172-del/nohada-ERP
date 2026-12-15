export const HR_ALLOWED_ROLES = ['ADMIN', 'MANAGER'];
export const EMPLOYMENT_TYPES = ['PERMANENT', 'CONTRACT', 'DAILY_WORKER', 'INTERN'] as const;
export const EMPLOYEE_GROUPS = ['WORKSHOP', 'OFFICE'] as const;
export const EMPLOYEE_STATUSES = ['ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED'] as const;
export const GENDERS = ['MALE', 'FEMALE'] as const;
export const ATTENDANCE_STATUSES = ['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY'] as const;
export const OVERTIME_TYPES = ['WEEKDAY', 'WEEKEND', 'HOLIDAY'] as const;
export const LEAVE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;

export function normalizeDateOnly(value: unknown, fieldLabel = 'Date'): Date {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return new Date(`${value.trim()}T00:00:00.000Z`);
  }
  const parsed = new Date(String(value || ''));
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldLabel} is invalid`);
  }
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

export function computeLateMinutes(
  checkIn: string | null,
  scheduledStartTime: string | null | undefined,
  graceMinutes: number | null | undefined
): number {
  if (!checkIn || !scheduledStartTime) return 0;
  const parseMinutes = (hhmm: string) => {
    const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    return Number(match[1]) * 60 + Number(match[2]);
  };
  const actual = parseMinutes(checkIn);
  const scheduled = parseMinutes(scheduledStartTime);
  if (actual === null || scheduled === null) return 0;
  const diff = actual - scheduled;
  const grace = graceMinutes ?? 0;
  return diff > grace ? diff : 0;
}

export function countInclusiveDays(start: Date, end: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((end.getTime() - start.getTime()) / msPerDay) + 1;
}

export function parseOptionalString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
}

export function parseOptionalDate(value: unknown, fieldLabel: string): Date | null {
  if (value === undefined || value === null || value === '') return null;
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldLabel} is invalid`);
  }
  return parsed;
}

export function parseNonNegativeNumber(value: unknown, fieldLabel: string, fallback = 0): number {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${fieldLabel} must be a non-negative number`);
  }
  return num;
}
