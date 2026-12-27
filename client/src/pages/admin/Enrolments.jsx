import { ArrowLeft, Download } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Confirm, Empty, LoadError, Loading, Page } from "../../components/ui";
import { api, useApi } from "../../lib/api";
import { fullDate, time } from "../../lib/format";
import { downloadReport } from "../../lib/report";
import { useToast } from "../../lib/toast";

export default function Enrolments() {
  const { id } = useParams();
  const { data, error, reload } = useApi(`/events/${id}/enrollments`);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  if (error) return <Page title="Enrolments"><LoadError error={error} retry={reload} /></Page>;
  if (!data) return <Page title="Enrolments"><Loading /></Page>;
  const { event, enrollments } = data;

  async function remove() {
    setBusy(true);
    try {
      await api(`/events/${id}/enrollments/${removing._id}`, { method: "DELETE" });
      toast("Student removed.");
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
    setRemoving(null);
  }

  const download = () =>
    downloadReport(event, enrollments).catch(() => toast("The PDF couldn't be created. Please try again.", "error"));

  return (
    <Page
      title={event.title}
      action={
        <button className="btn" disabled={!enrollments.length} onClick={download}>
          <Download size={18} /> Download PDF
        </button>
      }
    >
      <p className="-mt-3 mb-6 text-lg text-muted">
        {fullDate(event.startsAt)}, {time(event.startsAt)}. {enrollments.length} of {event.capacity} places taken.
      </p>
      {enrollments.length === 0 ? (
        <Empty title="Nobody has enrolled yet">Students appear here as soon as they enrol.</Empty>
      ) : (
        <div className="panel overflow-x-auto" tabIndex={0} role="region" aria-label="Enrolled students">
          <table className="w-full min-w-3xl text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr>
                {["Name", "Register no.", "Department", "Phone", "Pass"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                ))}
                <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {enrollments.map((item) => (
                <tr key={item._id}>
                  <td className="px-4 py-3">
                    <span className="font-semibold">{item.student?.name ?? "Deleted account"}</span>
                    <br />
                    <span className="text-sm text-muted">{item.student?.college}</span>
                  </td>
                  <td className="px-4 py-3">{item.student?.regNo}</td>
                  <td className="px-4 py-3">{item.student?.department}</td>
                  <td className="px-4 py-3">{item.student?.phone}</td>
                  <td className="px-4 py-3 font-semibold tracking-wider">{item.code}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="font-semibold text-crest underline underline-offset-4" onClick={() => setRemoving(item)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Link to="/admin" className="mt-8 inline-flex items-center gap-2 font-semibold hover:underline">
        <ArrowLeft size={18} /> Dashboard
      </Link>
      {removing && (
        <Confirm title="Remove this student?" confirmLabel="Remove student" cancelLabel="Keep them" busy={busy} onConfirm={remove} onClose={() => setRemoving(null)}>
          {removing.student?.name ?? "This student"} loses their pass, and the place opens up for someone else.
        </Confirm>
      )}
    </Page>
  );
}
