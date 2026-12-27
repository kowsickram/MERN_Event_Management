import { lazy, Suspense, useEffect } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Layout from "./components/Layout";
import { Empty, Loading, Page } from "./components/ui";
import { useAuth } from "./lib/auth";
import Contact from "./pages/Contact";
import EventDetails from "./pages/EventDetails";
import Home from "./pages/Home";
import Passes from "./pages/Passes";

const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const EventForm = lazy(() => import("./pages/admin/EventForm"));
const Enrolments = lazy(() => import("./pages/admin/Enrolments"));
const Messages = lazy(() => import("./pages/admin/Messages"));

/** Shows the home page with the sign-in pop-up open, then continues to `next`. */
function AskToSignIn({ mode, next }) {
  const { user, openAuth } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user === undefined) return;
    if (!user) openAuth(mode, next);
    navigate(user?.role === "admin" ? "/admin" : "/", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);
  return <Loading />;
}

/** Hides pages from the wrong role. The API enforces the same rule itself. */
function Only({ role }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (user === undefined) return <Loading />;
  if (!user) return <AskToSignIn mode={role === "admin" ? "admin" : "login"} next={pathname} />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return (
    <Suspense fallback={<Loading />}>
      <Outlet />
    </Suspense>
  );
}

const NotFound = () => (
  <Page>
    <Empty title="Page not found" action={<Link className="btn" to="/">See all events</Link>}>
      The link may be old, or the event may have been removed.
    </Empty>
  </Page>
);

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="events/:id" element={<EventDetails />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<AskToSignIn key="login" mode="login" />} />
        <Route path="register" element={<AskToSignIn key="register" mode="register" />} />
        <Route path="admin/login" element={<AskToSignIn key="admin" mode="admin" />} />
        <Route element={<Only role="student" />}>
          <Route path="passes" element={<Passes />} />
        </Route>
        <Route path="admin" element={<Only role="admin" />}>
          <Route index element={<Dashboard />} />
          <Route path="messages" element={<Messages />} />
          <Route path="events/new" element={<EventForm />} />
          <Route path="events/:id" element={<Enrolments />} />
          <Route path="events/:id/edit" element={<EventForm />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
