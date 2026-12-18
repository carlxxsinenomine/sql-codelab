function createFileExportGateway({
  documentRef = typeof document !== 'undefined' ? document : undefined,
  urlRef = typeof URL !== 'undefined' ? URL : undefined,
  BlobRef = typeof Blob !== 'undefined' ? Blob : undefined,
} = {}) {
  return {
    downloadText(filename, content) {
      if (!documentRef || !urlRef || !BlobRef) return;
      const blob = new BlobRef([content], { type: 'text/plain' });
      const url = urlRef.createObjectURL(blob);
      const anchor = documentRef.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      urlRef.revokeObjectURL(url);
    },
  };
}

export { createFileExportGateway };
