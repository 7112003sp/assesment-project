const ALLOWED_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Returns today's local date as YYYY-MM-DD (avoids UTC timezone shift).
 */
function getTodayDateString(now = new Date()) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * Checks that a string is a real calendar date in YYYY-MM-DD format.
 */
function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() + 1 === month &&
    d.getUTCDate() === day
  );
}

/**
 * Validates reading input against assignment rules.
 * Returns { error: string | null, parsedValue?: number }.
 */
function validateReadingInput({ date, slot, value }, today = getTodayDateString()) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { error: 'Please enter a glucose value.' };
  }

  const parsedValue = Number(value);
  if (!Number.isInteger(parsedValue) || parsedValue < 40 || parsedValue > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  if (!isValidDateString(date)) {
    return { error: 'Please select a valid date.' };
  }

  if (date > today) {
    return { error: 'Date cannot be in the future.' };
  }

  if (!ALLOWED_SLOTS.includes(slot)) {
    return { error: 'Please select a valid time slot.' };
  }

  return { error: null, parsedValue };
}

/**
 * Formats the duplicate-slot message cleanly (e.g. "an After lunch" / "a Morning (fasting)").
 */
function duplicateSlotMessage(slot) {
  const article = /^[AEIOU]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

module.exports = {
  ALLOWED_SLOTS,
  getTodayDateString,
  isValidDateString,
  validateReadingInput,
  duplicateSlotMessage,
};
