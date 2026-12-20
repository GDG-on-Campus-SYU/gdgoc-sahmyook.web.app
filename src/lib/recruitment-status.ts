import type { Recruitment } from "@/types/content";

export type RecruitmentSchedule = Pick<Recruitment, "status" | "startDate" | "endDate" | "endTime">;

export const recruitmentStatusLabels: Record<Recruitment["status"], string> = {
  upcoming: "모집 예정",
  open: "모집 중",
  closed: "모집 종료",
};

export function validIsoDate(value: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function validRecruitmentEndTime(endDate: string, endTime: string) {
  return !endTime || (validIsoDate(endDate) && /^([01]\d|2[0-3]):[0-5]\d$/.test(endTime));
}

function boundaries({ startDate, endDate, endTime }: RecruitmentSchedule) {
  const start = startDate ? (validIsoDate(startDate) ? Date.parse(`${startDate}T00:00:00+09:00`) : NaN) : -Infinity;
  // With no cutoff time the public notice includes the whole last day in Korea.
  const end = endDate
    ? (validIsoDate(endDate) && (!endTime || /^([01]\d|2[0-3]):[0-5]\d$/.test(endTime))
      ? Date.parse(`${endDate}T${endTime || "24:00"}:00+09:00`)
      : NaN)
    : Infinity;
  return { start, end };
}

export function effectiveRecruitmentStatus(schedule: RecruitmentSchedule, now = new Date()): Recruitment["status"] {
  if (schedule.status !== "open") return schedule.status;
  const { start, end } = boundaries(schedule);
  if (Number.isNaN(end) || now.getTime() >= end) return "closed";
  if (Number.isNaN(start) || now.getTime() < start) return "upcoming";
  return "open";
}

export function nextRecruitmentTransition(schedule: RecruitmentSchedule, now: number) {
  if (schedule.status !== "open") return Infinity;
  const { start, end } = boundaries(schedule);
  if (Number.isNaN(start) || Number.isNaN(end)) return Infinity;
  if (now < start) return start;
  return now < end ? end : Infinity;
}
