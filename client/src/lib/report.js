import { fullDate, time } from "./format";

/** Downloads the enrolment list. The PDF code is loaded only when needed. */
export async function downloadReport(event, enrollments) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF();
  doc.setFont("helvetica", "bold").setFontSize(18);
  const title = doc.splitTextToSize(event.title, 180);
  doc.text(title, 14, 20);
  const y = 20 + title.length * 8;
  doc.setFont("helvetica", "normal").setFontSize(10);
  doc.text(`${fullDate(event.startsAt)}, ${time(event.startsAt).replace(/\u202f/g, " ")}`, 14, y);
  doc.text(`${enrollments.length} of ${event.capacity} places taken`, 14, y + 6);
  autoTable(doc, {
    startY: y + 12,
    head: [["#", "Name", "Register no.", "Department", "College", "Phone", "Pass"]],
    body: enrollments.map(({ student, code }, i) => [i + 1, student?.name ?? "Deleted account", student?.regNo, student?.department, student?.college, student?.phone, code]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [140, 20, 68] },
  });
  doc.save(`${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-enrolments.pdf`);
}
