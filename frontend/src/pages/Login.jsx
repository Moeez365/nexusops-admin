import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { login } from "../api/auth";

const inputClass = "h-13 w-full rounded-xl border border-outline-variant/70 bg-surface-container-low/70 pl-12 pr-4 text-base text-on-surface placeholder:text-outline transition-colors hover:border-outline focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-4 focus:ring-primary/10";
const focusClass = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background";

function Icon({ children, className = "" }) {
  return <span aria-hidden="true" className={`material-symbols-outlined ${className}`}>{children}</span>;
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ email: "", password: "", superAdmin: false });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [notice, setNotice] = useState("");

  const handleChange = ({ target: { name, value, type, checked } }) => {
    setFormData((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setNotice("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setNotice("");
    try {
      await login(formData);
      setFormData((current) => ({ ...current, password: "" }));
      const from = location.state?.from;
      navigate(typeof from === "string" && /^\/admin(?:[/?#]|$)/.test(from) ? from : "/admin", { replace: true });
    } catch (error) {
      setNotice(error.response?.data?.message || "Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-hidden bg-background text-on-surface">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-48 -z-10 h-[36rem] w-[36rem] rounded-full bg-primary-container/60 blur-3xl" />

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-16 px-5 pb-10 pt-6 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:py-12">
        <section aria-labelledby="workspace-heading" className="hidden lg:block">
          <p className="mb-6 flex items-center gap-3 font-label-mono text-[11px] uppercase tracking-[0.2em] text-primary">
            <span className="h-px w-8 bg-primary/50" /> NexaOps Console
          </p>
          <h2 id="workspace-heading" className="max-w-md text-display-lg font-semibold">
            Your commerce.<br /><span className="text-primary">Beautifully managed.</span>
          </h2>
          <p className="mt-6 max-w-sm text-base leading-7 text-on-surface-variant">
            A clear view of your business. One considered workspace for everything that keeps it moving.
          </p>
          <div className="mt-10 max-w-sm space-y-5 border-t border-outline-variant/50 pt-8">
            {[
              { icon: "inventory_2", title: "Every detail, in order", description: "Products, collections, and inventory." },
              { icon: "shopping_bag", title: "Keep business moving", description: "Orders and customers, connected." },
              { icon: "insights", title: "Clarity at a glance", description: "The insights behind your next move." },
            ].map(({ icon, title, description }) => (
              <div key={icon} className="flex items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary-container/50 text-primary"><Icon className="text-[21px]">{icon}</Icon></span>
                <div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs leading-5 text-on-surface-variant">{description}</p></div>
              </div>
            ))}
          </div>
        </section>

        <div className="mx-auto w-full max-w-md lg:ml-auto lg:mr-0">
          <section aria-labelledby="login-heading" className="relative rounded-2xl border border-outline-variant/60 bg-surface-container-lowest/85 p-6 shadow-[0_16px_45px_rgba(50,35,75,0.08)] backdrop-blur-xl sm:p-9">
            <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/10 bg-primary-container/60 text-primary"><Icon className="text-2xl">login</Icon></div>
            <p className="mb-3 font-label-mono text-[10px] uppercase tracking-[0.2em] text-primary">Your workspace awaits</p>
            <h1 id="login-heading" className="text-headline-lg font-semibold">Welcome back.</h1>
            <p className="mb-8 mt-3 text-sm leading-6 text-on-surface-variant">Sign in with your administrator account to pick up where you left off.</p>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2.5">
                <label htmlFor="email" className="block text-sm font-medium">{formData.superAdmin ? "Username" : "Email address"}</label>
                <div className="relative">
                  <Icon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-outline">mail</Icon>
                  <input id="email" type={formData.superAdmin ? "text" : "email"} name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={formData.email} onChange={handleChange} placeholder={formData.superAdmin ? "admin" : "you@company.com"} required className={inputClass} />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="password" className="text-sm font-medium">Password</label>
                  <button type="button" onClick={() => setNotice("To reset your password, contact the administrator who manages your NexaOps workspace.")} className={`cursor-pointer rounded text-xs font-medium text-primary underline-offset-4 hover:underline ${focusClass}`}>Forgot password?</button>
                </div>
                <div className="relative">
                  <Icon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-outline">lock</Icon>
                  <input id="password" type={showPassword ? "text" : "password"} name="password" autoComplete="current-password" value={formData.password} onChange={handleChange} onKeyDown={(event) => setCapsLock(event.getModifierState("CapsLock"))} onKeyUp={(event) => setCapsLock(event.getModifierState("CapsLock"))} onBlur={() => setCapsLock(false)} aria-describedby={capsLock ? "caps-lock-hint" : undefined} placeholder="Enter your password" required className={`${inputClass} pr-14`} />
                  <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className={`absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-primary/5 hover:text-primary ${focusClass}`}><Icon className="text-[20px]">{showPassword ? "visibility_off" : "visibility"}</Icon></button>
                </div>
                {capsLock && <p id="caps-lock-hint" role="status" className="text-xs text-on-surface-variant">Caps Lock is on.</p>}
              </div>

              <label className={`flex min-h-11 cursor-pointer items-center gap-3 text-sm text-on-surface ${focusClass}`}>
                <input type="checkbox" name="superAdmin" checked={formData.superAdmin} onChange={handleChange} disabled={isSubmitting} className="h-4 w-4 accent-primary" />
                Sign in as super admin
              </label>

              <div>
                <div role="status" aria-live="polite" aria-atomic="true">
                  {notice && <p className="mb-4 rounded-xl border border-primary/15 bg-primary-container/40 p-3 text-sm leading-6 text-on-primary-container">{notice}</p>}
                </div>

                <button type="submit" disabled={isSubmitting} className={`group flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-on-primary shadow-[0_6px_16px_rgba(109,59,215,0.18)] transition-colors hover:bg-on-primary-fixed-variant active:bg-on-primary-container disabled:cursor-wait disabled:opacity-60 ${focusClass}`}>
                  {isSubmitting ? "Verifying…" : "Sign in to workspace"} <Icon className="text-[18px] motion-safe:transition-transform motion-safe:group-hover:translate-x-1">arrow_forward</Icon>
                </button>
              </div>
            </form>

            <div className="mt-8 border-t border-outline-variant/40 pt-6 text-center">
              <p className="text-xs text-on-surface-variant">Need access to this workspace?</p>
              <button type="button" onClick={() => setNotice("Workspace access is managed by your organization. Ask your NexaOps administrator to set up your account.")} className={`mt-2 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded text-sm font-medium text-primary underline-offset-4 hover:underline ${focusClass}`}>Contact your administrator <Icon className="text-[16px]">arrow_outward</Icon></button>
            </div>
          </section>
          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-on-surface-variant"><Icon className="text-[15px] text-primary">business_center</Icon> A workspace for your team. Built for your business.</p>
        </div>
      </div>

      <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-outline-variant/30 px-6 py-5 font-label-mono text-[10px] uppercase tracking-widest text-outline sm:px-10">
        <span>NexaOps Admin</span><span>Thoughtful tools. Better commerce.</span>
      </footer>
    </main>
  );
}

export default Login;
