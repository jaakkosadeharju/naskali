import { Menu, dialog, shell, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import type { MenuCommand } from '../shared/menuCommands'

export function installApplicationMenu(window: BrowserWindow): void {
  const mac = process.platform === 'darwin'
  const blockCommentShortcut = process.platform === 'linux' ? 'Ctrl+Shift+A' : 'Alt+Shift+A'
  const command = (id: MenuCommand, label: string, accelerator?: string, registerAccelerator = true): MenuItemConstructorOptions => ({
    id,
    label,
    accelerator,
    registerAccelerator,
    enabled: false,
    click: () => {
      if (!window.isDestroyed()) window.webContents.send('menu:command', id)
    }
  })
  const template: MenuItemConstructorOptions[] = [
    ...(mac ? [{ role: 'appMenu' } as const] : []),
    {
      label: 'File',
      submenu: [
        command('new-query', 'New Query Tab', 'CommandOrControl+T'),
        command('save-query', 'Save Query…', 'CommandOrControl+S'),
        command('close-tab', 'Close Tab', 'CommandOrControl+W'),
        { type: 'separator' },
        command('export-csv', 'Export as CSV…'),
        command('export-json', 'Export as JSON…'),
        ...(mac ? [] : [{ type: 'separator' } as const, { role: 'quit' } as const])
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
        { type: 'separator' },
        command('toggle-line-comment', 'Toggle Line Comment', 'CommandOrControl+/', false),
        command('toggle-block-comment', 'Toggle Block Comment', blockCommentShortcut, false),
        command('format-sql', 'Format SQL', 'Alt+Shift+F', false),
        { type: 'separator' },
        command('copy-csv', 'Copy as CSV'),
        command('copy-json', 'Copy as JSON'),
        command('copy-json-with-headers', 'Copy as JSON with Headers')
      ]
    },
    {
      label: 'Connection',
      submenu: [
        command('connect', 'Connect…'),
        command('disconnect', 'Disconnect'),
        { type: 'separator' },
        command('refresh-schema', 'Refresh Schema')
      ]
    },
    {
      label: 'Query',
      submenu: [
        command('run-query', 'Run Selection or Statement', 'CommandOrControl+Enter', false),
        command('cancel-query', 'Cancel Running Query'),
        { type: 'separator' },
        command('open-transaction', 'Open Transaction'),
        command('commit-transaction', 'Commit'),
        command('rollback-transaction', 'Rollback')
      ]
    },
    {
      label: 'View',
      submenu: [
        command('find-table', 'Find Table…', 'CommandOrControl+P', false),
        command('refresh-table-data', 'Refresh Table Data', 'CommandOrControl+R', false),
        command('toggle-inspector', 'Toggle Value Inspector'),
        { type: 'separator' },
        { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Keyboard Shortcuts',
          click: () => {
            if (window.isDestroyed()) return
            const mod = mac ? '⌘' : 'Ctrl+'
            void dialog.showMessageBox(window, {
              title: 'Keyboard Shortcuts',
              message: 'Keyboard Shortcuts',
              detail: [
                `${mod}N or ${mod}T    New query tab`,
                `${mod}S    Save query`,
                `${mod}W    Close tab`,
                'Ctrl+Tab or Ctrl+Shift+Tab    Switch tabs in either direction',
                `${mod}Enter or F5    Run selection or statement in a query tab`,
                `${mod}/    Toggle SQL line comment (${mod}Shift+7 on Finnish keyboards)`,
                `${blockCommentShortcut}    Toggle SQL block comment`,
                'Alt+Shift+F    Format SQL',
                `${mod}P    Find table`,
                `${mod}R or F5    Refresh table data`,
                `${mod}I    Toggle Value Inspector outside the SQL editor`,
                'Alt+Shift+Left or Right    Move focused tab',
                'Shift+F10    Open the selected cell’s copy menu'
              ].join('\n')
            })
          }
        },
        {
          label: 'Report an Issue…',
          click: () => { void shell.openExternal('https://github.com/jaakkosadeharju/naskali/issues/new') }
        },
        { type: 'separator' },
        { role: 'about', label: 'About Naskali' }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
  const commands = menu.items.flatMap((item) => item.submenu?.items.filter((entry) => entry.id) ?? [])
  window.webContents.ipc.on('menu:availability', (event, enabled: MenuCommand[]) => {
    if (event.senderFrame !== window.webContents.mainFrame || !Array.isArray(enabled)) return
    const available = new Set(enabled)
    for (const item of commands) item.enabled = available.has(item.id as MenuCommand)
  })
  window.on('closed', () => {
    for (const item of commands) item.enabled = false
  })
}
