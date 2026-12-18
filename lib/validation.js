// Schema checker used by the validate() middleware (request bodies) and by the service (query strings).
// Rule keys: type (string | number | integer | date | enum | array), required, min, max, values (enum and array), label.
// For an array, min and max are the number of chosen values (for example, checkboxes with the same name).
function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

function rangeMessage(label, rule, unit = '') {
  const hasMin = rule.min !== undefined;
  const hasMax = rule.max !== undefined;
  if (hasMin && hasMax) return `${label} must be between ${rule.min} and ${rule.max}${unit}`;
  if (hasMin) return `${label} must be at least ${rule.min}${unit}`;
  return `${label} must be at most ${rule.max}${unit}`;
}

function checkField(rule, label, text) {
  switch (rule.type) {
    case 'string': {
      if ((rule.min !== undefined && text.length < rule.min) || (rule.max !== undefined && text.length > rule.max)) {
        return { error: rangeMessage(label, rule, ' characters') };
      }
      return { value: text };
    }
    case 'number':
    case 'integer': {
      const integer = rule.type === 'integer';
      const pattern = integer ? /^-?\d+$/ : /^-?\d+(\.\d+)?$/;
      if (!pattern.test(text)) return { error: `${label} must be a ${integer ? 'whole number' : 'number'}` };
      const value = Number(text);
      if ((rule.min !== undefined && value < rule.min) || (rule.max !== undefined && value > rule.max)) {
        return { error: rangeMessage(label, rule) };
      }
      return { value };
    }
    case 'date': {
      if (!isRealDate(text)) return { error: `${label} must be a real date in YYYY-MM-DD format` };
      if ((rule.min !== undefined && text < rule.min) || (rule.max !== undefined && text > rule.max)) {
        return { error: rangeMessage(label, rule) };
      }
      return { value: text };
    }
    case 'enum': {
      if (!rule.values.includes(text)) return { error: `${label} must be one of: ${rule.values.join(', ')}` };
      return { value: text };
    }
    default:
      throw new Error(`Unknown schema type: ${rule.type}`);
  }
}

// Returns { ok, values, errors }. Optional fields that are empty are left out of `values`.
function check(schema, raw = {}) {
  const values = {};
  const errors = {};

  for (const [field, rule] of Object.entries(schema)) {
    const label = rule.label || field;
    const input = raw[field];

    if (rule.type === 'array') {
      const list = [...new Set((Array.isArray(input) ? input : [input])
        .filter(value => value !== undefined && value !== null)
        .map(value => String(value).trim())
        .filter(Boolean))];
      if (list.length === 0) {
        if (rule.required) errors[field] = `${label}: choose at least ${rule.min ?? 1}`;
      } else if (list.some(value => !rule.values.includes(value))) {
        errors[field] = `${label} must only contain: ${rule.values.join(', ')}`;
      } else if ((rule.min !== undefined && list.length < rule.min) || (rule.max !== undefined && list.length > rule.max)) {
        errors[field] = `${label}: choose ${rule.max === undefined ? `at least ${rule.min}` : `between ${rule.min ?? 0} and ${rule.max}`}`;
      } else {
        values[field] = list;
      }
      continue;
    }

    if (Array.isArray(input)) {
      errors[field] = `${label} must be a single value`;
      continue;
    }

    const text = input === undefined || input === null ? '' : String(input).trim();
    if (text === '') {
      if (rule.required) errors[field] = `${label} is required`;
      continue;
    }

    const result = checkField(rule, label, text);
    if (result.error) errors[field] = result.error;
    else values[field] = result.value;
  }

  return { ok: Object.keys(errors).length === 0, values, errors };
}

module.exports = { check, isRealDate };
