"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { uploadReport, type UploadState } from "@/app/(protected)/upload/actions";
import { MAX_UPLOAD_BYTES, REPORT_TYPES } from "@/lib/reports/types";

const initialState: UploadState = {
  status: "idle",
  message: ""
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-black disabled:cursor-not-allowed disabled:bg-muted"
      disabled={pending}
      type="submit"
    >
      {pending ? "Uploading..." : "Upload report"}
    </button>
  );
}

export function UploadForm() {
  const [state, formAction] = useActionState(uploadReport, initialState);

  return (
    <form action={formAction} className="rounded-lg border border-line bg-white p-6 shadow-soft">
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-ink" htmlFor="reportName">
            Report name
          </label>
          <input
            className="mt-2 w-full rounded-md border border-line px-3 py-2 text-sm outline-none ring-accent/20 focus:ring-4"
            id="reportName"
            name="reportName"
            required
            type="text"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink" htmlFor="reportDate">
            Report date
          </label>
          <input
            className="mt-2 w-full rounded-md border border-line px-3 py-2 text-sm outline-none ring-accent/20 focus:ring-4"
            id="reportDate"
            name="reportDate"
            required
            type="date"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink" htmlFor="reportType">
            Report type
          </label>
          <select
            className="mt-2 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none ring-accent/20 focus:ring-4"
            id="reportType"
            name="reportType"
          >
            {REPORT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink" htmlFor="file">
            Report file
          </label>
          <input
            accept=".xlsx,.xls,.csv,.pdf"
            className="mt-2 w-full rounded-md border border-line px-3 py-2 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-panel file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink"
            id="file"
            name="file"
            required
            type="file"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-sm font-medium text-ink" htmlFor="notes">
            Notes
          </label>
          <textarea
            className="mt-2 min-h-28 w-full rounded-md border border-line px-3 py-2 text-sm outline-none ring-accent/20 focus:ring-4"
            id="notes"
            name="notes"
            rows={4}
          />
        </div>
      </div>

      <div className="mt-5 rounded-md border border-line bg-panel px-4 py-3 text-sm leading-6 text-muted">
        Supported files: XLSX, XLS, CSV, and PDF. Maximum upload size:{" "}
        {MAX_UPLOAD_BYTES / 1024 / 1024} MB. Files are stored in private
        business-scoped storage.
      </div>

      {state.message ? (
        <div
          className={`mt-5 rounded-md border px-4 py-3 text-sm ${
            state.status === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <p>{state.message}</p>
          {state.reportId ? (
            <Link
              className="mt-2 inline-flex text-sm font-semibold underline"
              href={`/reports/${state.reportId}`}
            >
              View uploaded report
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 flex items-center justify-between gap-4">
        <Link className="text-sm font-medium text-muted hover:text-ink" href="/reports">
          View report history
        </Link>
        <SubmitButton />
      </div>
    </form>
  );
}
