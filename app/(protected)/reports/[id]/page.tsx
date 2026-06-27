import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatBytes, formatDate, statusLabel } from "@/lib/reports/format";
import type { PreviewRow } from "@/lib/reports/types";

type ReportDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ReportDetailPage({ params }: ReportDetailPageProps) {
  const { id } = await params;
  const report = await getReport(id);

  if (!report) {
    notFound();
  }

  return (
    <section>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link className="text-sm font-medium text-muted hover:text-ink" href="/reports">
            Back to reports
          </Link>
          <h2 className="mt-3 text-2xl font-semibold text-ink">
            {report.report_name ?? "Untitled report"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Use the analysis assistant to summarize preview data and generate
            supported dashboard drafts.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <span className="inline-flex w-fit rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink shadow-sm ring-1 ring-line">
            {statusLabel(report.processing_status)}
          </span>
          <Link
            className="inline-flex rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-black"
            href={`/reports/${report.id}/analyze`}
          >
            Analyze report
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="rounded-lg border border-line bg-white p-6 shadow-soft">
          <h3 className="text-base font-semibold text-ink">Preview</h3>
          <PreviewPanel report={report} />
        </div>

        <aside className="rounded-lg border border-line bg-white p-6 shadow-soft">
          <h3 className="text-base font-semibold text-ink">Report details</h3>
          <dl className="mt-5 space-y-4 text-sm">
            <Detail label="Report type" value={report.report_type ?? "Not set"} />
            <Detail label="Report date" value={formatDate(report.report_date)} />
            <Detail label="Uploaded" value={formatDate(report.created_at)} />
            <Detail label="Original file" value={report.original_file_name} />
            <Detail label="File type" value={report.file_type ?? "Unknown"} />
            <Detail label="File size" value={formatBytes(report.file_size)} />
            <Detail label="MIME type" value={report.mime_type ?? "Unknown"} />
          </dl>
          {report.notes ? (
            <div className="mt-6 border-t border-line pt-5">
              <h4 className="text-sm font-semibold text-ink">Notes</h4>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">
                {report.notes}
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </section>
  );
}

type UploadedReport = {
  id: string;
  report_name: string | null;
  report_type: string | null;
  report_date: string | null;
  notes: string | null;
  original_file_name: string;
  file_type: string | null;
  mime_type: string | null;
  file_size: number | null;
  processing_status: string | null;
  preview_rows: PreviewRow[] | null;
  preview_error: string | null;
  created_at: string;
};

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 break-words text-ink">{value}</dd>
    </div>
  );
}

function PreviewPanel({ report }: { report: UploadedReport }) {
  if (report.file_type === "PDF") {
    return (
      <p className="mt-4 rounded-md border border-line bg-panel px-4 py-3 text-sm leading-6 text-muted">
        PDF table extraction will be handled in Phase 1C.
      </p>
    );
  }

  if (report.processing_status === "preview_failed") {
    return (
      <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
        {report.preview_error ?? "Preview could not be generated."}
      </p>
    );
  }

  if (!report.preview_rows || report.preview_rows.length === 0) {
    return (
      <p className="mt-4 rounded-md border border-line bg-panel px-4 py-3 text-sm leading-6 text-muted">
        No preview rows are available for this report.
      </p>
    );
  }

  return (
    <div className="mt-5 overflow-hidden rounded-md border border-line">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-sm">
          <tbody className="divide-y divide-line">
            {report.preview_rows.map((row, rowIndex) => (
              <tr className={rowIndex === 0 ? "bg-panel font-medium text-ink" : ""} key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td className="max-w-64 whitespace-nowrap px-3 py-2 text-muted" key={cellIndex}>
                    {cell === null || cell === "" ? "—" : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function getReport(id: string): Promise<UploadedReport | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("uploaded_files")
    .select(
      [
        "id",
        "report_name",
        "report_type",
        "report_date",
        "notes",
        "original_file_name",
        "file_type",
        "mime_type",
        "file_size",
        "processing_status",
        "preview_rows",
        "preview_error",
        "created_at"
      ].join(", ")
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    return null;
  }

  return data as unknown as UploadedReport;
}
