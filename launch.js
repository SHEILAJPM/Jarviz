/**
 * launch.js — Launcher that strips ELECTRON_RUN_AS_NODE before starting Electron.
 * VS Code (and other Electron-based hosts) set ELECTRON_RUN_AS_NODE=1 in child
 * processes, which puts Electron into plain-Node mode and breaks require('electron').
 * Running Electron through this script fixes that.
 */
const { spawnSync } = require('child_process');
const path = require('path');

const electronExe = path.join(__dirname, 'node_modules', 'electron', 'dist', 'electron.exe');

// Build a clean env without ELECTRON_RUN_AS_NODE
const env = Object.assign({}, process.env);
delete env.ELECTRON_RUN_AS_NODE;

const result = spawnSync(electronExe, [__dirname], {
  stdio: 'inherit',
  env,
  cwd: __dirname,
});

process.exit(result.status ?? 0);
