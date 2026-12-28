import { useCallback, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { UserEntry } from "@contract/api.ts";
import { Console, CountUp, Halves, Note, Part, WeekColumns } from "@/features/console";
import { serverQuery, useChange, useServer } from "@/shared/api";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { formatWhen } from "@/shared/lib";
import { Button, ConfirmDialog, Loaded, Page, Pagination, SearchBar, Table, toast } from "@/shared/ui";
import styles from "./admin-users-page.module.css";

const useTexts = defineTexts("admin-users", {
  en: {
    title: "Users",
    about: "Admins can't open anyone's chats or moods.",
    newUsers: "New users each week",
    joined_one: "{{count}} new user",
    joined_other: "{{count}} new users",
    chatted: "of {{users}} chatted this week",
    chattedLabel: "{{chatted}} of {{users}} users chatted this week",
    lights: "One light for each user. The lights aren't linked to names.",
    lightsShared: "Each light stands for {{each}} users. The lights aren't linked to names.",
    searchLabel: "Search by name or email",
    name: "Name",
    email: "Email",
    since: "Joined",
    none: "No users yet.",
    deleteTitle: "Delete the account of {{name}}?",
    deleteText: "Their chats, moods, journal and saved replies go with it. This can't be undone.",
    deleteAction: "Delete account",
    deleted: "The account is deleted",
  },
  ms: {
    title: "Pengguna",
    about: "Pentadbir tidak boleh membuka sembang atau perasaan sesiapa.",
    newUsers: "Pengguna baharu setiap minggu",
    joined_other: "{{count}} pengguna baharu",
    chatted: "daripada {{users}} bersembang minggu ini",
    chattedLabel: "{{chatted}} daripada {{users}} pengguna bersembang minggu ini",
    lights: "Satu cahaya untuk setiap pengguna. Cahaya tidak dikaitkan dengan nama.",
    lightsShared: "Setiap cahaya mewakili {{each}} pengguna. Cahaya tidak dikaitkan dengan nama.",
    searchLabel: "Cari nama atau e-mel",
    name: "Nama",
    email: "E-mel",
    since: "Menyertai",
    none: "Belum ada pengguna.",
    deleteTitle: "Padam akaun {{name}}?",
    deleteText: "Sembang, perasaan, jurnal dan jawapan disimpan turut dipadam. Ini tidak boleh dibuat asal.",
    deleteAction: "Padam akaun",
    deleted: "Akaun telah dipadam",
  },
});

const ACROSS = 16;
const MOST_LIGHTS = 160;

/** One light for each user, or for a few of them once there are many. */
const Lights = ({ users, chatted }: { users: number; chatted: number }) => {
  const t = useTexts();
  const each = Math.max(1, Math.ceil(users / MOST_LIGHTS));
  const lit = Math.round(chatted / each);
  return (
    <>
      <div className={styles.lights} role="img" aria-label={t("chattedLabel", { chatted, users })}>
        {Array.from({ length: Math.ceil(users / each) }, (_, index) => (
          <i
            key={index}
            className={index < lit ? styles.on : undefined}
            style={{ animationDelay: `${((index % ACROSS) + Math.floor(index / ACROSS)) * 28}ms` }}
          />
        ))}
      </div>
      <Note>{each === 1 ? t("lights") : t("lightsShared", { each })}</Note>
    </>
  );
};

const Numbers = () => {
  const t = useTexts();
  const query = useServer("admin-dashboard", "weekly", {});
  return (
    <Loaded query={query}>
      {({ newUsers, users, chattedThisWeek }) => (
        <Halves>
          <Part title={t("newUsers")}>
            <WeekColumns
              label={t("newUsers")}
              values={newUsers}
              show={String}
              tell={(count) => t("joined", { count })}
            />
          </Part>
          <Part
            title={
              <>
                <CountUp value={chattedThisWeek} /> {t("chatted", { users })}
              </>
            }
          >
            <Lights users={users} chatted={chattedThisWeek} />
          </Part>
        </Halves>
      )}
    </Loaded>
  );
};

const DeleteUser = ({ user, onClose }: { user: UserEntry; onClose: () => void }) => {
  const t = useTexts();
  const remove = useChange("admin-users", "remove", {
    refresh: [["admin-users"], ["admin-dashboard"]],
    onDone: () => {
      toast(t("deleted"));
      onClose();
    },
  });
  return (
    <ConfirmDialog
      title={t("deleteTitle", { name: user.name || user.email })}
      action={t("deleteAction")}
      isBusy={remove.isPending}
      error={remove.error}
      onConfirm={() => remove.mutate({ id: user.id })}
      onClose={onClose}
    >
      <p>{t("deleteText")}</p>
    </ConfirmDialog>
  );
};

export const AdminUsersPage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const language = useLanguage();
  const [shown, setShown] = useState({ search: "", page: 1 });
  const [deleting, setDeleting] = useState<UserEntry | null>(null);
  const onSearch = useCallback((search: string) => setShown({ search, page: 1 }), []);
  const query = useQuery({ ...serverQuery("admin-users", "list", shown), placeholderData: keepPreviousData });
  return (
    <>
      <Console title={t("title")} about={t("about")}>
        <Numbers />
      </Console>
      <Page>
        <SearchBar label={t("searchLabel")} onSearch={onSearch} />
        <Loaded query={query}>
          {(page) => (
            <>
              <Table
                label={t("title")}
                items={page.items}
                keyOf={({ id }) => id}
                empty={shown.search ? undefined : t("none")}
                columns={[
                  { title: t("name"), show: ({ name }) => name },
                  { title: t("email"), show: ({ email }) => email },
                  { title: t("since"), show: ({ joinedAt }) => formatWhen(joinedAt, language) },
                  {
                    title: "",
                    show: (user) => (
                      <Button
                        variant="plain"
                        aria-label={t("deleteTitle", { name: user.name || user.email })}
                        onClick={() => setDeleting(user)}
                      >
                        {common("delete")}
                      </Button>
                    ),
                  },
                ]}
              />
              <Pagination page={page} onPage={(next) => setShown({ ...shown, page: next })} />
            </>
          )}
        </Loaded>
      </Page>
      {deleting && <DeleteUser user={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
};
