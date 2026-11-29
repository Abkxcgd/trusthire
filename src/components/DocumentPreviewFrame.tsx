import { isSafePreviewDataUrl } from '@/src/lib/validation';

export function DocumentPreviewFrame({
  url,
  fileName,
  mimeType,
  heightClass = 'h-64',
}: {
  url: string | undefined;
  fileName: string;
  mimeType: string;
  heightClass?: string;
}) {
  if (!isSafePreviewDataUrl(url)) {
    return (
      <p className="rounded-lg border border-slate-200 bg-slate-50 py-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        Preview unavailable or unsupported format for {fileName}.
      </p>
    );
  }

  if (mimeType.startsWith('image/')) {
    return (
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
        <img
          src={url}
          alt={`Document preview for ${fileName}`}
          className="max-h-[70vh] w-full object-contain"
        />
      </div>
    );
  }

  return (
    <iframe
      title={`PDF preview for ${fileName}`}
      src={url}
      className={`${heightClass} w-full rounded-lg border border-slate-200 bg-white dark:border-slate-800`}
    />
  );
}
