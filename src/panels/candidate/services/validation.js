// Three distinct district preferences (mirrors the backend validator).
export function validatePreferences(value) {
  const errors = [0, 1, 2].map((i) => (value[i] ? "" : "Required"));
  if (!errors.some(Boolean) && new Set(value).size !== 3) errors[2] = "Preferences must be different";
  return errors;
}
