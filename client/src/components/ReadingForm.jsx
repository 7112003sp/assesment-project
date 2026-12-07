import { useEffect, useState } from 'react';
import { TIME_SLOTS, getTodayDateString } from '../api';

export default function ReadingForm({ editingReading, onSave, onCancelEdit }) {
  const today = getTodayDateString();
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState(TIME_SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setDate(today);
      setSlot(TIME_SLOTS[0]);
      setValue('');
      setError('');
    }
  }, [editingReading, today]);

  function validateClient() {
    if (value.trim() === '') {
      return 'Please enter a glucose value.';
    }
    const num = Number(value);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      return 'Value must be between 40 and 600 mg/dl.';
    }
    if (!date) {
      return 'Please select a valid date.';
    }
    if (date > getTodayDateString()) {
      return 'Date cannot be in the future.';
    }
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const clientError = validateClient();
    if (clientError) {
      setError(clientError);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        date,
        slot,
        value: Number(value),
      });
      if (!editingReading) {
        setValue('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <h2>{editingReading ? 'Edit Reading' : 'Add Glucose Reading'}</h2>

      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="reading-slot">Time Slot</label>
          <select
            id="reading-slot"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
          >
            {TIME_SLOTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="reading-value">Glucose Value (mg/dl)</label>
          <input
            id="reading-value"
            type="number"
            placeholder="40 – 600"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>

        <div className="btn-row">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editingReading ? 'Update Reading' : 'Save Reading'}
          </button>

          {editingReading && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancelEdit}
              disabled={saving}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
