import { type FormEvent, useState } from "react";
import type { Language, LibraryItem } from "@contract/api.ts";
import { type ErrorCode, LIMITS, useChange } from "@/shared/api";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import {
  Button,
  Chip,
  ChipChoice,
  ChipGroup,
  Dialog,
  Failure,
  Fields,
  Row,
  Rows,
  SelectField,
  Switch,
  TextArea,
  TextField,
  toast,
} from "@/shared/ui";
import { KINDS, TOPICS, useKindTexts } from "./kinds";

const useTexts = defineTexts("resource-form", {
  en: {
    add: "Add a resource",
    edit: "Edit this resource",
    kind: "Type",
    topics: "Helps with",
    contact: "Phone, website or email",
    contactHint: "Leave it empty if there is none.",
    writing: "Write it in",
    title: "Title",
    body: "Text",
    live: "Show it on the Support page",
    liveNote: "Off keeps it as a draft in this language.",
    done: "The resource is saved",
  },
  ms: {
    add: "Tambah bahan",
    edit: "Ubah bahan ini",
    kind: "Jenis",
    topics: "Membantu dengan",
    contact: "Telefon, laman web atau e-mel",
    contactHint: "Biarkan kosong jika tiada.",
    writing: "Tulis dalam",
    title: "Tajuk",
    body: "Teks",
    live: "Tunjukkan di halaman Sokongan",
    liveNote: "Jika dimatikan, ia kekal sebagai draf dalam bahasa ini.",
    done: "Bahan telah disimpan",
  },
});

const LANGUAGES: Language[] = ["en", "ms"];
const NOTHING = { title: "", body: "", live: false };
const NEW: Omit<LibraryItem, "id" | "updatedAt"> = {
  kind: "article",
  topics: [],
  contact: "",
  en: NOTHING,
  ms: NOTHING,
};
type Problem = { language: Language; field: "title" | "body"; code: ErrorCode };

/** Finds the first thing that is still missing, so the form can open the right language. */
const findProblem = (item: typeof NEW, writing: Language): Problem | null => {
  for (const language of LANGUAGES) {
    const { title, body, live } = item[language];
    if (live && !title.trim()) return { language, field: "title", code: "required" };
    if (live && !body.trim()) return { language, field: "body", code: "required" };
  }
  const hasTitle = LANGUAGES.some((language) => item[language].title.trim());
  return hasTitle ? null : { language: writing, field: "title", code: "required" };
};

export const ResourceDialog = ({ item, onClose }: { item?: LibraryItem; onClose: () => void }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const kindName = useKindTexts();
  const [writing, setWriting] = useState(useLanguage());
  const [draft, setDraft] = useState<typeof NEW>(item ?? NEW);
  const [problem, setProblem] = useState<Problem | null>(null);
  const save = useChange("admin-resources", "save", {
    refresh: [["admin-resources"], ["site", "reads"]],
    onDone: () => {
      toast(t("done"));
      onClose();
    },
  });
  const change = (part: Partial<typeof NEW>) => setDraft((now) => ({ ...now, ...part }));
  const version = draft[writing];
  const write = (part: Partial<typeof version>) => change({ [writing]: { ...version, ...part } });
  const errorOf = (field: Problem["field"]) =>
    problem?.language === writing && problem.field === field ? problem.code : undefined;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = findProblem(draft, writing);
    setProblem(found);
    if (found) setWriting(found.language);
    else save.mutate(draft);
  };

  return (
    <Dialog
      isWide
      title={t(item ? "edit" : "add")}
      onClose={onClose}
      actions={
        <Button type="submit" form="resource" disabled={save.isPending}>
          {common("save")}
        </Button>
      }
    >
      <form id="resource" onSubmit={onSubmit} noValidate>
        <Fields>
          <SelectField
            label={t("kind")}
            value={draft.kind}
            options={KINDS.map((value) => ({ value, label: kindName(value) }))}
            onChoose={(kind) => change({ kind })}
          />
          <h3>{t("topics")}</h3>
          <ChipGroup label={t("topics")}>
            {TOPICS.map((topic) => {
              const isOn = draft.topics.includes(topic);
              const others = draft.topics.filter((other) => other !== topic);
              return (
                <Chip key={topic} isOn={isOn} onClick={() => change({ topics: isOn ? others : [...others, topic] })}>
                  {kindName(topic)}
                </Chip>
              );
            })}
          </ChipGroup>
          <TextField
            label={t("contact")}
            hint={t("contactHint")}
            maxLength={LIMITS.contact}
            value={draft.contact}
            onChange={(event) => change({ contact: event.target.value })}
          />
          <h3>{t("writing")}</h3>
          <ChipChoice
            label={t("writing")}
            value={writing}
            options={[
              { value: "en", label: common("english") },
              { value: "ms", label: common("malay") },
            ]}
            onChoose={setWriting}
          />
          <TextField
            label={t("title")}
            lang={writing}
            maxLength={LIMITS.resourceTitle}
            value={version.title}
            error={errorOf("title")}
            onChange={(event) => write({ title: event.target.value })}
          />
          <TextArea
            label={t("body")}
            lang={writing}
            rows={8}
            maxLength={LIMITS.resourceBody}
            value={version.body}
            error={errorOf("body")}
            onChange={(event) => write({ body: event.target.value })}
          />
          <Rows>
            <Row title={t("live")} note={t("liveNote")}>
              <Switch checked={version.live} onChange={(event) => write({ live: event.target.checked })} />
            </Row>
          </Rows>
          <Failure error={save.error} />
        </Fields>
      </form>
    </Dialog>
  );
};
