const { ipcRenderer } = require('electron');

let gitStatus = null;
let selectedFiles = new Set();
let refreshInterval = null;

// DOM elements
const loadingEl = document.getElementById('loading');
const mainContentEl = document.getElementById('main-content');
const errorMessageEl = document.getElementById('error-message');
const branchInfoEl = document.getElementById('branch-info');
const filesListEl = document.getElementById('files-list');
const commitMessageEl = document.getElementById('commit-message');
const pushCheckboxEl = document.getElementById('push-checkbox');
const commitBtnEl = document.getElementById('commit-btn');
const cancelBtnEl = document.getElementById('cancel-btn');
const selectAllBtnEl = document.getElementById('select-all');
const deselectAllBtnEl = document.getElementById('deselect-all');
const refreshBtnEl = document.getElementById('refresh-btn');

// Initialize
async function init() {
  await refreshStatus();
  // Auto-refresh every 5 seconds
  startAutoRefresh();
}

async function refreshStatus() {
  showLoading();
  
  try {
    // Save current selections
    const currentSelections = new Set(selectedFiles);
    const currentMessage = commitMessageEl.value;
    
    gitStatus = await ipcRenderer.invoke('get-git-status');
    
    if (!gitStatus.success) {
      showError(gitStatus.error || 'Error loading Git status');
      return;
    }
    
    if (!gitStatus.hasChanges) {
      showError('No changes to commit');
      return;
    }
    
    // Restore selections that still exist, or add newly staged files
    selectedFiles.clear();
    gitStatus.files.forEach(file => {
      if (currentSelections.has(file.fileName) || file.staged) {
        selectedFiles.add(file.fileName);
      }
    });
    
    // Restore commit message
    commitMessageEl.value = currentMessage;
    
    renderStatus();
    renderFiles();
    updateCommitButton();
    hideLoading();
    showMainContent();
  } catch (error) {
    showError('Error: ' + error.message);
  }
}

function startAutoRefresh() {
  // Clear any existing interval
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
  
  // Refresh every 5 seconds
  refreshInterval = setInterval(() => {
    refreshStatus();
  }, 5000);
}

function stopAutoRefresh() {
  if (refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
  }
}

function showLoading() {
  loadingEl.style.display = 'block';
  mainContentEl.style.display = 'none';
  errorMessageEl.style.display = 'none';
}

function hideLoading() {
  loadingEl.style.display = 'none';
}

function showMainContent() {
  mainContentEl.style.display = 'block';
}

function showError(message) {
  errorMessageEl.textContent = message;
  errorMessageEl.style.display = 'block';
  loadingEl.style.display = 'none';
  mainContentEl.style.display = 'none';
}

function renderStatus() {
  branchInfoEl.textContent = `Branch: ${gitStatus.branch}`;
}

function renderFiles() {
  filesListEl.innerHTML = '';
  
  gitStatus.files.forEach(file => {
    const isChecked = selectedFiles.has(file.fileName);
    const statusClass = getStatusClass(file);
    const statusIcon = getStatusIcon(file);
    
    const fileItem = document.createElement('div');
    fileItem.className = 'file-item';
    fileItem.innerHTML = `
      <input 
        type="checkbox" 
        id="file-${file.fileName}" 
        ${isChecked ? 'checked' : ''}
        onchange="toggleFile('${file.fileName.replace(/'/g, "\\'")}')"
      >
      <label for="file-${file.fileName}">
        ${statusIcon} ${file.fileName}
        <span class="file-status ${statusClass}">${getStatusText(file)}</span>
      </label>
    `;
    
    filesListEl.appendChild(fileItem);
  });
}

function getStatusIcon(file) {
  if (file.staged) return '';
  if (file.status.includes('??')) return '';
  if (file.status.includes('M')) return '';
  if (file.status.includes('D')) return '';
  if (file.status.includes('A')) return '';
  return '';
}

function getStatusClass(file) {
  if (file.staged) return 'staged';
  if (file.status.includes('??')) return 'new';
  if (file.status.includes('M')) return 'modified';
  if (file.status.includes('D')) return 'deleted';
  return '';
}

function getStatusText(file) {
  if (file.staged) return 'staged';
  if (file.status.includes('??')) return 'new';
  if (file.status.includes('M')) return 'modified';
  if (file.status.includes('D')) return 'deleted';
  if (file.status.includes('A')) return 'added';
  return '';
}

function toggleFile(fileName) {
  if (selectedFiles.has(fileName)) {
    selectedFiles.delete(fileName);
  } else {
    selectedFiles.add(fileName);
  }
  updateCommitButton();
}

function selectAllFiles() {
  gitStatus.files.forEach(file => {
    selectedFiles.add(file.fileName);
  });
  renderFiles();
  updateCommitButton();
}

function deselectAllFiles() {
  selectedFiles.clear();
  renderFiles();
  updateCommitButton();
}

function updateCommitButton() {
  commitBtnEl.disabled = selectedFiles.size === 0 || !commitMessageEl.value.trim();
}

async function performCommit() {
  const message = commitMessageEl.value.trim();
  
  if (!message) {
    showError('Please enter a commit message');
    return;
  }
  
  if (selectedFiles.size === 0) {
    showError('Please select at least one file');
    return;
  }
  
  commitBtnEl.disabled = true;
  showLoading();
  
  try {
    // Stage files
    const stageResult = await ipcRenderer.invoke('stage-files', Array.from(selectedFiles));
    if (!stageResult.success) {
      showError('Error staging files: ' + stageResult.error);
      commitBtnEl.disabled = false;
      return;
    }
    
    // Commit
    const commitResult = await ipcRenderer.invoke('commit', message);
    if (!commitResult.success) {
      showError('Error committing: ' + commitResult.error);
      commitBtnEl.disabled = false;
      return;
    }
    
    // Push if requested
    if (pushCheckboxEl.checked) {
      const pushResult = await ipcRenderer.invoke('push', gitStatus.branch);
      if (!pushResult.success) {
        showError('Error pushing: ' + pushResult.error);
        commitBtnEl.disabled = false;
        return;
      }
    }
    
    // Success!
    alert('Commit successful' + (pushCheckboxEl.checked ? ' and pushed.' : ''));
    
    // Stop auto-refresh and close window
    stopAutoRefresh();
    const { ipcRenderer } = require('electron');
    ipcRenderer.send('close-window');
  } catch (error) {
    showError('Error: ' + error.message);
    commitBtnEl.disabled = false;
  }
}

function cancel() {
  stopAutoRefresh();
  const { ipcRenderer } = require('electron');
  ipcRenderer.send('close-window');
}

// Make functions available globally for inline handlers
window.toggleFile = toggleFile;

// Event listeners
selectAllBtnEl.addEventListener('click', selectAllFiles);
deselectAllBtnEl.addEventListener('click', deselectAllFiles);
refreshBtnEl.addEventListener('click', refreshStatus);
commitBtnEl.addEventListener('click', performCommit);
cancelBtnEl.addEventListener('click', cancel);
commitMessageEl.addEventListener('input', updateCommitButton);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + Enter to commit
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    if (!commitBtnEl.disabled) {
      performCommit();
    }
  }
  // Escape to cancel
  if (e.key === 'Escape') {
    cancel();
  }
});

// Initialize on load
init();

