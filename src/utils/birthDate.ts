export type BirthDate = { year: number; month: number; day: number };
export type JapaneseEra = { name: string; start: BirthDate };

export function makeBirthDate(date: BirthDate, time?: { hour: number; minute: number }) {
  return new Date(date.year, date.month - 1, date.day, time?.hour ?? 12, time?.minute ?? 0, 0);
}

export const JAPANESE_ERAS: JapaneseEra[] = [
  { name: '大正', start: { year: 1912, month: 7, day: 30 } },
  { name: '昭和', start: { year: 1926, month: 12, day: 25 } },
  { name: '平成', start: { year: 1989, month: 1, day: 8 } },
  { name: '令和', start: { year: 2019, month: 5, day: 1 } },
];

const dateNumber = ({ year, month, day }: BirthDate) => year * 10000 + month * 100 + day;

export function getJapaneseEra(date: BirthDate) {
  return JAPANESE_ERAS.findLast((era) => dateNumber(date) >= dateNumber(era.start));
}

export function formatJapaneseDate(date: BirthDate) {
  const era = getJapaneseEra(date);
  if (!era) return '';
  const year = date.year - era.start.year + 1;
  return `${era.name}${year === 1 ? '元' : year}年${date.month}月${date.day}日`;
}

export function getBirthDateLimits(date: BirthDate, era?: JapaneseEra, currentYear = new Date().getFullYear()) {
  const nextEra = era ? JAPANESE_ERAS[JAPANESE_ERAS.indexOf(era) + 1] : undefined;
  const endDate = nextEra ? new Date(nextEra.start.year, nextEra.start.month - 1, nextEra.start.day - 1) : undefined;
  const start = era?.start ?? { year: 1900, month: 1, day: 1 };
  const end = endDate
    ? { year: endDate.getFullYear(), month: endDate.getMonth() + 1, day: endDate.getDate() }
    : { year: currentYear, month: 12, day: 31 };
  const minMonth = date.year === start.year ? start.month : 1;
  const maxMonth = date.year === end.year ? end.month : 12;
  const minDay = date.year === start.year && date.month === start.month ? start.day : 1;
  const maxDay = date.year === end.year && date.month === end.month
    ? end.day : new Date(date.year, date.month, 0).getDate();
  return { minYear: start.year, maxYear: end.year, minMonth, maxMonth, minDay, maxDay };
}

export function clampBirthDate(date: BirthDate, era?: JapaneseEra, currentYear = new Date().getFullYear()): BirthDate {
  const limits = getBirthDateLimits(date, era, currentYear);
  const year = Math.max(limits.minYear, Math.min(limits.maxYear, date.year));
  const monthLimits = getBirthDateLimits({ ...date, year }, era, currentYear);
  const month = Math.max(monthLimits.minMonth, Math.min(monthLimits.maxMonth, date.month));
  const dayLimits = getBirthDateLimits({ ...date, year, month }, era, currentYear);
  const day = Math.max(dayLimits.minDay, Math.min(dayLimits.maxDay, date.day));
  return { year, month, day };
}
