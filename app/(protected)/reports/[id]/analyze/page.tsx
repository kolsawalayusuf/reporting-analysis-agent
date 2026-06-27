import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportAnalysisWorkbench } from "@/components/report-analysis-workbench";
import { buildDatasetProfile } from "@/lib/reports/analysis";
import { formatDate, statusLabel } from "@/lib/reports/format";
import type { PreviewRow } from "@/lib/reports/types";
import { createClient } from "@/lib/supabase/server";

type AnalyzePageProps = {
  params: Promise<{
    id: string;
  }>;
};

type ReportForAnalyzePage = {
  id: string;
  report_name: string | null;
  report_type: string | null;
  report_date: string | null;
  file_type: string | null;
  processing_status: string | null;
  preview_rows: PreviewRow[] | null;
  created_at: string;
};

export default async function AnalyzeReportPage({ params }: AnalyzePageProps) {
  const { id } = await params;
  const report = await getReport(id);

  if (!report) {
    notFound();
  }

  const profile = buildDatasetProfile(report.preview_rows);
  const isPdf = report.file_type === "PDF";
  const disabled = isPdf || !profile;
  const disabledMessage = isPdf
    ? "PDF extraction will be available in next phase"
    : "Requires additional data";

  return (
    <section>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link className="text-sm font-medium text-muted hover:text-ink" href={`/reports/${report.id}`}>
            Back to report
          </Link>
          <h2 className="mt-3 text-2xl font-semibold text-ink">
            Analyze {report.report_name ?? "Untitled report"}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
            Report Analysis Assistant v0.1 uses only stored preview rows from this
            uploaded report. It does not invent values or use public file URLs.
          </p>
        </div>
        <span className="inline-flex w-fit rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink shadow-sm ring-1 ring-line">
          {statusLabel(report.processing_status)}
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Report type" value={report.report_type ?? "Not set"} />
        <Fact label="Report date" value={formatDate(report.report_date)} />
        <Fact label="File type" value={report.file_type ?? "Unknown"} />
        <Fact label="Preview rows" value={profile ? String(profile.rowCount) : "Unavailable"} />
      </div>

      <div className="mt-8">
        <ReportAnalysisWorkbench
          disabled={disabled}
          disabledMessage={disabledMessage}
          reportId={report.id}
        />
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-2 text-sm font-medium text-ink">{value}</p>
    </div>
  );
}

async function getReport(id: string): Promise<ReportForAnalyzePage | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("uploaded_files")
    .select(
      [
        "id",
        "report_name",
        "report_type",
        "report_date",
        "file_type",
        "processing_status",
        "preview_rows",
        "created_at"
      ].join(", ")
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    return null;
  }

  return data as unknown as ReportForAnalyzePage;
}
