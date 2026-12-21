import { memo } from 'react'
import type { TabData } from '../../hooks/useSessionTabs'
import { Icon } from '../Icon'

interface TabBarProps {
  tabs: TabData[]
  activeTabId: string | null
  onSelect: (id: string) => void
  onClose: (id: string) => void
  onOpen: () => void
}

function TabBarImpl({ tabs, activeTabId, onSelect, onClose, onOpen }: TabBarProps) {
  return (
    <div className="app-tabbar enter">
      <nav aria-label="Ecosystem configs" role="tablist" className="eco-tabs">
        {tabs.map((tab) => {
          const active = tab.id === activeTabId
          return (
            <div key={tab.id} className={`eco-tab ${active ? 'on' : ''}`}>
              <button
                type="button"
                role="tab"
                className="eco-tab-btn"
                aria-selected={active}
                onClick={() => onSelect(tab.id)}
                title={tab.filePath}
              >
                <span className="truncate">{tab.fileName}</span>
                {tab.error && (
                  <span
                    className="status-dot dot-danger"
                    title={tab.error}
                    aria-label="Config error"
                  />
                )}
              </button>
              <button
                type="button"
                className="icon-btn"
                style={{ minInlineSize: 24, minBlockSize: 24 }}
                onClick={(e) => {
                  e.stopPropagation()
                  onClose(tab.id)
                }}
                aria-label={`Close ${tab.fileName}`}
              >
                <Icon name="close" size={13} />
              </button>
            </div>
          )
        })}
      </nav>
      <div className="flex shrink-0 items-center py-1">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onOpen}
          title="Open an ecosystem config"
        >
          <Icon name="plus" size={14} />
          Open config
        </button>
      </div>
    </div>
  )
}

export const TabBar = memo(TabBarImpl)
