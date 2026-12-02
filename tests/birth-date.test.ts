import assert from 'node:assert/strict';
import test from 'node:test';
import { JAPANESE_ERAS, clampBirthDate, formatJapaneseDate, getBirthDateLimits, getJapaneseEra, makeBirthDate } from '../src/utils/birthDate.js';

test('offers only Taisho, Showa, Heisei and Reiwa', () => {
  assert.deepEqual(JAPANESE_ERAS.map((era) => era.name), ['大正', '昭和', '平成', '令和']);
  assert.equal(getJapaneseEra({ year: 1900, month: 1, day: 1 }), undefined);
  assert.equal(formatJapaneseDate({ year: 1900, month: 1, day: 1 }), '');
  assert.equal(formatJapaneseDate({ year: 1970, month: 5, day: 13 }), '昭和45年5月13日');
});

test('matches the native Japanese calendar on both sides of every era boundary', () => {
  const formatter = new Intl.DateTimeFormat('ja-JP-u-ca-japanese', {
    era: 'long', year: 'numeric', month: 'numeric', day: 'numeric',
  });
  for (const era of JAPANESE_ERAS) {
    for (let offset = -1; offset <= 1; offset++) {
      const date = new Date(era.start.year, era.start.month - 1, era.start.day + offset, 12);
      const parts = { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
      if (!getJapaneseEra(parts)) continue;
      const nativeParts = formatter.formatToParts(date);
      const nativeValue = (type: Intl.DateTimeFormatPartTypes) => nativeParts.find((part) => part.type === type)?.value;
      const nativeYear = nativeValue('year');
      const expected = `${nativeValue('era')}${nativeYear === '1' ? '元' : nativeYear}年${nativeValue('month')}月${nativeValue('day')}日`;
      assert.equal(formatJapaneseDate(parts), expected);
    }
  }
});

test('restricts months and days at the beginning and end of each era', () => {
  for (const era of JAPANESE_ERAS) {
    const first = clampBirthDate({ year: era.start.year, month: 1, day: 1 }, era, 2026);
    assert.deepEqual(first, era.start);
    const last = clampBirthDate({ year: 2026, month: 12, day: 31 }, era, 2026);
    assert.equal(getJapaneseEra(last)?.name, era.name);
    const firstLimits = getBirthDateLimits(first, era, 2026);
    assert.equal(firstLimits.minMonth, era.start.month);
    assert.equal(firstLimits.minDay, era.start.day);
  }
  const showa = JAPANESE_ERAS[1];
  assert.deepEqual(clampBirthDate({ year: 1989, month: 5, day: 13 }, showa), { year: 1989, month: 1, day: 7 });
  const heisei = JAPANESE_ERAS[2];
  assert.deepEqual(clampBirthDate({ year: 2019, month: 5, day: 1 }, heisei), { year: 2019, month: 4, day: 1 });
});

test('clamps leap days and keeps the existing Gregorian range', () => {
  assert.deepEqual(clampBirthDate({ year: 2000, month: 2, day: 29 }), { year: 2000, month: 2, day: 29 });
  assert.deepEqual(clampBirthDate({ year: 2001, month: 2, day: 29 }), { year: 2001, month: 2, day: 28 });
  assert.deepEqual(clampBirthDate({ year: 1899, month: 1, day: 1 }), { year: 1900, month: 1, day: 1 });
  assert.deepEqual(clampBirthDate({ year: 2027, month: 1, day: 1 }, undefined, 2026), { year: 2026, month: 1, day: 1 });
});

test('preserves selected hours and minutes, using noon only for unknown times', () => {
  const birth = { year: 1970, month: 5, day: 13 };
  for (const time of [{ hour: 0, minute: 0 }, { hour: 15, minute: 37 }, { hour: 23, minute: 59 }]) {
    const date = makeBirthDate(birth, time);
    assert.equal(date.getHours(), time.hour);
    assert.equal(date.getMinutes(), time.minute);
    assert.equal(date.getDate(), 13);
  }
  const unknown = makeBirthDate(birth);
  assert.equal(unknown.getHours(), 12);
  assert.equal(unknown.getMinutes(), 0);
});
