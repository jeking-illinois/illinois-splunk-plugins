// Palette commands that open a terminal in the focused workspace and run the credential setup.
// The token is typed into that terminal (hidden) and saved by the script to the OS credential
// store; it never passes through this worker, Orca's settings or the plugin's files.
// Orca transpiles this file when it loads: no build step.
import type { OrcaWorkerApi } from 'orca/worker'

// Same pinned script the manifest's mcpServers entry runs, so setup and serve agree on storage.
export const SCRIPT =
  'https://raw.githubusercontent.com/jeking-illinois/illinois-splunk-plugins/e6f188fe0b324a07d009005c91e56c917c049469/codex/plugins/illinois-splunk-mcp/splunk_mcp.py'

const ACTIONS: Record<string, { title: string; args: string; done: string }> = {
  configure: {
    title: 'Illinois Splunk setup',
    args: 'configure',
    done: 'Enter the MCP URL and your token in the "Illinois Splunk setup" terminal, then start a new agent session.'
  },
  configureFromClipboard: {
    title: 'Illinois Splunk setup',
    args: 'configure --from-clipboard',
    done: 'Follow the prompts in the "Illinois Splunk setup" terminal, then start a new agent session.'
  },
  configureNamed: {
    title: 'Illinois Splunk setup',
    args: 'configure --ask-name',
    done: 'Enter a server name, the MCP URL, and its token in the "Illinois Splunk setup" terminal. Then add an MCP server in Orca that runs the command it prints.'
  },
  forget: {
    title: 'Illinois Splunk forget',
    args: 'forget',
    done: 'Removed the saved Illinois Splunk token from your OS credential store.'
  }
}

export default function activate(orca: OrcaWorkerApi): void {
  for (const [id, action] of Object.entries(ACTIONS)) {
    orca.commands.register(id, async () => {
      const context = await orca.host.call('workspace.readContext', {})
      if (!context?.workspaceId) {
        return 'Open a workspace first: the setup runs in a terminal there.'
      }
      const { terminalId } = await orca.host.call('terminal.create', {
        workspaceId: context.workspaceId,
        title: action.title,
        command: `uv run --script ${SCRIPT} ${action.args}`
      })
      await orca.host.call('terminal.focus', { terminalId }).catch(() => undefined)
      return action.done
    })
  }
}
