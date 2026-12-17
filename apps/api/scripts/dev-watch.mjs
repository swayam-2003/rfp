/**
 * Windows-safe dev: `nest build --watch` + debounced API restart (avoids nest start --watch taskkill bug).
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const apiRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const nestCli = path.join(apiRoot, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js')
const mainJs = path.join(apiRoot, 'dist', 'src', 'main.js')
const expressPkg = path.join(apiRoot, 'node_modules', 'express', 'package.json')

function ensureDeps() {
  if (fs.existsSync(expressPkg)) return
  console.error(
    '[dev-watch] Missing express. From repo root run: pnpm install',
  )
  process.exit(1)
}

let apiChild = null
let restartTimer = null

function startApi() {
  ensureDeps()
  if (apiChild) {
    apiChild.kill('SIGTERM')
    apiChild = null
  }
  apiChild = spawn(process.execPath, [mainJs], {
    cwd: apiRoot,
    stdio: 'inherit',
    env: process.env,
  })
  apiChild.on('exit', (code, signal) => {
    apiChild = null
    if (signal === 'SIGTERM' || signal === 'SIGINT') return
    if (code !== 0 && code !== null) {
      console.error(`[api] exited with code ${code}`)
      console.log('[dev-watch] will retry API in 3s (e.g. if Postgres was still starting)…')
      setTimeout(() => {
        if (fs.existsSync(mainJs)) startApi()
      }, 3000)
    }
  })
}

function scheduleRestart() {
  if (!fs.existsSync(mainJs)) return
  if (restartTimer) clearTimeout(restartTimer)
  restartTimer = setTimeout(() => {
    restartTimer = null
    console.log('[dev-watch] restarting API…')
    startApi()
  }, 600)
}

function waitForMainThenRun() {
  if (fs.existsSync(mainJs)) {
    console.log('[dev-watch] dist ready — starting API')
    startApi()
    fs.watch(path.dirname(mainJs), { persistent: true }, (_event, file) => {
      if (file === 'main.js' || file === 'main.js.map') scheduleRestart()
    })
    return
  }
  setTimeout(waitForMainThenRun, 250)
}

console.log('[dev-watch] compiling (nest build --watch)…')
const compiler = spawn(process.execPath, [nestCli, 'build', '--watch'], {
  cwd: apiRoot,
  stdio: 'inherit',
  env: process.env,
})
compiler.on('exit', (code, signal) => {
  if (signal) shutdown(signal)
  else if (code !== 0 && code !== null) process.exit(code)
})

waitForMainThenRun()

function shutdown(signal) {
  if (restartTimer) clearTimeout(restartTimer)
  if (apiChild) apiChild.kill('SIGTERM')
  process.exit(signal ? 0 : 0)
}
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))