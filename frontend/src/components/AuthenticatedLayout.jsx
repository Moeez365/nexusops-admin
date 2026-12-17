import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getSession, logout } from "../api/auth.js";

export default function AuthenticatedLayout({ children }) {
  const location = useLocation();
  const [session, setSession] = useState({ loading: true, user: null, error: "" });
  const [retry, setRetry] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const expire = () => {
      controller.abort();
      setSession({ loading: false, user: null, error: "" });
    };
    window.addEventListener("session-expired", expire);
    getSession(controller.signal).then((user) => {
      if (!controller.signal.aborted) setSession({ loading: false, user, error: "" });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      setSession({ loading: false, user: null, error: error.response?.status === 401
        ? "" : "Unable to check your session. Please try again." });
    });
    return () => {
      controller.abort();
      window.removeEventListener("session-expired", expire);
    };
  }, [retry]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      setSession({ loading: false, user: null, error: "" });
    } catch {
      setSession((current) => ({ ...current, error: "Unable to sign out. Please try again." }));
    } finally {
      setSigningOut(false);
    }
  };

  if (session.loading) return <p role="status" className="p-8 text-on-surface">Checking your session…</p>;
  if (!session.user && !session.error) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}${location.hash}` }} />;
  }
  if (!session.user) return (
    <div className="p-8 text-on-surface">
      <p role="alert">{session.error}</p>
      <button className="mt-4 rounded-full bg-primary px-6 py-3 text-on-primary" onClick={() => {
        setSession({ loading: true, user: null, error: "" });
        setRetry((value) => value + 1);
      }}>Try again</button>
    </div>
  );
  return children({
    user: session.user,
    onLogout: handleLogout,
    signingOut,
    error: session.error,
  });
}
