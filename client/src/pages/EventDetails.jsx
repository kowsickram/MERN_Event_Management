import { ArrowLeft, CalendarDays, MapPin, Users } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Artwork from "../components/Artwork";
import { LoadError, Loading, Page } from "../components/ui";
import { api, useApi } from "../lib/api";
import { useAuth } from "../lib/auth";
import { fullDate, hasStarted, placesLeft, time } from "../lib/format";
import { useToast } from "../lib/toast";

function EnrolButton({ event, owned, reload }) {
  const { user, setUser, openAuth } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (user?.role === "admin") {
    return <Link className="btn w-full" to={`/admin/events/${event._id}`}>See who's enrolled</Link>;
  }
  if (owned) return <Link className="btn w-full" to="/passes">View your pass</Link>;
  if (hasStarted(event)) return <button className="btn w-full" disabled>Enrolment closed</button>;
  if (placesLeft(event) === 0) return <button className="btn w-full" disabled>Event full</button>;
  if (!user) {
    return (
      <button className="btn w-full" onClick={() => openAuth("login")}>
        Sign in to enrol
      </button>
    );
  }

  async function enrol() {
    setBusy(true);
    try {
      await api(`/events/${event._id}/enroll`, { method: "POST" });
      toast(`You're in! Your pass for ${event.title} is ready.`);
      navigate("/passes");
    } catch (err) {
      toast(err.message, "error");
      if (err.status === 401) {
        setUser(null);
        openAuth("login");
      }
      reload();
      setBusy(false);
    }
  }
  return (
    <button className="btn w-full" disabled={busy} onClick={enrol}>
      {busy ? "Enrolling…" : "Enrol"}
    </button>
  );
}

export default function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: event, error, reload } = useApi(`/events/${id}`);
  const { data: passes } = useApi(user?.role === "student" ? "/passes" : null);

  if (error) return <Page><LoadError error={error} retry={reload} /></Page>;
  if (!event) return <Page><Loading /></Page>;

  const owned = user?.role === "student" && passes?.some((p) => p.event._id === id);
  const facts = [
    [CalendarDays, fullDate(event.startsAt), time(event.startsAt)],
    [MapPin, event.venue, "Venue"],
    [Users, `${placesLeft(event)} of ${event.capacity} places left`, `${event.type} event`],
  ];
  return (
    <Page>
      <title>{`${event.title} · RVS Events`}</title>
      <Link to="/" className="mb-6 inline-flex items-center gap-2 font-semibold hover:underline">
        <ArrowLeft size={18} /> All events
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-12">
        <div>
          <Artwork name={event.artwork} sizes="(min-width: 1024px) 680px, 100vw" className="w-full rounded-lg" />
          <h1 className="mt-7 text-6xl break-words sm:text-7xl">{event.title}</h1>
          <p className="mt-4 max-w-[62ch] text-lg whitespace-pre-line">{event.description}</p>
        </div>
        <aside className="panel h-fit p-6 lg:sticky lg:top-6">
          <ul className="mb-6 space-y-5">
            {facts.map(([Icon, main, sub]) => (
              <li key={sub} className="flex gap-3">
                <Icon size={20} className="mt-0.5 shrink-0 text-crest" aria-hidden="true" />
                <p className="leading-snug">
                  <span className="font-semibold">{main}</span>
                  <br />
                  <span className="text-muted">{sub}</span>
                </p>
              </li>
            ))}
          </ul>
          <EnrolButton event={event} owned={owned} reload={reload} />
        </aside>
      </div>
    </Page>
  );
}
