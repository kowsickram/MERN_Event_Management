import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { departments } from "../lib/departments";
import { useToast } from "../lib/toast";
import { Field, FormError, Modal } from "./ui";

const MODES = {
  login: { title: "Sign in", path: "/auth/login", submit: "Sign in", busy: "Signing in…" },
  register: { title: "Create an account", path: "/auth/register", submit: "Create account", busy: "Creating account…" },
  admin: { title: "Organiser sign in", path: "/auth/admin/login", submit: "Sign in", busy: "Signing in…" },
};

function SignInFields({ isAdmin, fields }) {
  return (
    <>
      <Field className="sm:col-span-2" label={isAdmin ? "Username" : "Email or register number"} name="identifier" autoComplete="username" required error={fields.identifier} />
      <Field className="sm:col-span-2" label="Password" name="password" type="password" autoComplete="current-password" required error={fields.password} />
    </>
  );
}

function RegisterFields({ fields }) {
  return (
    <>
      <Field className="sm:col-span-2" label="Full name" name="name" autoComplete="name" required error={fields.name} />
      <Field label="Register number" name="regNo" required error={fields.regNo} />
      <Field label="Gender" name="gender" as="select" defaultValue="" required error={fields.gender}>
        <option value="" disabled>Choose…</option>
        <option>Male</option>
        <option>Female</option>
        <option>Other</option>
      </Field>
      <Field className="sm:col-span-2" label="College" name="college" autoComplete="organization" required error={fields.college} />
      <Field label="Department" name="department" as="select" defaultValue="" required error={fields.department}>
        <option value="" disabled>Choose…</option>
        {Object.entries(departments).map(([group, names]) => (
          <optgroup key={group} label={group}>
            {names.map((name) => <option key={name}>{name}</option>)}
          </optgroup>
        ))}
        <option>Other</option>
      </Field>
      <Field label="Year" name="year" as="select" defaultValue="" required error={fields.year}>
        <option value="" disabled>Choose…</option>
        {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>Year {y}</option>)}
      </Field>
      <Field label="Email" name="email" type="email" autoComplete="email" required error={fields.email} />
      <Field label="Phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[0-9]{10}" title="10 digits" required error={fields.phone} />
      <Field className="sm:col-span-2" label="Password" name="password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters" error={fields.password} />
    </>
  );
}

function AuthForm({ mode, next }) {
  const { setUser, openAuth, closeAuth } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const { path, submit, busy: busyLabel } = MODES[mode];
  const fields = error?.fields ?? {};

  useEffect(() => ref.current.querySelector("input").focus(), []);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { user } = await api(path, { method: "POST", body: Object.fromEntries(new FormData(e.currentTarget)) });
      setUser(user);
      closeAuth();
      toast(`${mode === "register" ? "Welcome" : "Welcome back"}, ${user.name}.`);
      const target = next ?? (user.role === "admin" ? "/admin" : null);
      if (target) navigate(target);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const switchTo = (target, label) => (
    <button type="button" className="font-semibold underline underline-offset-4" onClick={() => openAuth(target, next)}>
      {label}
    </button>
  );

  return (
    <>
      <form ref={ref} onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
        {mode === "register" ? <RegisterFields fields={fields} /> : <SignInFields isAdmin={mode === "admin"} fields={fields} />}
        <div className="space-y-4 sm:col-span-2">
          <FormError>{error?.message}</FormError>
          <button className="btn w-full" disabled={busy}>{busy ? busyLabel : submit}</button>
        </div>
      </form>
      <p className="mt-5 text-center">
        {mode === "login" && <>New here? {switchTo("register", "Create an account")}</>}
        {mode === "register" && <>Already registered? {switchTo("login", "Sign in")}</>}
        {mode === "admin" && switchTo("login", "Student sign in")}
      </p>
    </>
  );
}

/** Sign-in and registration, shown over whatever page the visitor is on. */
export default function AuthDialog({ mode, next }) {
  const { closeAuth } = useAuth();
  const isRegister = mode === "register";
  return (
    // A stray click outside shouldn't throw away a half-filled registration.
    <Modal onClose={closeAuth} closeOnBackdrop={!isRegister} aria-labelledby="auth-title" className={isRegister ? "max-w-xl" : "max-w-md"}>
      <div className="border-t-8 border-torch p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 id="auth-title" className="text-4xl sm:text-5xl">{MODES[mode].title}</h2>
          <button type="button" aria-label="Close" className="-mt-1 -mr-2 rounded p-2 hover:bg-paper" onClick={closeAuth}>
            <X size={22} />
          </button>
        </div>
        <AuthForm key={mode} mode={mode} next={next} />
      </div>
    </Modal>
  );
}
