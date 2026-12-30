/**
 * Validate that a Blob response actually contains a PDF file (%PDF- header)
 * rather than an HTML/JSON error page.
 */
export const verifyPdfBlob = async (blob) => {
  if (!(blob instanceof Blob) || blob.size < 5) {
    throw new Error('The retrieved resume file is empty or invalid.');
  }

  const headerSlice = blob.slice(0, 5);
  const headerText = await headerSlice.text();
  if (headerText !== '%PDF-') {
    // Attempt to parse JSON error payload returned as a Blob
    try {
      const errorText = await blob.text();
      const parsed = JSON.parse(errorText);
      if (parsed?.message) {
        throw new Error(parsed.message);
      }
    } catch (innerErr) {
      if (innerErr?.message && !innerErr.message.startsWith('Unexpected')) {
        throw innerErr;
      }
    }
    throw new Error('Retrieved file is not a valid PDF document.');
  }

  return blob.type === 'application/pdf'
    ? blob
    : new Blob([blob], { type: 'application/pdf' });
};

/**
 * Extract a readable message from an Axios error when responseType is 'blob'.
 */
export const extractBlobApiError = async (
  error,
  fallback = 'Unable to retrieve the resume PDF.'
) => {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) return parsed.message;
    } catch {
      // Fallback below
    }
  }
  return error?.response?.data?.message || error?.message || fallback;
};

/**
 * Trigger a browser download of a verified PDF Blob with the original filename.
 */
export const triggerPdfDownload = (pdfBlob, fileName = 'resume.pdf') => {
  const safeName = /\.pdf$/i.test(fileName) ? fileName : `${fileName}.pdf`;
  const objectUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = safeName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};
