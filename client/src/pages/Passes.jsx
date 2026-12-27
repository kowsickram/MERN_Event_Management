import { useState } from "react";
import { Link } from "react-router-dom";
import Ticket from "../components/Ticket";
import { Confirm, Empty, LoadError, Loading, Page } from "../components/ui";
import { api, useApi } from "../lib/api";
import { useAuth } from "../lib/auth";
import { dayMonth, hasStarted, time } from "../lib/format";
import { useToast } from "../lib/toast";

export default function Passes() {
  const { user } = useAuth();
  const { data: passes, error, reload } = useApi("/passes");
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function cancel() {
    setBusy(true);
    try {
      await api(`/events/${cancelling.event._id}/enroll`, { method: "DELETE" });
      toast(`Your place at ${cancelling.event.title} is cancelled.`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
    setCancelling(null);
  }

  return (
    <Page title="My passes">
      {error ? (
        <LoadError error={error} retry={reload} />
      ) : !passes ? (
        <Loading />
      ) : passes.length === 0 ? (
        <Empty title="No passes yet" action={<Link className="btn" to="/">Browse events</Link>}>
          Enrol in an event and your pass will show up here.
        </Empty>
      ) : (
        <>
          <p className="-mt-3 mb-8 text-lg text-muted">Show the code at the entrance. Passes are in the name of {user.name}.</p>
          <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {passes.map((pass) => (
              <li key={pass._id} className="flex flex-col">
                <div className="ticket-shadow flex-1">
                  <Ticket
                    event={pass.event}
                    stub={
                      <>
                        <p className="font-display text-3xl font-extrabold tracking-[0.12em]">{pass.code}</p>
                        <p className="text-right text-sm leading-tight font-semibold">
                          {dayMonth(pass.event.startsAt)}
                          <br />
                          {time(pass.event.startsAt)}
                        </p>
                      </>
                    }
                  />
                </div>
                <div className="mt-3 flex gap-5 px-1 font-semibold">
                  <Link to={`/events/${pass.event._id}`} className="underline underline-offset-4">Event details</Link>
                  {!hasStarted(pass.event) && (
                    <button className="text-crest underline underline-offset-4" onClick={() => setCancelling(pass)}>
                      Cancel my place
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {cancelling && (
        <Confirm title="Cancel your place?" confirmLabel="Cancel my place" busy={busy} onConfirm={cancel} onClose={() => setCancelling(null)}>
          Your place at {cancelling.event.title} goes back to other students. You can enrol again if there's still room.
        </Confirm>
      )}
    </Page>
  );
}
