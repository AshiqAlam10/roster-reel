// Starts Vitest from the folder's real path. VS Code on Windows can open a terminal in "c:\..." instead
// of "C:\...", which makes Vitest load itself twice and fail every file before a single test runs.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'

const root = realpathSync.native(process.cwd())
const bin = join(root, 'node_modules', 'vitest', 'vitest.mjs')
const { status } = spawnSync(process.execPath, [bin, 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' })
process.exit(status ?? 1)
