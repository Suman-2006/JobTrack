import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { useEffect } from 'react';

const ResumePreviewModal = ({
  isOpen,
  blobUrl,
  fileName = 'resume.pdf',
  onDownload,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !blobUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${fileName}`}
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#243044] bg-[#151D2E] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#243044] bg-[#111827] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-4.5 w-4.5 shrink-0 text-[#A78BFA]" />
            <h3 className="truncate text-sm font-semibold text-[#F9FAFB]">
              {fileName}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={blobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in New Tab
            </a>
            {onDownload && (
              <button
                type="button"
                onClick={onDownload}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#243044] hover:text-[#F9FAFB] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-[#0B0F19]">
          <iframe
            src={blobUrl}
            title={fileName}
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
};

export default ResumePreviewModal;
