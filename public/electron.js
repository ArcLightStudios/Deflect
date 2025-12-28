// public/electron.js
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const isDev = require('electron-is-dev');
// public/electron.js
const Store = require('electron-store').default;

const store = new Store();

let mainWindow;
let rpc = null;
let isRpcConnected = false;

// ============================================
// DISCORD RPC CONFIGURATION
// ============================================
// Get your Client ID from Discord Developer Portal:
// https://discord.com/developers/applications
// 1. Create a new application
// 2. Copy the "Application ID" (Client ID)
// 3. Paste it below
const DISCORD_CLIENT_ID = '1454705449961259050'; // <-- REPLACE THIS!

// ============================================
// PATH HELPERS
// ============================================

function getPreinstallsPath() {
  if (isDev) {
    return path.join(__dirname, '..', 'Preinstalls');
  } else {
    return path.join(process.resourcesPath, 'Preinstalls');
  }
}

function getCustomLevelsPath() {
  const userDataPath = app.getPath('userData');
  const customPath = path.join(userDataPath, 'CustomLevels');
  
  if (!fs.existsSync(customPath)) {
    fs.mkdirSync(customPath, { recursive: true });
  }
  
  return customPath;
}

// ============================================
// DISCORD RPC FUNCTIONS
// ============================================

async function initDiscordRPC() {
  // Skip if no client ID configured
  if (!DISCORD_CLIENT_ID || DISCORD_CLIENT_ID === 'YOUR_DISCORD_CLIENT_ID_HERE') {
    console.log('⚠️ Discord RPC: No Client ID configured. Skipping Discord integration.');
    console.log('   To enable Discord RPC:');
    console.log('   1. Go to https://discord.com/developers/applications');
    console.log('   2. Create a new application');
    console.log('   3. Copy the Application ID');
    console.log('   4. Paste it in electron.js as DISCORD_CLIENT_ID');
    return;
  }

  try {
    const DiscordRPC = require('discord-rpc');
    
    DiscordRPC.register(DISCORD_CLIENT_ID);
    rpc = new DiscordRPC.Client({ transport: 'ipc' });

    rpc.on('ready', () => {
      console.log('✅ Discord RPC Connected!');
      console.log(`   Logged in as: ${rpc.user.username}#${rpc.user.discriminator}`);
      isRpcConnected = true;
      
      // Get and store Discord user info
      const discordUser = {
        id: rpc.user.id,
        username: rpc.user.username,
        displayName: rpc.user.global_name || rpc.user.username,
        discriminator: rpc.user.discriminator,
        avatar: rpc.user.avatar
      };
      
      store.set('discordUser', discordUser);
      
      // Set initial Rich Presence
      setActivity({
        state: 'In Main Menu',
        details: 'Deflect - Rhythm Defense',
        largeImageKey: 'deflect_logo',
        largeImageText: 'Deflect'
      });

      // Notify renderer that RPC is ready
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('discord-rpc-ready', discordUser);
      }
    });

    rpc.on('disconnected', () => {
      console.log('❌ Discord RPC Disconnected');
      isRpcConnected = false;
    });

    // Attempt to connect
    await rpc.login({ clientId: DISCORD_CLIENT_ID });
    
  } catch (error) {
    console.log('⚠️ Discord RPC Error:', error.message);
    if (error.message.includes('Could not connect')) {
      console.log('   Make sure Discord is running on your computer.');
    }
    isRpcConnected = false;
    rpc = null;
  }
}

function setActivity(activity) {
  if (!rpc || !isRpcConnected) {
    return;
  }

  try {
    const activityData = {
      details: activity.details || 'Deflect - Rhythm Defense',
      state: activity.state || 'In Menu',
      largeImageKey: activity.largeImageKey || 'deflect_logo',
      largeImageText: activity.largeImageText || 'Deflect',
      instance: false
    };

    // Add start timestamp if showTime is true
    if (activity.showTime) {
      activityData.startTimestamp = Date.now();
    }

    // Add small image if provided
    if (activity.smallImageKey) {
      activityData.smallImageKey = activity.smallImageKey;
      activityData.smallImageText = activity.smallImageText || '';
    }

    rpc.setActivity(activityData);
    
    if (isDev) {
      console.log('🎮 Discord Activity Updated:', activity.state);
    }
  } catch (error) {
    console.error('Failed to set Discord activity:', error.message);
  }
}

