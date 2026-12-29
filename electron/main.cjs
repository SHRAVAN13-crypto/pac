const { app, BrowserWindow, session, shell } = require('electron');
const path = require('path');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 440,
    height: 840,
    minWidth: 360,
    minHeight: 620,
    title: 'Pac — Child Location & Safety Demo',
    backgroundColor: '#faf7f3',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Open tel: dialer links and external http(s) links in the OS default handler.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('tel:') || url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('tel:')) {
      event.preventDefault();
      shell.openExternal(url);
    } else if (
      (url.startsWith('https://') || url.startsWith('http://')) &&
      !url.startsWith('http://127.0.0.1') &&
      !url.startsWith('http://localhost')
    ) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Allow geolocation and notification permissions inside the Pac desktop window.
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'geolocation' || permission === 'notifications') {
      callback(true);
      return;
    }
    callback(false);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
