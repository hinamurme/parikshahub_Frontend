import { Field, Select } from "./ui";

const ORDER = ["First preference", "Second preference", "Third preference"];

// Three distinct district preferences. A district chosen in one slot is
// disabled in the others, so duplicates cannot be selected.
export default function PreferencePicker({ value, onChange, districts, errors = [], disabled }) {
  return (
    <div className="grid grid-cols-3 gap-3 max-[800px]:grid-cols-1">
      {ORDER.map((label, index) => (
        <Field key={label} label={label} required error={errors[index]}>
          <Select
            disabled={disabled}
            value={value[index] || ""}
            placeholder="Select district"
            error={errors[index]}
            onChange={(event) => {
              const next = [...value];
              next[index] = event.target.value;
              onChange(next);
            }}
            options={districts.map((d) => [d.code, `${d.name}, ${d.state}`, value.includes(d.code) && value[index] !== d.code])}
          />
        </Field>
      ))}
    </div>
  );
}
