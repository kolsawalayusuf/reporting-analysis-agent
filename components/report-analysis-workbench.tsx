"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  askReportQuestion,
  generateDashboard,
  generateExecutiveSummary,
  type AnalysisActionState
} from "@/app/(protected)/reports/[id]/analyze/actions";
import type { DashboardSpec, ExecutiveSummary } from "@/lib/reports/analysis";

const initialState: AnalysisActionState = {
  status: "idle",
  message: ""
};

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      className="rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-black disabled:cursor-not-allowed disabled:bg-muted"
      disabled={pending}
      type="submit"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

function StateMessage({ state }: { state: AnalysisActionState }) {
  if (!state.message) {
    return null;
  }

  return (
    <p
      className={`mt-4 rounded-md border px-4 py-3 text-sm leading-6 ${
        state.status === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      {state.message}
    </p>
  );
}

function SummaryOutput({ output }: { output: unknown }) {
  const summary = output as ExecutiveSummary | undefined;

  if (!summary) {
    return null;
  }

  return (
    <div className="mt-5 space-y-5 text-sm">
      <Section title="Available columns" items={summary.availableColumns} />
      <div>
        <h4 className="font-semibold text-ink">Row count</h4>
        <p className="mt-2 text-muted">{summary.rowCount} preview data rows</p>
      </div>
      <div>
        <h4 className="font-semibold text-ink">Top numeric fields</h4>
        {summary.topNumericFields.length === 0 ? (
          <p className="mt-2 text-muted">No numeric fields detected.</p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-md border border-line">
            <table className="min-w-full divide-y divide-line text-left">
              <thead className="bg-panel text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Field</th>
                  <th className="px-3 py-2">Total</th>
                  <th className="px-3 py-2">Average</th>
                  <th className="px-3 py-2">Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {summary.topNumericFields.map((field) => (
                  <tr key={field.name}>
                    <td className="px-3 py-2 font-medium text-ink">{field.name}</td>
                    <td className="px-3 py-2 text-muted">{formatNumber(field.sum)}</td>
                    <td className="px-3 py-2 text-muted">{formatNumber(field.average)}</td>
                    <td className="px-3 py-2 text-muted">
                      {formatNumber(field.min)} to {formatNumber(field.max)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Section title="Detected dimensions" items={summary.detectedDimensions} empty="No dimensions detected." />
      <Section title="Supported analysis" items={summary.possibleAnalysis} empty="Requires additional data." />
      <Section title="Unsupported analysis" items={summary.unsupportedAnalysis} />
      <p className="rounded-md border border-line bg-panel px-4 py-3 text-muted">{summary.dataNote}</p>
    </div>
  );
}

function DashboardOutput({ output }: { output: unknown }) {
  const dashboard = output as DashboardSpec | undefined;

  if (!dashboard) {
    return null;
  }

  return (
    <div className="mt-5 space-y-5 text-sm">
      <div>
        <h4 className="font-semibold text-ink">Numeric summaries</h4>
        {dashboard.numericSummaries.length === 0 ? (
          <p className="mt-2 text-muted">No numeric summaries are supported by this preview.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {dashboard.numericSummaries.map((summary) => (
              <div className="rounded-md border border-line bg-panel p-4" key={summary.field}>
                <p className="font-medium text-ink">{summary.field}</p>
                <p className="mt-2 text-muted">Total: {formatNumber(summary.sum)}</p>
                <p className="text-muted">Average: {formatNumber(summary.average)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {dashboard.supportedCharts.map((chart) => (
        <div className="rounded-md border border-line p-4" key={chart.title}>
          <h4 className="font-semibold text-ink">{chart.title}</h4>
          <p className="mt-1 text-xs uppercase tracking-wide text-muted">
            Supported {chart.type} chart
          </p>
          <div className="mt-4 space-y-2">
            {chart.rows.length === 0 ? (
              <p className="text-muted">Requires additional data.</p>
            ) : (
              chart.rows.slice(0, 8).map((row) => (
                <div className="grid grid-cols-[minmax(120px,1fr)_2fr_auto] items-center gap-3" key={row.label}>
                  <span className="truncate text-muted">{row.label}</span>
                  <span className="h-2 rounded-full bg-line">
                    <span
                      className="block h-2 rounded-full bg-accent"
                      style={{
                        width: `${barWidth(row.value, chart.rows)}%`
                      }}
                    />
                  </span>
                  <span className="font-medium text-ink">{formatNumber(row.value)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      ))}

      <Section title="Unsupported charts" items={dashboard.unsupportedCharts} />
    </div>
  );
}

function Section({ title, items, empty }: { title: string; items: string[]; empty?: string }) {
  return (
    <div>
      <h4 className="font-semibold text-ink">{title}</h4>
      {items.length === 0 ? (
        <p className="mt-2 text-muted">{empty ?? "None."}</p>
      ) : (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2
  }).format(value);
}

function barWidth(value: number, rows: Array<{ value: number }>) {
  const max = Math.max(...rows.map((row) => Math.abs(row.value)), 1);
  return Math.max(4, Math.round((Math.abs(value) / max) * 100));
}

function isChatOutput(output: unknown): output is { question: string; answer: string } {
  return (
    typeof output === "object" &&
    output !== null &&
    "question" in output &&
    "answer" in output
  );
}

export function ReportAnalysisWorkbench({
  reportId,
  disabled,
  disabledMessage
}: {
  reportId: string;
  disabled: boolean;
  disabledMessage: string;
}) {
  const [summaryState, summaryAction] = useActionState(generateExecutiveSummary, initialState);
  const [chatState, chatAction] = useActionState(askReportQuestion, initialState);
  const [dashboardState, dashboardAction] = useActionState(generateDashboard, initialState);

  if (disabled) {
    return (
      <div className="rounded-lg border border-line bg-white p-6 text-sm leading-6 text-muted shadow-soft">
        {disabledMessage}
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="rounded-lg border border-line bg-white p-6 shadow-soft">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-ink">Executive Summary</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Summarize available columns, field types, supported analysis, and gaps.
              </p>
            </div>
            <form action={summaryAction}>
              <input name="reportId" type="hidden" value={reportId} />
              <SubmitButton label="Generate summary" pendingLabel="Summarizing..." />
            </form>
          </div>
          <StateMessage state={summaryState} />
          {summaryState.status === "success" ? <SummaryOutput output={summaryState.output} /> : null}
        </section>

        <section className="rounded-lg border border-line bg-white p-6 shadow-soft">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-ink">Generate Dashboard</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Create only charts supported by detected preview fields.
              </p>
            </div>
            <form action={dashboardAction}>
              <input name="reportId" type="hidden" value={reportId} />
              <SubmitButton label="Generate dashboard" pendingLabel="Generating..." />
            </form>
          </div>
          <StateMessage state={dashboardState} />
          {dashboardState.status === "success" ? <DashboardOutput output={dashboardState.output} /> : null}
        </section>
      </div>

      <section className="rounded-lg border border-line bg-white p-6 shadow-soft">
        <h3 className="text-base font-semibold text-ink">Ask this report</h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          Answers are rule-based and limited to stored preview data.
        </p>
        <form action={chatAction} className="mt-5 space-y-4">
          <input name="reportId" type="hidden" value={reportId} />
          <textarea
            className="min-h-28 w-full rounded-md border border-line px-3 py-2 text-sm outline-none ring-accent/20 focus:ring-4"
            name="question"
            placeholder="Example: What columns are available?"
            rows={5}
          />
          <SubmitButton label="Ask report" pendingLabel="Checking..." />
        </form>
        <StateMessage state={chatState} />
        {isChatOutput(chatState.output) ? (
          <div className="mt-5 rounded-md border border-line bg-panel p-4 text-sm">
            <p className="font-medium text-ink">{String(chatState.output.question)}</p>
            <p className="mt-2 leading-6 text-muted">{String(chatState.output.answer)}</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
