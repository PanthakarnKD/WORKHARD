import { spawn } from 'node:child_process'

const server = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    '--host',
    '127.0.0.1',
    '--port',
    '5174',
    '--strictPort',
  ],
  { stdio: ['ignore', 'pipe', 'pipe'] },
)
let started = false
const timeout = setTimeout(() => {
  console.error('Application startup timed out')
  process.exitCode = 1
  server.kill()
}, 15000)
server.stdout.on('data', async (chunk) => {
  const esc = String.fromCharCode(27)
  const plain = chunk
    .toString()
    .replace(new RegExp(`${esc}\\[[0-9;]*m`, 'g'), '')
  if (started || !plain.includes('Local:')) return
  started = true
  try {
    const response = await fetch('http://127.0.0.1:5174/')
    const html = await response.text()
    if (!response.ok || !html.includes('id="root"'))
      throw new Error('Application response was unexpected')
    console.log(`Application HTTP smoke test passed (${response.status})`)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  } finally {
    clearTimeout(timeout)
    server.kill()
  }
})
server.stderr.on('data', (chunk) => process.stderr.write(chunk))
server.on('exit', (code) => {
  clearTimeout(timeout)
  if (!started && code !== null && code !== 0) process.exitCode = 1
})
