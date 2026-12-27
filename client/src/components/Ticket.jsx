import Artwork from "./Artwork";
import { hasStarted, dayMonth, placesLeft, time, weekday } from "../lib/format";

function Places({ event }) {
  const left = placesLeft(event);
  const label = hasStarted(event) ? "Closed" : left === 0 ? "Full" : `${left} left`;
  return (
    <div className="text-right">
      <p className={`font-semibold ${left <= 5 ? "text-crest" : ""}`}>{label}</p>
      <div className="mt-1.5 h-1.5 w-20 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="h-full bg-teal" style={{ width: `${Math.min(100, (event.enrolled / event.capacity) * 100)}%` }} />
      </div>
    </div>
  );
}

/** An event drawn as an admission ticket. `stub` replaces the part below the tear line. */
export default function Ticket({ event, owned, stub }) {
  return (
    <article className="ticket flex h-full flex-col">
      <div className="relative">
        <Artwork name={event.artwork} sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="w-full" />
        {owned && (
          <span className="absolute top-3 left-3 rounded bg-torch px-2.5 py-1 text-sm font-bold">You're in</span>
        )}
      </div>
      <div className="flex-1 px-5 pt-4 pb-5">
        <h3 className="text-3xl">{event.title}</h3>
        <p className="mt-2 text-muted">
          {event.type}, {event.venue}
        </p>
      </div>
      <div className="ticket-stub flex items-center justify-between gap-3 px-1">
        {stub ?? (
          <>
            <p className="leading-tight">
              <span className="font-display text-2xl font-extrabold">{dayMonth(event.startsAt)}</span>
              <br />
              <span className="text-sm text-muted">
                {weekday(event.startsAt)}, {time(event.startsAt)}
              </span>
            </p>
            <Places event={event} />
          </>
        )}
      </div>
    </article>
  );
}
