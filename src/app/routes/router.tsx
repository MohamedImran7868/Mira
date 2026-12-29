import type { ComponentType } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import { NotFoundPage, PageCrashed } from "@/pages/error";
import { ENV, PATHS } from "@/shared/config";
import { Opening } from "@/shared/ui";
import { AdminLayout } from "../layouts/admin-layout";
import { Header } from "../layouts/header";
import { RootLayout } from "../layouts/root-layout";
import { type PageHandle, SiteLayout } from "../layouts/site-layout";
import { ForAdmins, ForAdminsWith, ForAdminsWithoutCode, ForGuests, ForUsers } from "./access";

/** Each page is its own download, so people only fetch what they open. */
const downloads = new Map<string, () => Promise<unknown>>();
const page = <Name extends string>(
  path: string,
  load: () => Promise<Record<Name, ComponentType>>,
  name: Name,
  handle?: PageHandle,
): RouteObject => {
  downloads.set(path, load);
  return { path, handle, lazy: async () => ({ Component: (await load())[name] }) };
};

/** Fetches the pages of a menu once the browser has nothing better to do, so switching between them is instant. */
const getReady = (paths: string[]) => () => {
  const wait = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 1500));
  wait(() =>
    paths.forEach(
      (path) =>
        void downloads
          .get(path)?.()
          .catch(() => undefined),
    ),
  );
};

/** Addresses from before the redesign. People may have saved them. */
const MOVED: Record<string, string> = {
  "/admin-dashboard": PATHS.admin,
  "/manage-user": PATHS.adminUsers,
  "/view-feedback": PATHS.adminFeedback,
  "/view-resources": PATHS.support,
  "/invite-admin": PATHS.adminTeam,
  "/update-password": PATHS.newPassword,
  "/complete-profile": PATHS.today,
};

const openPages: RouteObject[] = [
  page(PATHS.about, () => import("@/pages/about"), "AboutPage"),
  page(PATHS.legal, () => import("@/pages/legal"), "LegalPage"),
  page(PATHS.support, () => import("@/pages/support"), "SupportPage"),
  page(PATHS.newPassword, () => import("@/pages/new-password"), "NewPasswordPage"),
  page(PATHS.adminJoin, () => import("@/pages/admin/join"), "AdminJoinPage"),
];

const guestPages: RouteObject[] = [
  page(PATHS.login, () => import("@/pages/login"), "LoginPage"),
  page(PATHS.register, () => import("@/pages/register"), "RegisterPage"),
  page(PATHS.resetPassword, () => import("@/pages/reset-password"), "ResetPasswordPage"),
  page(PATHS.guestChat, () => import("@/pages/guest-chat"), "GuestChatPage", { isChat: true }),
];

const userPages: RouteObject[] = [
  page(PATHS.today, () => import("@/pages/today"), "TodayPage"),
  page(`${PATHS.chats}/:chatId?`, () => import("@/pages/chats"), "ChatsPage", { isChat: true }),
  page(PATHS.journal, () => import("@/pages/journal"), "JournalPage"),
  page(PATHS.mood, () => import("@/pages/mood"), "MoodPage"),
  page(PATHS.saved, () => import("@/pages/saved-replies"), "SavedRepliesPage"),
  page(PATHS.feedback, () => import("@/pages/feedback"), "FeedbackPage"),
  page(PATHS.profile, () => import("@/pages/profile"), "ProfilePage"),
];

const adminPages: RouteObject[] = [
  page(PATHS.admin, () => import("@/pages/admin/dashboard"), "AdminDashboardPage"),
  page(PATHS.adminAccount, () => import("@/pages/admin/account"), "AdminAccountPage"),
  {
    element: <ForAdminsWith area="users" />,
    children: [page(PATHS.adminUsers, () => import("@/pages/admin/users"), "AdminUsersPage")],
  },
  {
    element: <ForAdminsWith area="feedback" />,
    children: [page(PATHS.adminFeedback, () => import("@/pages/admin/feedback"), "AdminFeedbackPage")],
  },
  {
    element: <ForAdminsWith area="resources" />,
    children: [page(PATHS.adminResources, () => import("@/pages/admin/resources"), "AdminResourcesPage")],
  },
  {
    element: <ForAdminsWith area="health" />,
    children: [page(PATHS.adminHealth, () => import("@/pages/admin/health"), "AdminHealthPage")],
  },
  {
    element: <ForAdminsWith area="super" />,
    children: [
      page(PATHS.adminTeam, () => import("@/pages/admin/team"), "AdminTeamPage"),
      page(PATHS.adminSecurity, () => import("@/pages/admin/security"), "AdminSecurityPage"),
      page(PATHS.adminSettings, () => import("@/pages/admin/settings"), "AdminSettingsPage"),
    ],
  },
];

const readyForGuests = getReady([PATHS.login, PATHS.register, PATHS.guestChat, PATHS.support, PATHS.about]);
const readyForUsers = getReady([PATHS.today, `${PATHS.chats}/:chatId?`, PATHS.journal, PATHS.mood, PATHS.support]);
const readyForAdmins = getReady([
  PATHS.admin,
  PATHS.adminUsers,
  PATHS.adminFeedback,
  PATHS.adminResources,
  PATHS.adminHealth,
  PATHS.adminTeam,
  PATHS.adminSecurity,
  PATHS.adminSettings,
]);

export const router = createBrowserRouter(
  [
    {
      element: <RootLayout />,
      errorElement: <PageCrashed />,
      hydrateFallbackElement: <Opening />,
      children: [
        {
          element: <ForGuests getReady={readyForGuests} />,
          children: [
            {
              path: PATHS.home,
              lazy: async () => {
                const { HomePage } = await import("@/pages/home");
                return { element: <HomePage header={<Header isOverScene />} /> };
              },
            },
          ],
        },
        {
          element: <SiteLayout />,
          children: [
            {
              errorElement: <PageCrashed />,
              children: [
                ...openPages,
                { element: <ForGuests getReady={readyForGuests} />, children: guestPages },
                { element: <ForUsers getReady={readyForUsers} />, children: userPages },
                {
                  element: <ForAdminsWithoutCode />,
                  children: [page(PATHS.adminCode, () => import("@/pages/admin/code"), "AdminCodePage")],
                },
                ...Object.entries(MOVED).map(([path, to]) => ({ path, element: <Navigate to={to} replace /> })),
                { path: "*", element: <NotFoundPage /> },
              ],
            },
          ],
        },
        {
          element: <ForAdmins getReady={readyForAdmins} />,
          children: [{ element: <AdminLayout />, children: [{ errorElement: <PageCrashed />, children: adminPages }] }],
        },
      ],
    },
  ],
  { basename: ENV.basePath.replace(/\/$/, "") || "/" },
);
