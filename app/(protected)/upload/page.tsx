import { UploadForm } from "@/components/upload-form";

export default function UploadPage() {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-ink">Upload Reports</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Upload Excel, CSV, or PDF reports into private business-scoped storage.
        Spreadsheet previews are generated from the first 20 rows where safely
        supported.
      </p>
      <div className="mt-8">
        <UploadForm />
      </div>
    </section>
  );
}
