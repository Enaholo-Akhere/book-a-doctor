"use client";
import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

// pdf.js needs its worker; the legacy build is the one that works in Safari on iOS.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

/** Renders every page of a PDF with react-pdf. Import with next/dynamic and ssr: false. */
const ReactPdfViewer = ({
  url,
  className = "",
}: {
  url: string;
  className?: string;
}) => {
  const [pages, setPages] = useState(0);
  return (
    <div
      className={`h-[80vh] w-full overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 ${className}`}
    >
      <Document file={url} onLoadSuccess={({ numPages }) => setPages(numPages)}>
        {Array.from({ length: pages }, (_, i) => (
          <Page
            key={i}
            pageNumber={i + 1}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            className="mx-auto mb-4 max-w-[900px] shadow-md [&_canvas]:!h-auto [&_canvas]:!w-full"
          />
        ))}
      </Document>
    </div>
  );
};

export default ReactPdfViewer;
