const RULES = {
  episodes: { label: 'Number of episodes', min: 1, max: 10000, integer: true },
  episodeLengthMin: { label: 'Episode length', min: 1, max: 600, integer: true },
  hoursPerDay: { label: 'Hours per day', min: 0.5, max: 24, integer: false }
};

function validateInput(raw) {
  const values = {};
  const errors = {};

  for (const [field, rule] of Object.entries(RULES)) {
    const text = raw[field] == null ? '' : String(raw[field]).trim();
    if (text === '') {
      errors[field] = `${rule.label} is required`;
      continue;
    }

    const value = Number(text);
    if (!Number.isFinite(value) || (rule.integer && !Number.isInteger(value))) {
      errors[field] = `${rule.label} must be a ${rule.integer ? 'whole number' : 'number'}`;
    } else if (value < rule.min || value > rule.max) {
      errors[field] = `${rule.label} must be between ${rule.min} and ${rule.max}`;
    } else {
      values[field] = value;
    }
  }

  const startDate = raw.startDate == null ? '' : String(raw.startDate).trim();
  if (startDate === '') {
    errors.startDate = 'Start date is required';
  } else if (!isValidDate(startDate)) {
    errors.startDate = 'Enter a real date in YYYY-MM-DD format';
  } else {
    values.startDate = startDate;
  }

  return { ok: Object.keys(errors).length === 0, values, errors };
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

module.exports = { validateInput };
