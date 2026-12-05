'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { FileText } from 'lucide-react';
import Loading from '@/components/Loader';
import { useAdminDocuments } from '@/Hook/useAdmin';
import { handleAxiosError } from '@/utils/axiosError';
import { EmptyState } from '@/components/dashboard/shared/ui';

// react-pdf uses browser-only APIs (canvas, web workers), so skip server rendering.
const ReactPdfViewer = dynamic(() => import('@/components/PdfViewer/ReactPdfViewer'), {
  ssr: false,
  loading: () => <Loading />,
});

const formatSize = (b: number) =>
  b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

const AdminDocuments = () => {
  const { data, isLoading, error } = useAdminDocuments();
  const [selectedId, setSelectedId] = useState<string>();
  const selected = data?.find((d) => d.id === selectedId) ?? data?.[0];
  // const [loaded, setLoaded] = useState(false); // used by the iframe viewer below

  return (
    <div className='mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8'>
      <header className='mb-6'>
        <h1 className='text-[28px] font-semibold tracking-tight text-headingColor'>Documents</h1>
        <p className='mt-1 text-sm text-slate-500'>
          PDFs for admins. Each has a permanent link that opens without logging in, so share it only
          with people who should see it.
        </p>
      </header>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <p className='text-sm text-red-600'>{handleAxiosError(error)}</p>
      ) : !selected ? (
        <EmptyState
          icon={<FileText size={22} />}
          title='No documents yet'
          description='Add one with npm run add-admin-pdf in the backend.'
        />
      ) : (
        <div className='grid grid-cols-1 gap-6 xl:grid-cols-[300px_minmax(0,1fr)]'>
          <ul className='space-y-2'>
            {data!.map((d) => (
              <li key={d.id}>
                <button
                  type='button'
                  onClick={() => setSelectedId(d.id)}
                  aria-current={d.id === selected.id}
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-3 text-left transition ${
                    d.id === selected.id
                      ? 'border-primaryColor bg-primaryColor/5'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <FileText size={18} className='mt-0.5 shrink-0 text-primaryColor' />
                  <span className='min-w-0'>
                    <span className='block truncate text-sm font-medium text-headingColor'>
                      {d.title}
                    </span>
                    <span className='block truncate text-xs text-slate-500'>
                      {d.fileName} · {formatSize(d.bytes)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* 
          
Goal: MY TASK PLAN

Main app: 
Cursor( Grok Build), Chrome, Chrome  DevTools for testing, Safari

Problem: 
A backend API returns a PDF, as a URL and the frontend has to display it. The common approach is an <iframe> or <embed>, which fails in production. On iOS Safari only the first page shows, as a flat image. On Android Chrome nothing shows, or the file downloads. An iframe can't send auth headers, so private documents need insecure public links. It can be blocked by X-Frame-Options or CSP headers. The native viewer can't be styled or controlled. I'll replace the iframe with a react-pdf viewer that renders every page the same way on desktop and mobile, loads authenticated files securely, and matches the app's design.

My Solution Phases
1.	Reproduce the failure: build the iframe version and test it on desktop Chrome, iOS Safari Note what breaks on each.
2.	Fetch the PDF correctly: request it with auth headers and handle the URL response.
3.	Set up react-pdf: configure the pdf.js worker, the text and annotation layers, and fonts.
4.	Render all pages responsively: scrolling pages that fit the container width on any screen.
5.	Verify across platforms: the same 10-page PDF shows all 10 pages, sharp and scrollable, on all three platforms.

Plan:
1. Cursor (CREATE): Build an initial iframe and embed-based PDF viewer component to reproduce native browser rendering issues.
2. Chrome (LOOKUP): Test the iframe viewer in desktop Chrome to inspect header restrictions and document display behavior.
3. Safari (LOOKUP): Open the iframe implementation in Safari to document mobile rendering failures and single-page restrictions.
4. Cursor (MODIFY): Implement authenticated PDF fetching with proper headers and install and configure the react-pdf worker, text layer, and annotation layers.
5. Cursor (MODIFY): Develop responsive multi-page rendering logic that fits container widths and enables smooth vertical scrolling.
6. Chrome (LOOKUP): Verify that all pages render correctly and scroll smoothly with authenticated data in Chrome.
7. Safari (LOOKUP): Confirm that the complete multi-page document displays sharp, styled, and fully scrollable in Safari.
          
          */}

          <section className='min-w-0 rounded-[28px] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03),0_8px_24px_rgba(16,24,40,0.04)] sm:p-5'>
            {/* <div className="relative h-[80vh] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 ">
              {!loaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-50">
                  <Loading />
                  <span className="text-sm text-slate-500">Loading...</span>
                </div>
              )}
              <iframe
                src={selected.url}
                key={selected.id}
                title={selected.title}
                onLoad={() => setLoaded(true)}
                className="w-full h-full"
              />
            </div> */}
            <ReactPdfViewer url={selected.url} key={selected.id} />
          </section>
        </div>
      )}
    </div>
  );
};

export default AdminDocuments;
