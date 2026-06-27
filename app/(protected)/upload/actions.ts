"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  PRIVATE_REPORT_BUCKET,
  REPORT_TYPES,
  type ProcessingStatus
} from "@/lib/reports/types";
import { extractPreview } from "@/lib/reports/preview";
import { fileExtension, safeStorageFilename } from "@/lib/reports/format";

export type UploadState = {
  status: "idle" | "success" | "error";
  message: string;
  reportId?: string;
};

function validateReportType(value: string) {
  return REPORT_TYPES.includes(value as (typeof REPORT_TYPES)[number])
    ? value
    : "Auto Detect";
}

function validationError(message: string): UploadState {
  return {
    status: "error",
    message
  };
}

async function writeAuditLog(
  businessId: string,
  userId: string,
  action: string,
  reportId: string,
  metadata: Record<string, unknown> = {}
) {
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({
    business_id: businessId,
    actor_user_id: userId,
    action,
    entity_type: "uploaded_file",
    entity_id: reportId,
    metadata
  });
}

export async function uploadReport(
  _previousState: UploadState,
  formData: FormData
): Promise<UploadState> {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return validationError("Please sign in before uploading reports.");
  }

  const reportName = String(formData.get("reportName") ?? "").trim();
  const reportDate = String(formData.get("reportDate") ?? "").trim();
  const reportType = validateReportType(String(formData.get("reportType") ?? ""));
  const notes = String(formData.get("notes") ?? "").trim();
  const file = formData.get("file");

  if (!reportName) {
    return validationError("Report name is required.");
  }

  if (!reportDate) {
    return validationError("Report date is required.");
  }

  if (!(file instanceof File)) {
    return validationError("Choose a report file to upload.");
  }

  if (file.size === 0) {
    return validationError("The selected file is empty.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return validationError("The selected file is larger than the 10 MB upload limit.");
  }

  const extension = fileExtension(file.name);

  if (!ACCEPTED_EXTENSIONS.includes(extension as (typeof ACCEPTED_EXTENSIONS)[number])) {
    return validationError("Unsupported file type. Upload .xlsx, .xls, .csv, or .pdf.");
  }

  if (file.type && !ACCEPTED_MIME_TYPES.has(file.type)) {
    return validationError("Unsupported file type. Upload .xlsx, .xls, .csv, or .pdf.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("business_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile?.business_id) {
    return validationError(
      "Your account is not linked to a business profile. Ask an administrator to complete setup."
    );
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safeName = safeStorageFilename(file.name);
  const storagePath = `${profile.business_id}/${user.id}/${timestamp}_${safeName}`;
  const fileBuffer = await file.arrayBuffer();

  const { error: storageError } = await supabase.storage
    .from(PRIVATE_REPORT_BUCKET)
    .upload(storagePath, fileBuffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false
    });

  if (storageError) {
    return validationError(`Upload failed: ${storageError.message}`);
  }

  const preview = await extractPreview(file, extension);
  const processingStatus: ProcessingStatus = preview.status;

  const { data: inserted, error: insertError } = await supabase
    .from("uploaded_files")
    .insert({
      business_id: profile.business_id,
      uploaded_by: user.id,
      report_name: reportName,
      report_date: reportDate,
      report_type: reportType,
      notes: notes || null,
      original_file_name: file.name,
      original_filename: file.name,
      storage_bucket: PRIVATE_REPORT_BUCKET,
      storage_path: storagePath,
      file_type: extension.replace(".", "").toUpperCase(),
      mime_type: file.type || null,
      content_type: file.type || null,
      file_size: file.size,
      file_size_bytes: file.size,
      processing_status: processingStatus,
      status: processingStatus,
      preview_rows: preview.rows,
      preview_error: preview.error
    })
    .select("id")
    .single();

  if (insertError || !inserted?.id) {
    await supabase.storage.from(PRIVATE_REPORT_BUCKET).remove([storagePath]);
    return validationError(`Report metadata could not be saved: ${insertError?.message}`);
  }

  await writeAuditLog(profile.business_id, user.id, "file_uploaded", inserted.id, {
    file_type: extension,
    file_size: file.size
  });

  if (preview.status === "preview_ready") {
    await writeAuditLog(profile.business_id, user.id, "preview_generated", inserted.id, {
      preview_rows: preview.rows?.length ?? 0
    });
  }

  if (preview.status === "preview_failed") {
    await writeAuditLog(profile.business_id, user.id, "preview_failed", inserted.id, {
      error: preview.error
    });
  }

  revalidatePath("/reports");
  revalidatePath(`/reports/${inserted.id}`);

  return {
    status: "success",
    message:
      processingStatus === "preview_ready"
        ? "Report uploaded and preview generated."
        : "Report uploaded securely.",
    reportId: inserted.id
  };
}
