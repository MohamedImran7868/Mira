import { type ReactNode, useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import type { Area } from "@contract/api.ts";
import { ConsentPage } from "@/pages/consent";
import { NotFoundPage } from "@/pages/error";
import { usePerson } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { Failure, Opening, Page } from "@/shared/ui";

/** Waits until it's known who is here, then hands over to `children`. */
const Known = ({ children }: { children: (person: ReturnType<typeof usePerson>) => ReactNode }) => {
  const person = usePerson();
  if (person.state === "checking") return <Opening />;
  if (person.state === "failed") {
    return (
      <Page width="narrow">
        <Failure error={person.error} onRetry={person.retry} />
      </Page>
    );
  }
  return children(person);
};

/** Remembers where they were going, so signing in leads there. */
const ToSignIn = () => {
  const { pathname } = useLocation();
  return <Navigate to={PATHS.login} state={{ from: pathname }} replace />;
};

type MenuProps = { /** Fetches the other pages of this menu ahead of time. */ getReady: () => void };

export const ForUsers = ({ getReady }: MenuProps) => {
  useEffect(getReady, [getReady]);
  return (
    <Known>
      {({ me }) => {
        if (!me) return <ToSignIn />;
        if (me.role === "admin") return <Navigate to={PATHS.admin} replace />;
        return me.needsConsent ? <ConsentPage /> : <Outlet />;
      }}
    </Known>
  );
};

/** Signed-in people skip the sign-in pages, and go where they were heading. */
export const ForGuests = ({ getReady }: MenuProps) => {
  useEffect(getReady, [getReady]);
  const from = (useLocation().state as { from?: string } | null)?.from;
  return (
    <Known>
      {({ me }) => {
        if (!me) return <Outlet />;
        const home = me.role === "admin" ? PATHS.admin : PATHS.today;
        const fits = from?.startsWith(PATHS.admin) === (me.role === "admin");
        return <Navigate to={from && fits ? from : home} replace />;
      }}
    </Known>
  );
};

/** An admin's first sign-in, or a new device: the code from their phone comes first. */
export const ForAdminsWithoutCode = () => (
  <Known>
    {({ me }) => {
      if (!me) return <ToSignIn />;
      if (me.role !== "admin" || me.code === "done") return <Navigate to={PATHS.admin} replace />;
      return <Outlet />;
    }}
  </Known>
);

export const ForAdmins = ({ getReady }: MenuProps) => {
  useEffect(getReady, [getReady]);
  return (
    <Known>
      {({ me }) => {
        if (!me) return <ToSignIn />;
        if (me.role !== "admin") return <Navigate to={PATHS.today} replace />;
        return me.code === "done" ? <Outlet /> : <Navigate to={PATHS.adminCode} replace />;
      }}
    </Known>
  );
};

/** The server checks this again on every call. This only keeps the page from opening empty. */
export const ForAdminsWith = ({ area }: { area: Area | "super" }) => {
  const { me } = usePerson();
  const isAllowed = me && (me.isSuperAdmin || (area !== "super" && me.areas.includes(area)));
  return isAllowed ? <Outlet /> : <NotFoundPage />;
};
