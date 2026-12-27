import { useState } from "react";
import { Empty, Field, FormError, Page } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function Contact() {
  const { user } = useAuth();
  const [error, setError] = useState(null);
  const [status, setStatus] = useState("idle");

  async function submit(e) {
    e.preventDefault();
    setStatus("sending");
    setError(null);
    try {
      await api("/messages", { method: "POST", body: Object.fromEntries(new FormData(e.currentTarget)) });
      setStatus("sent");
    } catch (err) {
      setError(err);
      setStatus("idle");
    }
  }

  return (
    <Page title="Contact the organisers" narrow>
      {status === "sent" ? (
        <Empty title="Message sent" action={<button className="btn" onClick={() => setStatus("idle")}>Send another</button>}>
          The organisers will reply to the email address you gave.
        </Empty>
      ) : (
        <form key={user?.id} onSubmit={submit} className="panel space-y-5 p-6 sm:p-8">
          <FormError>{error?.message}</FormError>
          <Field label="Name" name="name" autoComplete="name" defaultValue={user?.name} required error={error?.fields?.name} />
          <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} required error={error?.fields?.email} />
          <Field label="Message" name="body" as="textarea" rows={5} maxLength={2000} required error={error?.fields?.body} />
          <button className="btn w-full" disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send message"}</button>
        </form>
      )}
    </Page>
  );
}
