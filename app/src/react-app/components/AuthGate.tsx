import { useState, useEffect } from "react";
import { Printer, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";

const AUTH_KEY = "tonertrack_auth";
const AUTH_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days

interface AuthGateProps {
  children: React.ReactNode;
}

export default function AuthGate({ children }: AuthGateProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    // Check if already authenticated
    try {
      const stored = localStorage.getItem(AUTH_KEY);
      if (stored) {
        const { timestamp } = JSON.parse(stored);
        if (Date.now() - timestamp < AUTH_EXPIRY) {
          setAuthenticated(true);
        } else {
          localStorage.removeItem(AUTH_KEY);
        }
      }
    } catch {
      // ignore
    }
    setChecking(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(false);

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        localStorage.setItem(AUTH_KEY, JSON.stringify({ timestamp: Date.now() }));
        setAuthenticated(true);
      } else {
        setError(true);
        setShaking(true);
        setTimeout(() => setShaking(false), 600);
        setPassword("");
      }
    } catch {
      setError(true);
      setShaking(true);
      setTimeout(() => setShaking(false), 600);
    }
  };

  if (checking) return null;

  if (authenticated) return <>{children}</>;

  return (
    <div className="relative min-h-screen">
      {/* Blurred app preview behind */}
      <div className="fixed inset-0 overflow-hidden" style={{ filter: "blur(20px) brightness(0.3)", transform: "scale(1.1)" }}>
        {children}
      </div>

      {/* Dark overlay */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Login card */}
      <div className="fixed inset-0 flex items-center justify-center p-6 z-50">
        <div
          className={`w-full max-w-sm ${shaking ? "animate-shake" : ""}`}
        >
          <div
            className="rounded-3xl backdrop-blur-2xl p-8 shadow-2xl"
            style={{
              background: "linear-gradient(135deg, rgba(30, 30, 35, 0.92), rgba(20, 20, 25, 0.95))",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              boxShadow: "0 30px 80px rgba(0, 0, 0, 0.6), 0 0 120px rgba(120, 0, 40, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
            }}
          >
            {/* Logo */}
            <div className="text-center mb-8">
              <div
                className="inline-flex p-5 rounded-2xl mb-5"
                style={{
                  background: "linear-gradient(135deg, rgba(120, 0, 40, 0.2), rgba(60, 0, 20, 0.15))",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  boxShadow: "0 10px 40px rgba(120, 0, 40, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
                }}
              >
                <Printer className="w-12 h-12 text-rose-300" />
              </div>
              <h1 className="text-3xl font-black bg-gradient-to-r from-white via-rose-200 to-gray-300 bg-clip-text text-transparent mb-2">
                TonerTrack
              </h1>
              <p className="text-white/40 text-sm">
                Prescott Technology Inventory
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div className="mb-6">
                <label className="block text-white/50 text-xs font-medium uppercase tracking-wider mb-2 ml-1">
                  <Lock className="w-3 h-3 inline mr-1" />
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(false); }}
                    placeholder="Enter password"
                    autoFocus
                    className="w-full px-5 py-4 pr-14 rounded-xl text-white text-lg placeholder-white/30 focus:outline-none transition-all"
                    style={{
                      background: error ? "rgba(239, 68, 68, 0.1)" : "rgba(255, 255, 255, 0.06)",
                      border: error ? "1px solid rgba(239, 68, 68, 0.4)" : "1px solid rgba(255, 255, 255, 0.1)",
                      boxShadow: "inset 0 2px 4px rgba(0, 0, 0, 0.2)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-white/30 hover:text-white/60 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {error && (
                  <p className="text-red-400 text-sm mt-2 ml-1">
                    Incorrect password
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={!password}
                className="w-full py-4 rounded-xl font-semibold text-lg transition-all disabled:opacity-30 active:scale-[0.97]"
                style={{
                  background: "linear-gradient(135deg, rgba(120, 0, 40, 0.4), rgba(80, 0, 30, 0.35))",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  boxShadow: "0 4px 16px rgba(120, 0, 40, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
                }}
              >
                <span className="flex items-center justify-center gap-2 text-white">
                  Sign In
                  <ArrowRight className="w-5 h-5" />
                </span>
              </button>
            </form>
          </div>

          {/* Powered by */}
          <div className="text-center mt-6">
            <p className="text-white/20 text-xs">
              Prescott Technology Department
            </p>
          </div>
        </div>
      </div>

      {/* Shake animation */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-6px); }
          20%, 40%, 60%, 80% { transform: translateX(6px); }
        }
        .animate-shake { animation: shake 0.6s ease-in-out; }
      `}</style>
    </div>
  );
}
