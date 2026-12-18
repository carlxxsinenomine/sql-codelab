function createClipboardGateway({
  navigatorRef = typeof navigator !== 'undefined' ? navigator : undefined,
} = {}) {
  return {
    writeText(text) {
      try {
        const result = navigatorRef?.clipboard?.writeText?.(text);
        return Promise.resolve(result).catch(() => {});
      } catch {
        return Promise.resolve();
      }
    },
  };
}

export { createClipboardGateway };
