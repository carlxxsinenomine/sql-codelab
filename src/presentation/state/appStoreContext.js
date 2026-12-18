import { createContext, useContext } from 'react';
import { useStore } from 'zustand';

const AppStoreContext = createContext(null);

function useAppStore(selector) {
  const store = useContext(AppStoreContext);
  if (!store) {
    throw new Error('useAppStore must be used within an AppStoreProvider');
  }
  return useStore(store, selector);
}

function useAppStoreApi() {
  const store = useContext(AppStoreContext);
  if (!store) {
    throw new Error('useAppStoreApi must be used within an AppStoreProvider');
  }
  return store;
}

export { AppStoreContext, useAppStore, useAppStoreApi };
