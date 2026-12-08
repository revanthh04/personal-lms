export class FormError extends Error {}

export function field(form: FormData, name: string, limit = 150, required = true) {
  const value = form.get(name);
  if (typeof value !== "string" || value.length > limit || (required && !value.trim())) {
    throw new FormError(`Please check the ${name.replaceAll("_", " ")} field.`);
  }
  return value.trim();
}

export function numberField(form: FormData, name: string, min: number, max: number) {
  const raw = field(form, name, 10);
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new FormError(`Choose a ${name.replaceAll("_"," ")} between ${min} and ${max}.`);
  }
  return value;
}

export function deadline(form: FormData) {
  const raw = field(form, "deadline", 25);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) throw new FormError("Enter a UTC date and time.");
  const date = new Date(raw + ":00Z");
  if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) throw new FormError("Choose a future deadline.");
  return date.toISOString();
}
