// public/preload.js
const { contextBridge, ipcRenderer } = require('electron');



contextBridge.exposeInMainWorld('discord', {
  // Get stored user
  getUser: () => ipcRenderer.invoke('get-discord-user'),
  
  // Check if user has logged in before (for Welcome vs Welcome Back)
  hasLoggedInBefore: () => ipcRenderer.invoke('has-logged-in-before'),
  
  // Login (marks user as logged in)
  login: () => ipcRenderer.invoke('discord-login'),
  
  // Logout
  logout: () => ipcRenderer.invoke('discord-logout'),
  
  // Update Discord Rich Presence
  updateActivity: (activity) => ipcRenderer.invoke('update-discord-activity', activity),
  
  // Check if Discord RPC is connected
  isConnected: () => ipcRenderer.invoke('is-discord-connected'),
  
  // Listen for RPC ready event
  onRpcReady: (callback) => {
    const handler = (event, user) => callback(user);
    ipcRenderer.on('discord-rpc-ready', handler);
    return () => ipcRenderer.removeListener('discord-rpc-ready', handler);
  },
  
  // Listen for user updates
  onUserUpdate: (callback) => {
    const handler = (event, user) => callback(user);
    ipcRenderer.on('discord-user-update', handler);
    return () => ipcRenderer.removeListener('discord-user-update', handler);
  }
});

contextBridge.exposeInMainWorld('electronAPI', {
  // Level management
  getPreinstalledLevels: () => ipcRenderer.invoke('get-preinstalled-levels'),
  getCustomLevels: () => ipcRenderer.invoke('get-custom-levels'),
  saveCustomLevel: (fileName, data) => ipcRenderer.invoke('save-custom-level', { fileName, data }),
  deleteCustomLevel: (fileName) => ipcRenderer.invoke('delete-custom-level', fileName),
  openLevelDialog: () => ipcRenderer.invoke('open-level-dialog'),
  
  // Utility
  getPathsInfo: () => ipcRenderer.invoke('get-paths-info'),
  
  // Flag to check if running in Electron
  isElectron: true
});

console.log('🔌 Preload script loaded - electronAPI exposed');