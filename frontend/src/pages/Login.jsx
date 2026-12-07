import { useState } from "react";
import { Link } from "react-router-dom";
import NexaOpsLogo from "../components/NexaOpsLogo";

const cardClass = "rounded-2xl border border-outline-variant/60 bg-surface-container/70 p-6 shadow-[0_16px_45px_rgba(50,35,75,0.08)] backdrop-blur-xl";

const inputClass = "w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-4 py-2.5 text-body-base text-on-surface placeholder:text-on-surface-variant/50 transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary";

function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  };

  const isFormValid = Boolean(formData.email.trim() && formData.password.trim());

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <NexaOpsLogo size="lg" showText={true} />
          <p className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant mt-3">
            NexaOps Console
          </p>
        </div>

        <section className={cardClass}>
          <div className="mb-6">
            <h1 className="font-headline-md text-2xl tracking-tight text-on-surface">
              Welcome back
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              Sign in to access your admin dashboard
            </p>
          </div>

          <form className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="admin@example.com"
                required
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-xl border border-outline-variant/40 bg-surface-container-low">
              <input
                type="checkbox"
                id="remember"
                className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary cursor-pointer"
              />
              <label
                htmlFor="remember"
                className="text-sm text-on-surface cursor-pointer select-none"
              >
                Remember me for 30 days
              </label>
            </div>

            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className="w-full flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 font-title-md text-sm text-on-primary shadow-[0_6px_16px_rgba(109,59,215,0.18)] transition-all hover:-translate-y-0.5 hover:bg-primary/90 active:translate-y-0 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isLoading ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]">
                    login
                  </span>
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-outline-variant/30">
            <p className="text-center text-sm text-on-surface-variant">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="text-primary font-medium hover:underline"
              >
                Contact administrator
              </Link>
            </p>
          </div>
        </section>

        <p className="text-center text-xs text-on-surface-variant/60 mt-6">
          Secured by enterprise-grade authentication
        </p>
      </div>
    </div>
  );
}

export default Login;