// ============================================
// WINDOW CREATION
// ============================================

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      devTools: isDev
    },
    icon: path.join(__dirname, 'icon.png'),
    title: 'Deflect',
    backgroundColor: '#f5f5f5',
    show: false // Don't show until ready
  });

  mainWindow.loadURL(
    isDev
      ? 'http://localhost:3000'
      : `file://${path.join(__dirname, '../build/index.html')}`
  );

  // Show window when ready to prevent white flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // Initialize Discord RPC after window is ready
    initDiscordRPC();
  });

  // Completely disable dev tools in production
  if (!isDev) {
    mainWindow.setMenuBarVisibility(false);
    
    mainWindow.webContents.on('devtools-opened', () => {
      mainWindow.webContents.closeDevTools();
    });

    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.key === 'F12') {
        event.preventDefault();
      }
      if (input.control && input.shift && input.key.toLowerCase() === 'i') {
        event.preventDefault();
      }
      if (input.control && input.shift && input.key.toLowerCase() === 'j') {
        event.preventDefault();
      }
      if (input.control && input.shift && input.key.toLowerCase() === 'c') {
        event.preventDefault();
      }
    });
  } else {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ============================================
// APP LIFECYCLE
// ============================================

app.whenReady().then(() => {
  createWindow();
  
  if (isDev) {
    const preinstallsPath = getPreinstallsPath();
    if (!fs.existsSync(preinstallsPath)) {
      fs.mkdirSync(preinstallsPath, { recursive: true });
      console.log('📁 Created Preinstalls folder at:', preinstallsPath);
    }
  }
});

app.on('window-all-closed', () => {
  // Cleanup Discord RPC
  if (rpc) {
    try {
      rpc.destroy();
    } catch (e) {
      // Ignore cleanup errors
    }
  }
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on('before-quit', () => {
  // Cleanup Discord RPC before quitting
  if (rpc) {
    try {
      rpc.destroy();
    } catch (e) {
      // Ignore cleanup errors
    }
  }
});

// ============================================
// DISCORD IPC HANDLERS
// ============================================

// Get stored Discord user
ipcMain.handle('get-discord-user', () => {
  return store.get('discordUser', null);
});

// Check if user has logged in before
ipcMain.handle('has-logged-in-before', () => {
  return store.get('hasLoggedInBefore', false);
});

// "Login" - marks user as having logged in (for Welcome Back message)
ipcMain.handle('discord-login', async () => {
  if (isRpcConnected && rpc && rpc.user) {
    const discordUser = {
      id: rpc.user.id,
      username: rpc.user.username,
      displayName: rpc.user.global_name || rpc.user.username,
      discriminator: rpc.user.discriminator,
      avatar: rpc.user.avatar
    };
    store.set('discordUser', discordUser);
    store.set('hasLoggedInBefore', true);
    return discordUser;
  }
  return null;
});

// Logout - clear stored user data
ipcMain.handle('discord-logout', () => {
  store.delete('discordUser');
  // Keep hasLoggedInBefore so we can say "Welcome Back" if they reconnect
  return true;
});

// Update Discord Rich Presence
ipcMain.handle('update-discord-activity', (event, activity) => {
  setActivity(activity);
  return true;
});

// Check if Discord RPC is connected
ipcMain.handle('is-discord-connected', () => {
  return isRpcConnected;
});

// ============================================
// LEVEL MANAGEMENT IPC HANDLERS
// ============================================

// Get all preinstalled levels
ipcMain.handle('get-preinstalled-levels', async () => {
  try {
    const preinstallsPath = getPreinstallsPath();
    
    if (!fs.existsSync(preinstallsPath)) {
      return [];
    }

    const files = fs.readdirSync(preinstallsPath);
    const dflFiles = files.filter(f => f.endsWith('.dfl'));
    const levels = [];
    
    for (const file of dflFiles) {
      try {
        const filePath = path.join(preinstallsPath, file);
        const fileBuffer = fs.readFileSync(filePath);
        
        levels.push({
          fileName: file,
          data: fileBuffer.toString('base64'),
          isPreinstalled: true
        });
      } catch (err) {
        if (isDev) console.error(`Error reading ${file}:`, err.message);
      }
    }
    
    return levels;
  } catch (error) {
    if (isDev) console.error('Error loading preinstalled levels:', error);
    return [];
  }
});

// Get all custom levels
ipcMain.handle('get-custom-levels', async () => {
  try {
    const customPath = getCustomLevelsPath();
    const files = fs.readdirSync(customPath);
    const dflFiles = files.filter(f => f.endsWith('.dfl'));
    const levels = [];
    
    for (const file of dflFiles) {
      try {
        const filePath = path.join(customPath, file);
        const fileBuffer = fs.readFileSync(filePath);
        
        levels.push({
          fileName: file,
          data: fileBuffer.toString('base64'),
          isPreinstalled: false
        });
      } catch (err) {
        if (isDev) console.error(`Error reading ${file}:`, err.message);
      }
    }
    
    return levels;
  } catch (error) {
    if (isDev) console.error('Error loading custom levels:', error);
    return [];
  }
});

// Save a custom level
ipcMain.handle('save-custom-level', async (event, { fileName, data }) => {
  try {
    const customPath = getCustomLevelsPath();
    const filePath = path.join(customPath, fileName);
    
    const buffer = Buffer.from(data, 'base64');
    fs.writeFileSync(filePath, buffer);
    
    return { success: true, path: filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Delete a custom level
ipcMain.handle('delete-custom-level', async (event, fileName) => {
  try {
    const customPath = getCustomLevelsPath();
    const filePath = path.join(customPath, fileName);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return { success: true };
    } else {
      return { success: false, error: 'File not found' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Open file dialog to import a level
ipcMain.handle('open-level-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Import Level',
    filters: [
      { name: 'Deflect Levels', extensions: ['dfl'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile']
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  try {
    const filePath = result.filePaths[0];
    const fileName = path.basename(filePath);
    const fileBuffer = fs.readFileSync(filePath);
    
    return {
      fileName,
      data: fileBuffer.toString('base64')
    };
  } catch (error) {
    if (isDev) console.error('Error reading file:', error);
    return null;
  }
});

// Get paths info (for debugging in dev mode only)
ipcMain.handle('get-paths-info', async () => {
  if (!isDev) return null;
  
  return {
    preinstalls: getPreinstallsPath(),
    custom: getCustomLevelsPath(),
    userData: app.getPath('userData'),
    isDev
  };
});