import { Empty, LoadError, Loading, Page } from "../../components/ui";
import { useApi } from "../../lib/api";
import { dayMonth, time } from "../../lib/format";

export default function Messages() {
  const { data: messages, error, reload } = useApi("/messages");
  return (
    <Page title="Messages">
      {error ? (
        <LoadError error={error} retry={reload} />
      ) : !messages ? (
        <Loading />
      ) : messages.length === 0 ? (
        <Empty title="No messages">Questions sent from the contact page appear here.</Empty>
      ) : (
        <ul className="panel divide-y divide-line">
          {messages.map((m) => (
            <li key={m._id} className="p-5">
              <div className="flex flex-wrap justify-between gap-x-4">
                <p className="font-semibold">
                  {m.name}{" "}
                  <a href={`mailto:${m.email}`} className="font-normal underline underline-offset-4">{m.email}</a>
                </p>
                <p className="text-muted">{dayMonth(m.createdAt)}, {time(m.createdAt)}</p>
              </div>
              <p className="mt-2 max-w-[70ch] break-words whitespace-pre-line">{m.body}</p>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
