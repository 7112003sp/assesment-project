const { ALLOWED_SLOTS } = require('./validation');

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDisplayDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function formatRangeLabel(startStr, endStr) {
  const [sYear, sMonth, sDay] = startStr.split('-').map(Number);
  const [eYear, eMonth, eDay] = endStr.split('-').map(Number);

  if (sYear === eYear) {
    return `${sDay} ${MONTHS[sMonth - 1]} – ${eDay} ${MONTHS[eMonth - 1]} ${eYear}`;
  }
  return `${sDay} ${MONTHS[sMonth - 1]} ${sYear} – ${eDay} ${MONTHS[eMonth - 1]} ${eYear}`;
}

/**
 * Given a selected YYYY-MM-DD date, computes the 3 report windows:
 * - daily: selected date
 * - monthToDate: 1st of selected date's month to selected date
 * - monthly: whole previous calendar month
 */
function getReportRanges(selectedDateStr) {
  const [year, month] = selectedDateStr.split('-').map(Number);

  const mtdStart = `${year}-${pad2(month)}-01`;

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDayOfPrevMonth = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const prevStart = `${prevYear}-${pad2(prevMonth)}-01`;
  const prevEnd = `${prevYear}-${pad2(prevMonth)}-${pad2(lastDayOfPrevMonth)}`;

  return {
    daily: {
      start: selectedDateStr,
      end: selectedDateStr,
      label: formatDisplayDate(selectedDateStr),
    },
    monthToDate: {
      start: mtdStart,
      end: selectedDateStr,
      label: formatRangeLabel(mtdStart, selectedDateStr),
    },
    monthly: {
      start: prevStart,
      end: prevEnd,
      label: formatRangeLabel(prevStart, prevEnd),
    },
  };
}

/**
 * Computes highest, lowest, average (rounded to 1 decimal), and count.
 */
function summarizeReadings(rows) {
  if (!rows || rows.length === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  let highest = rows[0].value;
  let lowest = rows[0].value;
  let sum = 0;

  for (const row of rows) {
    if (row.value > highest) highest = row.value;
    if (row.value < lowest) lowest = row.value;
    sum += row.value;
  }

  return {
    count: rows.length,
    highest,
    lowest,
    average: Number((sum / rows.length).toFixed(1)),
  };
}

function sortReadingsBySlot(rows) {
  return [...rows].sort(
    (a, b) => ALLOWED_SLOTS.indexOf(a.slot) - ALLOWED_SLOTS.indexOf(b.slot)
  );
}

/**
 * Builds the full report payload from rows covering [monthly.start, daily.end].
 */
function buildReports(rows, selectedDateStr) {
  const ranges = getReportRanges(selectedDateStr);

  const dailyRows = sortReadingsBySlot(
    rows.filter((r) => r.date === ranges.daily.start)
  );
  const mtdRows = rows.filter(
    (r) => r.date >= ranges.monthToDate.start && r.date <= ranges.monthToDate.end
  );
  const monthlyRows = rows.filter(
    (r) => r.date >= ranges.monthly.start && r.date <= ranges.monthly.end
  );

  return {
    selectedDate: selectedDateStr,
    daily: {
      label: ranges.daily.label,
      ...summarizeReadings(dailyRows),
      readings: dailyRows,
    },
    monthToDate: {
      label: ranges.monthToDate.label,
      ...summarizeReadings(mtdRows),
    },
    monthly: {
      label: ranges.monthly.label,
      ...summarizeReadings(monthlyRows),
    },
  };
}

module.exports = {
  formatDisplayDate,
  formatRangeLabel,
  getReportRanges,
  summarizeReadings,
  sortReadingsBySlot,
  buildReports,
};
