import { useCallback, useRef, useState } from "react";
import { Link } from "react-router";
import { askToSignUp } from "@/features/ask-to-sign-up";
import {
  changeGuestChat,
  type Finished,
  MessageBox,
  Messages,
  MiraBubble,
  MyBubble,
  readGuestChat,
  useGuestChat,
  useNewestInView,
  useTalk,
} from "@/features/chat-messages";
import { Pip } from "@/features/companion";
import { HelpButton } from "@/features/get-help";
import { LIMITS } from "@/shared/api";
import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, IconButton, RobotCheck, Text, Title } from "@/shared/ui";
import styles from "./guest-talk.module.css";

const useTexts = defineTexts("guest-talk", {
  en: {
    title: "Guest chat",
    note: "Mira doesn't save it. It goes when you close this tab.",
    newChat: "New chat",
    hello: "Hi, I'm Mira. You can say anything here, big or small. What's on your mind?",
    left_one: "{{count}} message left today",
    left_other: "{{count}} messages left today",
    keep: "Save this reply",
    robot: "Mira is a chatbot and can get things wrong. It isn't a counsellor.",
  },
  ms: {
    title: "Sembang tetamu",
    note: "Mira tidak menyimpannya. Ia hilang apabila anda menutup tab ini.",
    newChat: "Sembang baharu",
    hello: "Hai, saya Mira. Anda boleh luahkan apa sahaja di sini, besar atau kecil. Apa yang anda fikirkan?",
    left_other: "{{count}} mesej lagi hari ini",
    keep: "Simpan jawapan ini",
    robot: "Mira ialah chatbot dan boleh tersilap. Mira bukan kaunselor.",
  },
});

/** The counter stays out of the way until it matters. */
const SHOW_LEFT_FROM = 3;

export const GuestTalk = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const { lines, left, hadCrisis } = useGuestChat();
  const [isCalm, setIsCalm] = useState(hadCrisis);
  const robotBox = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);

  const extras = useCallback(() => {
    const token = robotBox.current?.querySelector<HTMLInputElement>("input[name=robotToken]")?.value;
    return {
      guest: {
        agreed: true,
        history: readGuestChat().lines.slice(-LIMITS.guestHistory),
        ...(token ? { robotToken: token } : {}),
      },
    };
  }, []);
  const onDone = useCallback((done: Finished) => {
    changeGuestChat({
      lines: [
        ...readGuestChat().lines,
        { from: "me", text: done.message },
        { from: "mira", text: done.reply, ...(done.seal ? { seal: done.seal } : {}) },
      ],
      left: done.left ?? readGuestChat().left,
      hadCrisis: readGuestChat().hadCrisis || done.crisis,
    });
    setIsCalm(done.crisis);
  }, []);
  const talk = useTalk({ extras, onDone });
  useNewestInView("guest", lines.length + (talk.now ? 1 : 0), talk.now?.reply.length ?? 0);

  const send = async (text: string) => {
    await talk.send(text);
    setAttempt((count) => count + 1);
  };
  const isOut = talk.failure?.code === "guest_limit";
  const showsLeft = left !== null && left <= SHOW_LEFT_FROM && !hadCrisis;

  return (
    <main className={styles.talk}>
      <div className={styles.head}>
        <div>
          <Title className={styles.title}>{t("title")}</Title>
          <Text look="muted">{t("note")}</Text>
        </div>
        {!hadCrisis && (
          <Button variant="plain" onClick={() => askToSignUp("newChat")}>
            {t("newChat")}
          </Button>
        )}
      </div>
      <Messages isBusy={talk.now !== null}>
        {lines.length === 0 && <MiraBubble text={t("hello")} />}
        {lines.map((line, index) =>
          line.from === "me" ? (
            <MyBubble key={index} text={line.text} />
          ) : (
            <div key={index}>
              <MiraBubble text={line.text} />
              {!hadCrisis && (
                <div className={styles.tools}>
                  <IconButton icon="keep" name={t("keep")} onClick={() => askToSignUp("save")} />
                </div>
              )}
            </div>
          ),
        )}
        {talk.now && (
          <>
            <MyBubble text={talk.now.message} />
            <MiraBubble text={talk.now.reply} isWriting />
          </>
        )}
      </Messages>
      <div ref={robotBox}>{!lines.length && <RobotCheck key={attempt} />}</div>
      <MessageBox
        value={talk.draft}
        onChange={talk.setDraft}
        onSend={(text) => void send(text)}
        isBusy={talk.now !== null}
        failure={talk.failure}
        help={<HelpButton />}
        onTop={<Pip place="free" isQuiet={isCalm} />}
      />
      <div className={styles.below}>
        {showsLeft && <Text as="span">{t("left", { count: left })}</Text>}
        {(showsLeft || isOut) && !hadCrisis ? (
          <Link viewTransition to={PATHS.register}>
            {common("createAccount")}
          </Link>
        ) : (
          <Text look="small">{t("robot")}</Text>
        )}
      </div>
    </main>
  );
};
