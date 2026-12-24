// Calendar arithmetic in UTC, so results never depend on the visitor's time zone.
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const daysIn = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
/** 0 = Monday … 6 = Sunday */
export const weekdayOf = (year, month, day) => (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
export const iso = (year, month, day) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
/** Planning weeks: 1–7, 8–14, 15–21, and 22 to the end of the month. */
export const weekOf = (day) => Math.min(3, Math.floor((day - 1) / 7));
export const weekRange = (w, days) => [w * 7 + 1, w === 3 ? days : w * 7 + 7];
export function parseMonth(value) {
  const m = /^(20\d\d)-(0[1-9]|1[0-2])$/.exec(String(value ?? ""));
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}
/** The months a visitor can plan: next month onwards. */
export function upcomingMonths(now, count) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1 + i, 1));
    return { value: iso(d.getUTCFullYear(), d.getUTCMonth() + 1, 1).slice(0, 7), label: `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` };
  });
}
export const longDate = (isoDate) => {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${WEEKDAYS[weekdayOf(y, m, d)]} ${d} ${MONTHS[m - 1]}`;
};
