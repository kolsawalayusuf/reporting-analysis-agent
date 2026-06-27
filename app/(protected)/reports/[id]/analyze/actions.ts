"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  answerReportQuestion,
  buildDashboardSpec,
  buildDatasetProfile,
  buildExecutiveSummary
} from "@/lib/reports/analysis";
import type { PreviewRow } from "@/lib/reports/types";

type ReportForAnalysis = {
  id: string;
  business_id: string;
  file_type: string | null;
  preview_rows: PreviewRow[] | null;
};

export type AnalysisActionState = {
  status: "idle" | "success" | "error";
  message: string;
  output?: unknown;
};

async function getReportForAnalysis(reportId: string): Promise<ReportForAnalysis | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("uploaded_files")
    .select("id, business_id, file_type, preview_rows")
    .eq("id", reportId)
    .single();

  if (error || !data) {
    return null;
  }

  return data as unknown as ReportForAnalysis;
}

async function getCurrentUserId() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  return user?.id ?? null;
}

async function writeAnalysisOutput(
  report: ReportForAnalysis,
  outputType: string,
  output: unknown,
  prompt?: string
) {
  const supabase = await createClient();
  const userId = await getCurrentUserId();

  if (!userId) {
    return;
  }

  await supabase.from("report_analysis_outputs").insert({
    business_id: report.business_id,
    uploaded_file_id: report.id,
    generated_by: userId,
    output_type: outputType,
    prompt: prompt || null,
    output
  });

  await supabase.from("audit_logs").insert({
    business_id: report.business_id,
    actor_user_id: userId,
    action: outputType,
    entity_type: "uploaded_file",
    entity_id: report.id,
    metadata: {
      source: "report_analysis_v0"
    }
  });
}

function unsupportedReportMessage(report: ReportForAnalysis) {
  if (report.file_type === "PDF") {
    return "PDF extraction will be available in next phase";
  }

  return "Requires additional data";
}

async function profileReport(reportId: string) {
  const report = await getReportForAnalysis(reportId);

  if (!report) {
    return {
      report: null,
      profile: null,
      error: "Report was not found or is not available to your account."
    };
  }

  const profile = buildDatasetProfile(report.preview_rows);

  if (!profile) {
    return {
      report,
      profile: null,
      error: unsupportedReportMessage(report)
    };
  }

  return {
    report,
    profile,
    error: null
  };
}

export async function generateExecutiveSummary(
  _previousState: AnalysisActionState,
  formData: FormData
): Promise<AnalysisActionState> {
  const reportId = String(formData.get("reportId") ?? "");
  const { report, profile, error } = await profileReport(reportId);

  if (!report || !profile) {
    return {
      status: "error",
      message: error ?? "Requires additional data"
    };
  }

  const summary = buildExecutiveSummary(profile);
  await writeAnalysisOutput(report, "executive_summary_generated", summary);
  revalidatePath(`/reports/${report.id}/analyze`);

  return {
    status: "success",
    message: "Executive summary generated from preview data.",
    output: summary
  };
}

export async function askReportQuestion(
  _previousState: AnalysisActionState,
  formData: FormData
): Promise<AnalysisActionState> {
  const reportId = String(formData.get("reportId") ?? "");
  const question = String(formData.get("question") ?? "").trim();

  if (!question) {
    return {
      status: "error",
      message: "Enter a question about this report."
    };
  }

  const { report, profile, error } = await profileReport(reportId);

  if (!report || !profile) {
    return {
      status: "error",
      message: error ?? "Requires additional data"
    };
  }

  const answer = answerReportQuestion(profile, question);
  const output = {
    question,
    answer
  };

  await writeAnalysisOutput(report, "report_question_answered", output, question);
  revalidatePath(`/reports/${report.id}/analyze`);

  return {
    status: answer === "Requires additional data" ? "error" : "success",
    message: answer,
    output
  };
}

export async function generateDashboard(
  _previousState: AnalysisActionState,
  formData: FormData
): Promise<AnalysisActionState> {
  const reportId = String(formData.get("reportId") ?? "");
  const { report, profile, error } = await profileReport(reportId);

  if (!report || !profile) {
    return {
      status: "error",
      message: error ?? "Requires additional data"
    };
  }

  const dashboard = buildDashboardSpec(profile);
  await writeAnalysisOutput(report, "dashboard_generated", dashboard);
  revalidatePath(`/reports/${report.id}/analyze`);

  return {
    status: "success",
    message: "Dashboard draft generated from supported preview fields.",
    output: dashboard
  };
}
