import { AppStoreContext } from './appStoreContext.js';

function AppStoreProvider({ store, children }) {
  return (
    <AppStoreContext.Provider value={store}>
      {children}
    </AppStoreContext.Provider>
  );
}

export { AppStoreProvider };
