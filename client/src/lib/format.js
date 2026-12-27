const format = (options) => (value) => new Intl.DateTimeFormat("en-IN", options).format(new Date(value));

export const weekday = format({ weekday: "short" });
export const dayMonth = format({ day: "numeric", month: "short" });
export const time = format({ hour: "numeric", minute: "2-digit" });
export const fullDate = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const hasStarted = (event) => new Date(event.startsAt) <= new Date();
export const placesLeft = (event) => Math.max(0, event.capacity - event.enrolled);

/** The value a datetime-local input expects, in the viewer's own time zone. */
export function toLocalInput(value) {
  const date = new Date(value);
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
