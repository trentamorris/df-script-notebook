import React from "react";
import PanelNavigation from "../../../../elements/panel-navigation/PanelNavigation";
import { NavigationPanelItem } from "../../../../elements/panel-navigation/types";
import { CheckRounded, CloseRounded, AddRounded } from "@mui/icons-material";

export interface NotebookHeaderPackagesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  anchorEl: HTMLElement | null;
  packages?: Record<string, string>;
  onAddPackage?: (name: string, version: string) => void;
  onRemovePackage?: (name: string) => void;
}

export default function NotebookHeaderPackagesPanel({
  isOpen,
  onClose,
  packages = {},
  onAddPackage,
  onRemovePackage,
}: NotebookHeaderPackagesPanelProps) {
  const [isAdding, setIsAdding] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newVersion, setNewVersion] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);

  const resolveAndAdd = async (name: string, version: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const resolvedVersion = version.trim() || "latest";
    onAddPackage?.(trimmedName, resolvedVersion);
  };

  const allPackages: Array<{ name: string; version: string; builtIn?: boolean }> = [
    { name: "df-script", version: packages["df-script"] ?? "2.6.0", builtIn: true },
    ...Object.entries(packages)
      .filter(([name]) => name !== "df-script")
      .map(([name, version]) => ({ name, version })),
  ];

  const items: NavigationPanelItem[] = [
    ...allPackages.map((pkg) => ({
      id: `pkg-${pkg.name}`,
      label: pkg.name,
      render: () => (
        <div className="flex items-center justify-between gap-6 w-full h-8">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-2 h-2 rounded-[8px] shrink-0 ${
                pkg.version === "error" ? "bg-red-400" : "bg-emerald-400"
              }`}
            />
            <span className="text-base text-white/90 font-medium tracking-wide truncate">
              {pkg.name}@{pkg.version}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {pkg.builtIn ? (
              <span className="w-6 shrink-0" />
            ) : (
              <button
                type="button"
                onClick={() => onRemovePackage?.(pkg.name)}
                className="w-6 h-6 flex items-center justify-center text-white/85 hover:text-red-400 cursor-pointer shrink-0"
              >
                <CloseRounded sx={{ fontSize: 20 }} />
              </button>
            )}
          </div>
        </div>
      ),
    })),
    ...(isAdding
      ? [
          {
            id: "new-package-row",
            label: "New package",
            render: () => (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const atIdx = newName.lastIndexOf("@");
                  const parsedName = atIdx > 0 ? newName.slice(0, atIdx) : newName;
                  const parsedVer = atIdx > 0 ? newName.slice(atIdx + 1) : newVersion;
                  await resolveAndAdd(parsedName, parsedVer);
                  setNewName("");
                  setNewVersion("");
                  setIsAdding(false);
                }}
                onBlur={async (e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node) && newName.trim()) {
                    const atIdx = newName.lastIndexOf("@");
                    const parsedName = atIdx > 0 ? newName.slice(0, atIdx) : newName;
                    const parsedVer = atIdx > 0 ? newName.slice(atIdx + 1) : newVersion;
                    await resolveAndAdd(parsedName, parsedVer);
                    setNewName("");
                    setNewVersion("");
                    setIsAdding(false);
                  }
                }}
                className="flex items-center justify-between gap-6 w-full h-8"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="w-2 h-2 rounded-[8px] shrink-0 bg-white/30" />
                  <input
                    type="text"
                    size={1}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="package@latest"
                    disabled={isLoading}
                    className="w-full min-w-0 bg-transparent border-0 text-base text-white/90 font-medium tracking-wide placeholder:text-white/35 focus:outline-none p-0"
                    autoFocus
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {newName.trim() && (
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-6 h-6 flex items-center justify-center text-white/85 hover:text-white cursor-pointer shrink-0"
                    >
                      <CheckRounded sx={{ fontSize: 20 }} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdding(false);
                      setNewName("");
                      setNewVersion("");
                    }}
                    className="w-6 h-6 flex items-center justify-center text-white/85 hover:text-red-400 cursor-pointer shrink-0"
                  >
                    <CloseRounded sx={{ fontSize: 20 }} />
                  </button>
                </div>
              </form>
            ),
          },
        ]
      : []),
    {
      id: "add-package-btn",
      label: "Add Package",
      onClick: () => setIsAdding(true),
      render: () => (
        <div className="flex items-center justify-center gap-2 w-full h-8 text-base font-medium tracking-wide text-white/80 hover:text-white">
          <AddRounded sx={{ fontSize: 18 }} />
          <span>Add Package</span>
        </div>
      ),
    },
  ];

  return (
    <div style={{ "--panel-nav-hover": "transparent" } as React.CSSProperties}>
      <PanelNavigation
        isOpen={isOpen}
        onClose={onClose}
        isModal={true}
        title={<span className="text-sm font-semibold">Packages</span> as any}
        items={items}
        className="!min-w-[300px] !w-auto !max-w-none"
      />
    </div>
  );
}
