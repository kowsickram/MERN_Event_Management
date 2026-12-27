import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import AuthDialog from "./AuthDialog";

const linksFor = (user) => {
  if (user?.role === "admin") {
    return [["/admin", "Dashboard"], ["/admin/messages", "Messages"], ["/", "View site"]];
  }
  if (user) return [["/", "Events"], ["/passes", "My passes"], ["/contact", "Contact"]];
  return [["/", "Events"], ["/contact", "Contact"]];
};

export default function Layout() {
  const { user, signOut, dialog, openAuth } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  async function handleSignOut() {
    // Leave first, so a members-only page doesn't ask to sign in again.
    navigate("/");
    try {
      await signOut();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  function ask(mode) {
    setOpen(false);
    openAuth(mode);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="relative z-20 bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link to="/" className="font-display text-2xl font-black tracking-wide">
            Event<span className="text-torch">rello</span>
          </Link>
          <button className="p-2 md:hidden" aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <nav
            id="menu"
            className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-1 bg-ink px-5 pb-5 md:static md:flex md:flex-row md:items-center md:gap-7 md:p-0`}
          >
            {user !== undefined && (
              <>
                {linksFor(user).map(([to, label]) => (
                  <NavLink
                    key={to}
                    to={to}
                    end
                    className={({ isActive }) =>
                      `border-b-2 py-2 font-semibold md:py-1 ${isActive ? "border-torch" : "border-transparent hover:border-white/40"}`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
                {user ? (
                  <button className="py-2 text-left font-semibold text-white/75 hover:text-white" onClick={handleSignOut}>
                    Sign out
                  </button>
                ) : (
                  <>
                    <button className="py-2 text-left font-semibold hover:text-torch md:py-1" onClick={() => ask("login")}>
                      Sign in
                    </button>
                    <button className="mt-2 rounded-md bg-torch px-4 py-2 font-bold text-ink hover:bg-white md:mt-0" onClick={() => ask("register")}>
                      Register
                    </button>
                  </>
                )}
              </>
            )}
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-muted">
          <p>College events, all in one place.</p>
          {!user && (
            <button className="font-semibold underline underline-offset-4 hover:text-ink" onClick={() => ask("admin")}>
              Organiser sign in
            </button>
          )}
        </div>
      </footer>
      {dialog && !user && <AuthDialog {...dialog} />}
    </div>
  );
}
