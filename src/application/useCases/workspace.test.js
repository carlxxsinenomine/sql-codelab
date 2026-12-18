import { createFolderFactory, removeFolder, renameFolder, resetDatabase } from './workspace.js';

describe('workspace use cases', () => {
  it('creates folders with database instances and incrementing ids', () => {
    const createDatabase = vi.fn(({ seeded }) => ({ seeded }));
    const makeFolder = createFolderFactory({ createDatabase });

    expect(makeFolder('Default DB', true)).toEqual({
      id: 1,
      name: 'Default DB',
      db: { seeded: true },
      expanded: true,
    });
    expect(makeFolder('Scratch')).toEqual({
      id: 2,
      name: 'Scratch',
      db: { seeded: false },
      expanded: true,
    });
  });

  it('does not remove the last remaining folder', () => {
    const folders = [{ id: 1, name: 'Default DB' }];
    const outcome = removeFolder(folders, 1, 1);
    expect(outcome).toEqual({ folders, activeFolderId: 1, removed: false });
  });

  it('removes a folder and moves the active folder when needed', () => {
    const folders = [{ id: 1 }, { id: 2 }, { id: 3 }];

    expect(removeFolder(folders, 1, 1)).toEqual({
      folders: [{ id: 2 }, { id: 3 }],
      activeFolderId: 2,
      removed: true,
    });
    expect(removeFolder(folders, 2, 3)).toEqual({
      folders: [{ id: 1 }, { id: 3 }],
      activeFolderId: 3,
      removed: true,
    });
  });

  it('renames a folder with trimmed text and ignores blank names', () => {
    const folders = [{ id: 1, name: 'Default DB' }];
    expect(renameFolder(folders, 1, '  Analytics  ')).toEqual([{ id: 1, name: 'Analytics' }]);
    expect(renameFolder(folders, 1, '   ')).toBe(folders);
  });

  it('resets the active database through its port', () => {
    const database = { reset: vi.fn() };
    resetDatabase(database);
    expect(database.reset).toHaveBeenCalledTimes(1);
  });
});
