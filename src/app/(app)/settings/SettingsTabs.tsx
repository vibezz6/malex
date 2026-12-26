"use client";

import { useEffect, useState, type ReactNode } from "react";
import { handleTabListKeyDown } from "@/lib/a11y/tabKeyNav";

export type SettingsTabId = "appearance" | "account" | "data";

const SETTINGS_TABS: readonly { id: SettingsTabId; label: string }[] = [
  { id: "appearance", label: "Appearance" },
  { id: "account", label: "Account" },
  { id: "data", label: "Data & Reset" },
];

export function parseSettingsHash(hash: string): SettingsTabId {
  const normalized = hash.replace(/^#/, "").trim().toLowerCase();
  if (normalized === "account") return "account";
  if (normalized === "data" || normalized === "archive") return "data";
  return "appearance";
}

interface SettingsTabsProps {
  appearancePanel: ReactNode;
  accountPanel: ReactNode;
  dataPanel: ReactNode;
}

export function SettingsTabs({
  appearancePanel,
  accountPanel,
  dataPanel,
}: SettingsTabsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>("appearance");

  useEffect(() => {
    function syncFromHash() {
      setActiveTab(parseSettingsHash(window.location.hash));
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  function selectTab(nextTab: SettingsTabId) {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const nextHash = `#${nextTab}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${nextHash}`);
      }
    }
  }

  return (
    <>
      <div
        role="tablist"
        aria-label="Settings sections"
        data-testid="settings-tablist"
        onKeyDown={(event) =>
          handleTabListKeyDown(event, SETTINGS_TABS, activeTab, selectTab, "settings-tab")
        }
        className="mt-6 flex flex-wrap gap-2 border-b border-[var(--hairline)] pb-4 text-sm"
      >
        {SETTINGS_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`settings-tab-${tab.id}`}
              type="button"
              role="tab"
              tabIndex={selected ? 0 : -1}
              aria-selected={selected}
              aria-controls={`settings-panel-${tab.id}`}
              onClick={() => selectTab(tab.id)}
              className={
                selected
                  ? "atelier-press inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-4 text-sm font-semibold text-[var(--accent-text)] shadow-[var(--sheet-shadow)] outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] sm:min-h-10"
                  : "atelier-press inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--muted)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-10"
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <div
          id="settings-panel-appearance"
          role="tabpanel"
          aria-labelledby="settings-tab-appearance"
          tabIndex={0}
          hidden={activeTab !== "appearance"}
          className="malex-sheet-swap outline-none focus-visible:shadow-[var(--focus-ring)]"
        >
          <div id="appearance" className="scroll-mt-20">
            {appearancePanel}
          </div>
        </div>

        <div
          id="settings-panel-account"
          role="tabpanel"
          aria-labelledby="settings-tab-account"
          tabIndex={0}
          hidden={activeTab !== "account"}
          className="malex-sheet-swap outline-none focus-visible:shadow-[var(--focus-ring)]"
        >
          <div id="account" className="scroll-mt-20">
            {accountPanel}
          </div>
        </div>

        <div
          id="settings-panel-data"
          role="tabpanel"
          aria-labelledby="settings-tab-data"
          tabIndex={0}
          hidden={activeTab !== "data"}
          className="malex-sheet-swap space-y-6 outline-none focus-visible:shadow-[var(--focus-ring)]"
        >
          <div id="data" className="scroll-mt-20">
            <span id="archive" className="sr-only" />
            {dataPanel}
          </div>
        </div>
      </div>
    </>
  );
}
