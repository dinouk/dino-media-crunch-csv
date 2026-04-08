import { FileUpload } from "@/components/FileUpload";
import { SEO } from "@/components/SEO";

export default function Home() {
  return (
    <>
      <SEO
        title="CSV Remapper for Crunch - Financial Data Processing"
        description="Upload and remap financial data CSV files for Crunch import"
      />
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 p-6">
        <FileUpload />
      </main>
    </>
  );
}