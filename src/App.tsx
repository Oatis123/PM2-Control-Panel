import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { EcosystemApp } from '../shared/types'
import { EnvBanner } from './components/env/EnvBanner'
import { IconSprite } from './components/Icon'
import { Splitter } from './components/layout/Splitter'
import { StatusBar, type Theme } from './components/layout/StatusBar'
import { LogViewer, type LogPanelTab } from './components/logs/LogViewer'
import { ProcessTable } from './components/processes/ProcessTable'
import { TabBar } from './components/tabs/TabBar'
import { ToastStack, type ToastItem } from './components/ToastStack'
import { Vivi } from './components/Vivi'
import { useEnv } from './hooks/useEnv'
import { usePm2Processes } from './hooks/usePm2Processes'
import { useSessionTabs } from './hooks/useSessionTabs'

const NO_APPS: EcosystemApp[] = []

function loadInitialTheme(): Theme {
  const saved = localStorage.getItem('pm2-theme')
  if (saved === 'carbon' || saved === 'field' || saved === 'auto') return saved
  // Migrate legacy v2.1 theme names
  if (saved === 'dark') return 'carbon'
  if (saved === 'light') return 'field'
  return 'auto'
}

export default function App() {
  const { env, progress, checkAndInstall, refresh: refreshEnv } = useEnv()
  const {
    ready,
    tabs,
    activeTabId,
    activeTab,
    globalError,
    setGlobalError,
    openConfigDialog,
    openConfigPath,
    closeTab,
    selectTab,
    reloadActiveTab
  } = useSessionTabs()

  const envReady = env.status === 'ready'
  const pm2 = usePm2Processes(envReady || env.status === 'missing')

  const [theme, setTheme] = useState<Theme>(loadInitialTheme)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastTimers = useRef<Map<string, number>>(new Map())

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }])
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
      toastTimers.current.delete(id)
    }, 3600)
    toastTimers.current.set(id, timer)
  }, [])

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimers.current.get(id)
    if (timer != null) {
      window.clearTimeout(timer)
      toastTimers.current.delete(id)
    }
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  useEffect(() => {
    const timers = toastTimers.current
    return () => {
      timers.forEach((t) => window.clearTimeout(t))
      timers.clear()
    }
  }, [])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('pm2-theme', theme)
  }, [theme])

  const [selectedApp, setSelectedApp] = useState<string | null>(null)
  const [logHeight, setLogHeight] = useState(224)
  const [logTab, setLogTab] = useState<LogPanelTab>('config')

  const apps = activeTab?.apps ?? NO_APPS
  const appNames = useMemo(() => apps.map((a) => a.name), [apps])
  const activeFilePath = activeTab?.filePath
  const effectiveSelected =
    selectedApp && apps.some((a) => a.name === selectedApp)
      ? selectedApp
      : apps[0]?.name ?? null

  useEffect(() => {
    setLogTab('config')
  }, [activeTabId])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const files = Array.from(e.dataTransfer.files)
      const js = files.find((f) => /\.(js|cjs|mjs)$/i.test(f.name))
      if (!js) {
        setGlobalError('Please drop a .js ecosystem config file')
        return
      }
      const path = (js as File & { path?: string }).path
      if (path) {
        void openConfigPath(path)
      } else {
        setGlobalError('Could not resolve dropped file path')
      }
    },
    [openConfigPath, setGlobalError]
  )

  const {
    startConfig,
    stopAll,
    restartAll,
    startApp,
    stopApp,
    restartApp,
    deleteApp
  } = pm2

  const handleSelectApp = useCallback((name: string) => {
    setSelectedApp(name)
    setLogTab('process')
  }, [])
  const handleStartAll = useCallback(() => {
    if (activeFilePath) {
      void startConfig(activeFilePath)
      notify('Starting all processes', 'info')
    }
  }, [activeFilePath, startConfig, notify])
  const handleStopAll = useCallback(() => {
    void stopAll(appNames)
    notify('Stopping all processes', 'info')
  }, [appNames, stopAll, notify])
  const handleRestartAll = useCallback(() => {
    void restartAll(appNames, activeFilePath)
    notify('Restarting all processes', 'info')
  }, [appNames, activeFilePath, restartAll, notify])
  const handleStart = useCallback(
    (name: string) => {
      void startApp(name, activeFilePath)
      notify(`Starting ${name}`, 'info')
    },
    [activeFilePath, startApp, notify]
  )
  const handleStop = useCallback(
    (name: string) => {
      void stopApp(name)
      notify(`Stopping ${name}`, 'info')
    },
    [stopApp, notify]
  )
  const handleRestart = useCallback(
    (name: string) => {
      void restartApp(name, activeFilePath)
      notify(`Restarting ${name}`, 'info')
    },
    [activeFilePath, restartApp, notify]
  )
  const handleDelete = useCallback(
    (name: string) => {
      void deleteApp(name)
      notify(`Deleted ${name}`, 'ok')
    },
    [deleteApp, notify]
  )
  const handleOpenConfig = useCallback(() => void openConfigDialog(), [openConfigDialog])
  const handleReloadConfig = useCallback(() => {
    void reloadActiveTab()
    notify('Reloaded config from disk', 'ok')
  }, [reloadActiveTab, notify])
  const handleInstall = useCallback(() => void checkAndInstall(), [checkAndInstall])
  const handleRetryEnv = useCallback(() => void refreshEnv(), [refreshEnv])

  if (!ready) {
    return (
      <div className="app-shell items-center justify-center gap-3">
        <IconSprite />
        <Vivi state="think" size={72} transparent />
        <p className="text-[14px] text-muted">Restoring last session</p>
      </div>
    )
  }

  return (
    <div
      className="app-shell"
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={handleDrop}
    >
      <IconSprite />

      <StatusBar env={env} progress={progress} theme={theme} onThemeChange={setTheme} />
      <EnvBanner
        env={env}
        progress={progress}
        onInstall={handleInstall}
        onRetry={handleRetryEnv}
      />

      {tabs.length > 0 && (
        <TabBar
          tabs={tabs}
          activeTabId={activeTabId}
          onSelect={selectTab}
          onClose={closeTab}
          onOpen={handleOpenConfig}
        />
      )}

      {(globalError || activeTab?.error) && (
        <div className="app-strip" role="alert">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="status-dot dot-danger shrink-0" aria-hidden="true" />
            <span className="truncate text-[13px] text-danger">
              {globalError ?? activeTab?.error}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm shrink-0"
            onClick={() => setGlobalError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <Splitter bottomHeight={logHeight} onBottomHeightChange={setLogHeight}>
        <ProcessTable
          apps={apps}
          processes={pm2.processes}
          filePath={activeTab?.filePath ?? null}
          busy={pm2.busy}
          selectedApp={effectiveSelected}
          onSelectApp={handleSelectApp}
          onStartAll={handleStartAll}
          onStopAll={handleStopAll}
          onRestartAll={handleRestartAll}
          onStart={handleStart}
          onStop={handleStop}
          onRestart={handleRestart}
          onDelete={handleDelete}
          onOpenConfig={handleOpenConfig}
          onReloadConfig={handleReloadConfig}
          reloading={Boolean(activeTab?.loading)}
          quietOpen={env.status === 'missing' || env.status === 'error'}
          error={pm2.error}
        />
        <LogViewer
          configName={activeTab?.fileName ?? null}
          appNames={appNames}
          selectedApp={effectiveSelected}
          activeTab={logTab}
          onTabChange={setLogTab}
          onNotify={notify}
        />
      </Splitter>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
