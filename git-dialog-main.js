const { app, BrowserWindow, ipcMain } = require('electron');
const { execSync, exec } = require('child_process');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 700,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    resizable: true,
    title: 'Git Commit Interface',
    icon: null,
    frame: true,
    backgroundColor: '#1a1a2e',
  });

  mainWindow.loadFile('git-dialog.html');

  // Open DevTools in development
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Helper functions for Git operations
function execGit(command) {
  try {
    return execSync(command, { encoding: 'utf-8', cwd: process.cwd(), stdio: 'pipe' }).trim();
  } catch (error) {
    throw error;
  }
}

function execGitAsync(command) {
  return new Promise((resolve, reject) => {
    exec(command, { encoding: 'utf-8', cwd: process.cwd() }, (error, stdout, stderr) => {
      if (error) {
        reject({ error, stdout, stderr });
      } else {
        resolve({ stdout: stdout.trim(), stderr: stderr.trim() });
      }
    });
  });
}

// IPC handlers
ipcMain.handle('get-git-status', async () => {
  try {
    // Check if git repo
    execGit('git rev-parse --git-dir');
    
    const branch = execGit('git branch --show-current');
    const statusOutput = execGit('git status --short');
    
    const files = statusOutput
      ? statusOutput
          .split('\n')
          .filter(line => line.trim())
          .map(line => {
            const status = line.substring(0, 2);
            const fileName = line.substring(3);
            return {
              status: status.trim(),
              fileName: fileName,
              staged: status[0] !== ' ' && status[0] !== '?',
              unstaged: status[1] !== ' ' && status[1] !== '?',
            };
          })
      : [];
    
    const stagedFiles = execGit('git diff --cached --name-only');
    const staged = stagedFiles ? stagedFiles.split('\n').filter(f => f.trim()) : [];
    
    return {
      success: true,
      branch: branch || 'unknown',
      files,
      stagedFiles: staged,
      hasChanges: files.length > 0,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
});

ipcMain.handle('stage-files', async (event, files) => {
  try {
    // Reset all first
    execGit('git reset');
    
    // Stage selected files
    if (files && files.length > 0) {
      files.forEach(file => {
        execGit(`git add "${file}"`);
      });
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('commit', async (event, message) => {
  try {
    execGit(`git commit -m "${message.replace(/"/g, '\\"')}"`);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('push', async (event, branch) => {
  try {
    const result = await execGitAsync(`git push origin ${branch}`);
    return { success: true, output: result.stdout };
  } catch (error) {
    return { 
      success: false, 
      error: error.stderr || error.message,
      output: error.stdout 
    };
  }
});

ipcMain.on('close-window', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});

