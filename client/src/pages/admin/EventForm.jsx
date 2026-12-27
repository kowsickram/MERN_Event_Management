import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Artwork, { PHOTOS } from "../../components/Artwork";
import { Field, FormError, LoadError, Loading, Page } from "../../components/ui";
import { api, useApi } from "../../lib/api";
import { toLocalInput } from "../../lib/format";
import { useToast } from "../../lib/toast";

export default function EventForm() {
  const { id } = useParams();
  const { data: event, error: loadError } = useApi(id ? `/events/${id}` : null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const fields = error?.fields ?? {};
  const title = id ? "Edit event" : "Add event";

  if (loadError) return <Page title={title}><LoadError error={loadError} /></Page>;
  if (id && !event) return <Page title={title}><Loading /></Page>;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    body.startsAt = new Date(body.startsAt).toISOString();
    try {
      await api(id ? `/events/${id}` : "/events", { method: id ? "PUT" : "POST", body });
      toast(id ? "Changes saved." : `${body.title} is live.`);
      navigate("/admin");
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <Page title={title} narrow>
      <form onSubmit={submit} className="panel grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
        <Field className="sm:col-span-2" label="Title" name="title" maxLength={80} defaultValue={event?.title} required error={fields.title} />
        <Field className="sm:col-span-2" label="Description" name="description" as="textarea" rows={4} maxLength={1000} defaultValue={event?.description} required error={fields.description} />
        <Field label="Date and time" name="startsAt" type="datetime-local" defaultValue={event && toLocalInput(event.startsAt)} required error={fields.startsAt} />
        <Field label="Venue" name="venue" maxLength={80} defaultValue={event?.venue} required error={fields.venue} />
        <Field label="Who takes part" name="type" as="select" defaultValue={event?.type ?? "Solo"} error={fields.type}>
          <option>Solo</option>
          <option>Duo</option>
          <option>Group</option>
        </Field>
        <Field label="Places" name="capacity" type="number" min={1} max={5000} defaultValue={event?.capacity ?? 30} required error={fields.capacity} hint={event?.enrolled ? `${event.enrolled} already enrolled` : undefined} />
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 font-semibold">Photo</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(PHOTOS).map(([key, { label }]) => (
              <label key={key} className="cursor-pointer rounded-md outline-offset-2 has-checked:outline-3 has-checked:outline-crest has-focus-visible:outline-3 has-focus-visible:outline-teal">
                <input type="radio" name="artwork" value={key} defaultChecked={key === (event?.artwork ?? "music")} className="sr-only" />
                <Artwork name={key} alt={label} sizes="160px" className="w-full rounded-md" />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-5 sm:col-span-2">
          <FormError>{error?.message}</FormError>
          <div className="flex gap-3">
            <button className="btn flex-1" disabled={busy}>{busy ? "Saving…" : id ? "Save changes" : "Add event"}</button>
            <Link className="btn-quiet" to="/admin">Cancel</Link>
          </div>
        </div>
      </form>
    </Page>
  );
}
