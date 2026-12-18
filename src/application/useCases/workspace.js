function createFolderFactory({
  createDatabase,
  makeId = (() => {
    let counter = 0;
    return () => ++counter;
  })(),
} = {}) {
  return function makeFolder(name, seeded = false) {
    const db = createDatabase({ seeded });
    return { id: makeId(), name, db, expanded: true };
  };
}

function removeFolder(folders, id, activeFolderId) {
  if (folders.length <= 1) {
    return { folders, activeFolderId, removed: false };
  }
  const remaining = folders.filter(folder => folder.id !== id);
  return {
    folders: remaining,
    activeFolderId: activeFolderId === id ? remaining[0].id : activeFolderId,
    removed: true,
  };
}

function renameFolder(folders, id, name) {
  const trimmed = name.trim();
  if (!trimmed) return folders;
  return folders.map(folder => (folder.id === id ? { ...folder, name: trimmed } : folder));
}

function resetDatabase(database) {
  database.reset();
}

export { createFolderFactory, removeFolder, renameFolder, resetDatabase };
