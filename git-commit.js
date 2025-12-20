#!/usr/bin/env node

import inquirer from 'inquirer';
import { execSync, exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Helper functions
function execGit(command) {
  try {
    return execSync(command, { encoding: 'utf-8', stdio: 'pipe' }).trim();
  } catch (error) {
    return '';
  }
}

function execGitAsync(command) {
  return execAsync(command, { encoding: 'utf-8' })
    .then(({ stdout }) => stdout.trim())
    .catch(() => '');
}

function getGitStatus() {
  const statusOutput = execGit('git status --short');
  if (!statusOutput) return { files: [], hasChanges: false };
  
  const files = statusOutput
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
    });
  
  return { files, hasChanges: files.length > 0 };
}

function getStagedFiles() {
  const staged = execGit('git diff --cached --name-only');
  return staged ? staged.split('\n').filter(f => f.trim()) : [];
}

async function selectFiles(files) {
  const choices = files.map((file, index) => {
    return {
      name: `${file.fileName} ${file.staged ? '(staged)' : ''}`,
      value: file.fileName,
      checked: file.staged,
      short: file.fileName,
    };
  });

  const { selectedFiles } = await inquirer.prompt([
    {
      type: 'checkbox',
      name: 'selectedFiles',
      message: 'Select files to stage (↑↓ to navigate, Space to toggle, Enter to confirm):',
      choices: [
        new inquirer.Separator('─'.repeat(50)),
        ...choices,
        new inquirer.Separator('─'.repeat(50)),
        { name: 'Select All', value: '__ALL__' },
        { name: 'Deselect All', value: '__NONE__' },
      ],
      pageSize: 15,
      loop: false,
    },
  ]);

  // Handle special options
  if (selectedFiles.includes('__ALL__')) {
    return files.map(f => f.fileName);
  }
  if (selectedFiles.includes('__NONE__')) {
    return [];
  }
  
  return selectedFiles.filter(f => f !== '__ALL__' && f !== '__NONE__');
}

async function getCommitMessage() {
  const { message } = await inquirer.prompt([
    {
      type: 'input',
      name: 'message',
      message: 'Enter commit message:',
      validate: (input) => {
        if (!input.trim()) {
          return 'Commit message cannot be empty';
        }
        return true;
      },
    },
  ]);
  return message.trim();
}

async function confirmCommit(message, filesCount) {
  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: `Confirm commit with message "${message}" for ${filesCount} file${filesCount !== 1 ? 's' : ''}?`,
      default: true,
    },
  ]);
  return confirm;
}

async function shouldPush() {
  const { push } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'push',
      message: 'Push to remote?',
      default: false,
    },
  ]);
  return push;
}

async function main() {
  console.log('\nGit Commit Interface\n');
  console.log('='.repeat(50) + '\n');

  // Check if we're in a git repository
  try {
    execGit('git rev-parse --git-dir');
  } catch (error) {
    console.error('Error: Not a git repository');
    process.exit(1);
  }

  // Get current branch
  const currentBranch = execGit('git branch --show-current');
  console.log(`Current branch: ${currentBranch || 'not found'}\n`);

  // Get git status
  const { files, hasChanges } = getGitStatus();
  
  if (!hasChanges) {
    console.log('No changes to commit\n');
    process.exit(0);
  }

  // Show current status
  console.log('Status:');
  const stagedFiles = getStagedFiles();
  const unstagedFiles = files.filter(f => !f.staged).map(f => f.fileName);
  
  if (stagedFiles.length > 0) {
    console.log(`  ${stagedFiles.length} file${stagedFiles.length !== 1 ? 's' : ''} already staged:`);
    stagedFiles.forEach(file => console.log(`     - ${file}`));
  }
  
  if (unstagedFiles.length > 0) {
    console.log(`  ${unstagedFiles.length} file${unstagedFiles.length !== 1 ? 's' : ''} not staged:`);
    unstagedFiles.slice(0, 5).forEach(file => console.log(`     - ${file}`));
    if (unstagedFiles.length > 5) {
      console.log(`     ... and ${unstagedFiles.length - 5} more file${unstagedFiles.length - 5 !== 1 ? 's' : ''}`);
    }
  }
  
  console.log();

  // Select files to stage
  const filesToStage = await selectFiles(files);
  
  if (filesToStage.length === 0) {
    console.log('\nNo files selected. Cancelling...\n');
    process.exit(0);
  }

  // Stage selected files
  console.log(`\nStaging files...`);
  try {
    // First unstage all
    execGit('git reset');
    // Then stage selected files
    if (filesToStage.length > 0) {
      filesToStage.forEach(file => {
        execGit(`git add "${file}"`);
      });
    }
    console.log(`${filesToStage.length} file${filesToStage.length !== 1 ? 's' : ''} staged\n`);
  } catch (error) {
    console.error(`Error staging files:`, error.message);
    process.exit(1);
  }

  // Get commit message
  const commitMessage = await getCommitMessage();

  // Confirm commit
  const confirmed = await confirmCommit(commitMessage, filesToStage.length);
  if (!confirmed) {
    console.log('\nCancelled by user\n');
    process.exit(0);
  }

  // Commit
  console.log('\nCommitting...');
  try {
    execGit(`git commit -m "${commitMessage.replace(/"/g, '\\"')}"`);
    console.log('Commit successful!\n');
  } catch (error) {
    console.error('Error committing:', error.message);
    process.exit(1);
  }

  // Ask about push
  const push = await shouldPush();
  if (push) {
    console.log('\nPushing...');
    try {
      const { stdout, stderr } = await execGitAsync(`git push origin ${currentBranch}`);
      if (stdout) console.log(stdout);
      if (stderr && !stderr.includes('up to date')) console.log(stderr);
      console.log('Push successful!\n');
    } catch (error) {
      console.error('Error pushing:', error.message);
      if (error.stdout) console.log(error.stdout);
      if (error.stderr) console.log(error.stderr);
      process.exit(1);
    }
  } else {
    console.log('\nCommit completed successfully! (not pushed)\n');
  }
}

// Run the script
main().catch(error => {
  console.error('\nError:', error.message);
  process.exit(1);
});

