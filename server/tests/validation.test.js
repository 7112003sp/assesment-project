const {
  validateReadingInput,
  isValidDateString,
  duplicateSlotMessage,
} = require('../src/utils/validation');
const {
  getReportRanges,
  summarizeReadings,
  buildReports,
} = require('../src/utils/reports');

describe('Reading validation rules', () => {
  const today = '2026-10-15';

  test('requires a glucose value', () => {
    expect(
      validateReadingInput({ date: '2026-10-15', slot: 'Morning (fasting)', value: '' }, today)
    ).toEqual({ error: 'Please enter a glucose value.' });

    expect(
      validateReadingInput({ date: '2026-10-15', slot: 'Morning (fasting)', value: null }, today)
    ).toEqual({ error: 'Please enter a glucose value.' });
  });

  test('requires a whole number between 40 and 600', () => {
    expect(
      validateReadingInput({ date: '2026-10-15', slot: 'After lunch', value: 39 }, today)
    ).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });

    expect(
      validateReadingInput({ date: '2026-10-15', slot: 'After lunch', value: 601 }, today)
    ).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });

    expect(
      validateReadingInput({ date: '2026-10-15', slot: 'After lunch', value: 120.5 }, today)
    ).toEqual({ error: 'Value must be between 40 and 600 mg/dl.' });

    expect(
      validateReadingInput({ date: '2026-10-15', slot: 'After lunch', value: 40 }, today)
    ).toEqual({ error: null, parsedValue: 40 });

    expect(
      validateReadingInput({ date: '2026-10-15', slot: 'After lunch', value: '600' }, today)
    ).toEqual({ error: null, parsedValue: 600 });
  });

  test('rejects future dates and invalid calendar dates', () => {
    expect(
      validateReadingInput({ date: '2026-10-16', slot: 'After lunch', value: 120 }, today)
    ).toEqual({ error: 'Date cannot be in the future.' });

    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-10-15')).toBe(true);
  });

  test('formats duplicate slot message naturally', () => {
    expect(duplicateSlotMessage('After lunch')).toBe(
      'You already have an After lunch reading for this date.'
    );
    expect(duplicateSlotMessage('Morning (fasting)')).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });
});

describe('Report calculations', () => {
  test('computes daily, month-to-date, and previous month ranges', () => {
    const ranges = getReportRanges('2026-10-15');
    expect(ranges.daily).toEqual({
      start: '2026-10-15',
      end: '2026-10-15',
      label: '15 Oct 2026',
    });
    expect(ranges.monthToDate).toEqual({
      start: '2026-10-01',
      end: '2026-10-15',
      label: '1 Oct – 15 Oct 2026',
    });
    expect(ranges.monthly).toEqual({
      start: '2026-09-01',
      end: '2026-09-30',
      label: '1 Sep – 30 Sep 2026',
    });
  });

  test('handles January -> previous year December rollover', () => {
    const ranges = getReportRanges('2026-01-10');
    expect(ranges.monthly).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
      label: '1 Dec – 31 Dec 2025',
    });
  });

  test('summarizes stats rounded to 1 decimal and handles empty state', () => {
    expect(summarizeReadings([])).toEqual({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });

    const stats = summarizeReadings([
      { value: 100 },
      { value: 145 },
      { value: 121 },
    ]);
    expect(stats).toEqual({
      count: 3,
      highest: 145,
      lowest: 100,
      average: 122,
    });

    const rounded = summarizeReadings([
      { value: 101 },
      { value: 102 },
      { value: 104 },
    ]);
    expect(rounded.average).toBe(102.3);
  });

  test('buildReports sorts daily readings by slot order', () => {
    const rows = [
      { id: 1, date: '2026-10-15', slot: 'After dinner', value: 150 },
      { id: 2, date: '2026-10-15', slot: 'Morning (fasting)', value: 95 },
      { id: 3, date: '2026-10-02', slot: 'After lunch', value: 140 },
      { id: 4, date: '2026-09-20', slot: 'After breakfast', value: 160 },
    ];

    const report = buildReports(rows, '2026-10-15');
    expect(report.daily.count).toBe(2);
    expect(report.daily.readings.map((r) => r.slot)).toEqual([
      'Morning (fasting)',
      'After dinner',
    ]);
    expect(report.monthToDate.count).toBe(3);
    expect(report.monthToDate.average).toBe(128.3);
    expect(report.monthly.count).toBe(1);
    expect(report.monthly.highest).toBe(160);
  });
});
