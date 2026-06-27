import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate, statusLabel } from "@/lib/reports/format";

type ReportListItem = {
  id: string;
  report_name: string | null;
  report_type: string | null;
  report_date: string | null;
  file_type: string | null;
  processing_status: string | null;
  created_at: string;
};

export default async function ReportsPage() {
  const reports = await getReports();

  return (
    <section>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-semibold text-ink">Reports</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Uploaded report history for your Tea & Buns business workspace.
          </p>
        </div>
        <Link
          className="inline-flex rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-black"
          href="/upload"
        >
          Upload report
        </Link>
      </div>

      {reports.length === 0 ? (
        <div className="mt-8 rounded-lg border border-line bg-white p-6 text-sm text-muted shadow-soft">
          No reports have been uploaded yet.
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-lg border border-line bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-line text-sm">
              <thead className="bg-panel text-left text-xs font-semibold uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Report name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Report date</th>
                  <th className="px-4 py-3">File</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td className="px-4 py-4 font-medium text-ink">
                      {report.report_name ?? "Untitled report"}
                    </td>
                    <td className="px-4 py-4 text-muted">{report.report_type}</td>
                    <td className="px-4 py-4 text-muted">
                      {formatDate(report.report_date)}
                    </td>
                    <td className="px-4 py-4 text-muted">{report.file_type}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-panel px-2.5 py-1 text-xs font-medium text-ink">
                        {statusLabel(report.processing_status)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-muted">{formatDate(report.created_at)}</td>
                    <td className="px-4 py-4 text-right">
                      <Link
                        className="text-sm font-semibold text-ink underline"
                        href={`/reports/${report.id}`}
                      >
                        View Report
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

async function getReports(): Promise<ReportListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("uploaded_files")
    .select(
      "id, report_name, report_type, report_date, file_type, processing_status, created_at"
    )
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data;
}
