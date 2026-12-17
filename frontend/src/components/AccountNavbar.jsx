import { useState } from "react";
import { Link } from "react-router-dom";

const focusClass = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest";

function ProfileAvatar({ user }) {
  const [failed, setFailed] = useState(false);
  const initials = (user.name || "User").trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/15 bg-primary-container text-sm font-semibold text-on-primary-container">
      {user.avatar && !failed ? (
        <img src={user.avatar} alt="" onError={() => setFailed(true)} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
      ) : <span aria-hidden="true">{initials}</span>}
    </span>
  );
}

export default function AccountNavbar({ user, onLogout, signingOut, error }) {
  const toggleNavigation = () => {
    window.dispatchEvent(new Event(window.innerWidth < 768
      ? "open-mobile-navigation" : "toggle-desktop-navigation"));
  };
  const role = { "super-admin": "Super admin", admin: "Administrator", manager: "Manager", editor: "Editor" }[user.role] || "Team member";

  return (
    <nav aria-label="Account navigation" className="border-b border-outline-variant/50 bg-surface-container-lowest/95 text-on-surface">
      <div className="mx-auto flex min-h-20 max-width items-center justify-between gap-3 px-4 py-3 md:px-8">
        <div className="flex shrink-0 items-center gap-3">
          <button type="button" onClick={toggleNavigation} aria-label="Toggle navigation" className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-primary-container/50 hover:text-primary ${focusClass}`}>
            <span aria-hidden="true" className="material-symbols-outlined">menu</span>
          </button>
          <Link to="/admin" className={`hidden min-w-0 items-center gap-3 rounded-xl lg:flex ${focusClass}`}>
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary-container/50 text-primary">
              <span className="material-symbols-outlined text-[21px]">space_dashboard</span>
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold tracking-tight">NexaOps workspace</span>
              <span className="mt-0.5 block text-xs text-on-surface-variant">Your commerce, connected</span>
            </span>
          </Link>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-between gap-3 sm:flex-none sm:justify-end sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <ProfileAvatar key={user.avatar || user._id} user={user} />
            <div className="min-w-0">
              <p className="max-w-24 truncate text-sm font-semibold sm:max-w-40 xl:max-w-56" title={user.name}>{user.name || "User"}</p>
              <p className="mt-0.5 text-xs text-on-surface-variant">{role}</p>
              {user.email && <p className="mt-0.5 hidden max-w-56 truncate text-xs text-outline xl:block" title={user.email}>{user.email}</p>}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 border-l border-outline-variant/50 pl-3 sm:gap-2 sm:pl-4">
            <Link to="/admin/settings" aria-label="Workspace settings" title="Workspace settings" className={`flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-primary-container/50 hover:text-primary ${focusClass}`}>
              <span aria-hidden="true" className="material-symbols-outlined text-[21px]">settings</span>
            </Link>
            <button type="button" disabled={signingOut} onClick={onLogout} aria-label={signingOut ? "Signing out" : "Log out"} className={`flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-primary/20 bg-primary-container/40 px-3 text-sm font-medium text-primary transition-colors hover:border-primary/40 hover:bg-primary-container disabled:cursor-wait disabled:opacity-60 sm:px-4 ${focusClass}`}>
              <span aria-hidden="true" className="material-symbols-outlined text-[19px]">logout</span>
              <span className="hidden sm:inline">{signingOut ? "Signing out…" : "Log out"}</span>
            </button>
          </div>
        </div>
      </div>
      {error && <p role="alert" className="border-t border-error/10 bg-error-container/40 px-4 py-2 text-sm text-on-error-container md:px-8">{error}</p>}
    </nav>
  );
}
