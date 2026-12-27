import { useState } from "react";
import { Link } from "react-router-dom";
import Ticket from "../components/Ticket";
import { Empty, LoadError, Loading, Page } from "../components/ui";
import { useApi } from "../lib/api";
import { useAuth } from "../lib/auth";
import { hasStarted } from "../lib/format";

const TYPES = ["All", "Solo", "Duo", "Group"];

export default function Home() {
  const { user, openAuth } = useAuth();
  const { data: events, error, reload } = useApi("/events");
  const { data: passes } = useApi(user?.role === "student" ? "/passes" : null);
  const [type, setType] = useState("All");

  const owned = new Set(user?.role === "student" ? passes?.map((p) => p.event._id) : []);
  const upcoming = events?.filter((e) => !hasStarted(e)) ?? [];
  const shown = upcoming.filter((e) => type === "All" || e.type === type);
  const next = upcoming[0];

  return (
    <>
      <section className="overflow-hidden bg-torch">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:min-h-[30rem] md:grid-cols-[1.25fr_1fr] md:py-16">
          <div>
            <h1 className="text-[clamp(3.25rem,7.2vw,5.9rem)] leading-[0.92] font-black">
              Pick your event.
              <br />
              Get your pass.
            </h1>
            <p className="mt-6 max-w-md text-lg">
              Music, quizzes, cooking and more. Enrol before the places run out and your pass is ready straight away.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#events" className="btn">See all events</a>
              {user === null && <button className="btn-quiet" onClick={() => openAuth("register")}>Create an account</button>}
              {user?.role === "student" && <Link to="/passes" className="btn-quiet">My passes</Link>}
            </div>
          </div>
          {next && (
            <div className="deal mx-auto w-full max-w-sm rotate-3">
              <Link to={`/events/${next._id}`} className="ticket-shadow block">
                <Ticket event={next} owned={owned.has(next._id)} />
              </Link>
            </div>
          )}
        </div>
      </section>

      <Page>
        <div id="events" className="mb-8 flex scroll-mt-6 flex-wrap items-end justify-between gap-4">
          <h2 className="text-5xl">Coming up</h2>
          <div className="flex gap-1 rounded-md border border-line bg-white p-1" role="group" aria-label="Filter by team size">
            {TYPES.map((t) => (
              <button
                key={t}
                aria-pressed={type === t}
                onClick={() => setType(t)}
                className={`rounded px-3.5 py-1.5 font-semibold ${type === t ? "bg-ink text-white" : "hover:bg-paper"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        {error ? (
          <LoadError error={error} retry={reload} />
        ) : !events ? (
          <Loading />
        ) : shown.length === 0 ? (
          <Empty title={type === "All" ? "No events right now" : `No ${type.toLowerCase()} events right now`}>
            New events appear here as soon as the organisers add them.
          </Empty>
        ) : (
          <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((event) => (
              <li key={event._id}>
                <Link to={`/events/${event._id}`} className="ticket-shadow block h-full">
                  <Ticket event={event} owned={owned.has(event._id)} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Page>
    </>
  );
}
