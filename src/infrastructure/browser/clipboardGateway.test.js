import { createClipboardGateway } from './clipboardGateway.js';

describe('createClipboardGateway', () => {
  it('writes text through the injected clipboard', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const gateway = createClipboardGateway({ navigatorRef: { clipboard: { writeText } } });

    await expect(gateway.writeText('SELECT 1;')).resolves.toBeUndefined();
    expect(writeText).toHaveBeenCalledWith('SELECT 1;');
  });

  it('resolves when the clipboard is unavailable', async () => {
    const gateway = createClipboardGateway({ navigatorRef: {} });
    await expect(gateway.writeText('SELECT 1;')).resolves.toBeUndefined();
  });

  it('swallows clipboard errors', async () => {
    const writeText = vi.fn(() => Promise.reject(new Error('denied')));
    const gateway = createClipboardGateway({ navigatorRef: { clipboard: { writeText } } });
    await expect(gateway.writeText('SELECT 1;')).resolves.toBeUndefined();

    const throwingGateway = createClipboardGateway({
      navigatorRef: { clipboard: { writeText: () => { throw new Error('unavailable'); } } },
    });
    await expect(throwingGateway.writeText('SELECT 1;')).resolves.toBeUndefined();
  });
});
