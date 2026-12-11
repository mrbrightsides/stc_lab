import React from 'react';

export type ActiveTab = 'gas' | 'trust' | 'evidence' | 'packing';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'gas', label: 'Gas Lab' },
  { id: 'trust', label: 'Trust Boundary' },
  { id: 'evidence', label: 'Evidence Hub' },
  { id: 'packing', label: 'Block Packing' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeTab, onSelectTab }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-8 px-6">
        <button
          type="button"
          onClick={() => onSelectTab('gas')}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
        >
          STC Lab
        </button>

        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`whitespace-nowrap border-b-2 py-4 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-700 text-blue-700 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
