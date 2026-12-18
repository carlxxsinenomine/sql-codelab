import { createFileExportGateway } from './fileExportGateway.js';

describe('createFileExportGateway', () => {
  it('downloads text through a temporary anchor and revokes the object URL', () => {
    const anchor = { href: '', download: '', click: vi.fn() };
    const documentRef = { createElement: vi.fn(() => anchor) };
    const urlRef = {
      createObjectURL: vi.fn(() => 'blob:test-url'),
      revokeObjectURL: vi.fn(),
    };
    const BlobRef = vi.fn(function FakeBlob(parts, options) {
      this.parts = parts;
      this.options = options;
    });

    const gateway = createFileExportGateway({ documentRef, urlRef, BlobRef });
    gateway.downloadText('report.sql', 'SELECT 1;');

    expect(BlobRef).toHaveBeenCalledWith(['SELECT 1;'], { type: 'text/plain' });
    expect(documentRef.createElement).toHaveBeenCalledWith('a');
    expect(anchor.href).toBe('blob:test-url');
    expect(anchor.download).toBe('report.sql');
    expect(anchor.click).toHaveBeenCalledTimes(1);
    expect(urlRef.revokeObjectURL).toHaveBeenCalledWith('blob:test-url');
  });

  it('does nothing when browser APIs are unavailable', () => {
    const gateway = createFileExportGateway({ documentRef: undefined, urlRef: undefined, BlobRef: undefined });
    expect(() => gateway.downloadText('report.sql', 'SELECT 1;')).not.toThrow();
  });
});
