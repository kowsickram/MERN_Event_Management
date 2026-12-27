import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import Artwork from "../../components/Artwork";
import { Confirm, Empty, LoadError, Loading, Page } from "../../components/ui";
import { api, useApi } from "../../lib/api";
import { dayMonth, hasStarted, time } from "../../lib/format";
import { useToast } from "../../lib/toast";

export default function Dashboard() {
  const { data: events, error, reload } = useApi("/events");
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function remove() {
    setBusy(true);
    try {
      await api(`/events/${deleting._id}`, { method: "DELETE" });
      toast(`${deleting.title} deleted.`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
    setDeleting(null);
  }

  const enrolled = events?.reduce((sum, e) => sum + e.enrolled, 0);
  const upcoming = events?.filter((e) => !hasStarted(e)).length;

  return (
    <Page title="Dashboard" action={<Link className="btn" to="/admin/events/new"><Plus size={18} /> Add event</Link>}>
      {error ? (
        <LoadError error={error} retry={reload} />
      ) : !events ? (
        <Loading />
      ) : events.length === 0 ? (
        <Empty title="No events yet" action={<Link className="btn" to="/admin/events/new">Add the first event</Link>}>
          Students can enrol as soon as you add one.
        </Empty>
      ) : (
        <>
          <p className="-mt-3 mb-6 text-lg text-muted">
            {upcoming} upcoming {upcoming === 1 ? "event" : "events"}, {enrolled} {enrolled === 1 ? "enrolment" : "enrolments"} in total.
          </p>
          <ul className="panel divide-y divide-line">
            {events.map((event) => (
              <li key={event._id} className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4">
                <Artwork name={event.artwork} sizes="96px" className="w-24 rounded" />
                <div className="min-w-0 flex-1 basis-48">
                  <Link to={`/admin/events/${event._id}`} className="font-display text-2xl leading-tight font-extrabold hover:underline">
                    {event.title}
                  </Link>
                  <p className="text-muted">
                    {dayMonth(event.startsAt)}, {time(event.startsAt)}, {event.venue}
                  </p>
                </div>
                <p className="w-28">
                  <span className="font-semibold">{event.enrolled}</span> of {event.capacity}
                  <br />
                  <span className="text-sm text-muted">{hasStarted(event) ? "enrolled, closed" : event.enrolled >= event.capacity ? "enrolled, full" : "enrolled"}</span>
                </p>
                <div className="ml-auto flex gap-1">
                  <Link to={`/admin/events/${event._id}/edit`} aria-label={`Edit ${event.title}`} className="rounded p-2.5 hover:bg-paper">
                    <Pencil size={18} />
                  </Link>
                  <button aria-label={`Delete ${event.title}`} className="rounded p-2.5 text-crest hover:bg-crest/10" onClick={() => setDeleting(event)}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {deleting && (
        <Confirm title={`Delete ${deleting.title}?`} confirmLabel="Delete event" busy={busy} onConfirm={remove} onClose={() => setDeleting(null)}>
          {deleting.enrolled > 0
            ? `This also cancels ${deleting.enrolled} ${deleting.enrolled === 1 ? "student's pass" : "students' passes"}. It can't be undone.`
            : "Nobody has enrolled yet. This can't be undone."}
        </Confirm>
      )}
    </Page>
  );
}
