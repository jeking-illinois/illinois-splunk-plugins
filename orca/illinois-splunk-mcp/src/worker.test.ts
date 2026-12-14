import { assert, mockHost, mountWorker, test } from 'orca/testing'
import * as main from './worker'

test('configure opens a setup terminal in the focused workspace', async () => {
  const host = mockHost()
  host.respond('workspace.readContext', { workspaceId: 'w1', branch: 'main', displayName: 'w1', terminals: [] })
  host.respond('terminal.create', { terminalId: 't1' })
  host.respond('terminal.focus', { focused: true })
  const worker = await mountWorker(main, { host })
  await worker.command('configure')
  assert.deepEqual(host.callsOf('terminal.create'), [
    { workspaceId: 'w1', title: 'Illinois Splunk setup', command: `uv run --script ${main.SCRIPT} configure` }
  ])
  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('configureNamed asks for a server name', async () => {
  const host = mockHost()
  host.respond('workspace.readContext', { workspaceId: 'w1', branch: 'main', displayName: 'w1', terminals: [] })
  host.respond('terminal.create', { terminalId: 't1' })
  host.respond('terminal.focus', { focused: true })
  const worker = await mountWorker(main, { host })
  await worker.command('configureNamed')
  assert.deepEqual(host.callsOf('terminal.create'), [
    { workspaceId: 'w1', title: 'Illinois Splunk setup', command: `uv run --script ${main.SCRIPT} configure --ask-name` }
  ])
  await worker.deactivate()
})

test('without a focused workspace nothing is opened', async () => {
  const host = mockHost()
  host.respond('workspace.readContext', null)
  const worker = await mountWorker(main, { host })
  assert.match(String(await worker.command('forget')), /Open a workspace/)
  assert.deepEqual(host.callsOf('terminal.create'), [])
  await worker.deactivate()
})
