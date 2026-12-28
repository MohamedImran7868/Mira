import { Outlet, useMatches } from "react-router";
import { Footer } from "./footer";
import { Header } from "./header";
import { Menu } from "./menu";

/** What a route can say about its page. */
export type PageHandle = {
  /** Chats fill the page and stay calm: no footer below them. */
  isChat?: boolean;
};

export const SiteLayout = () => {
  const { isChat } = (useMatches().at(-1)?.handle ?? {}) as PageHandle;
  return (
    <>
      <Header />
      <div id="page" style={{ display: "contents" }}>
        <Outlet />
      </div>
      {!isChat && <Footer />}
      <Menu isBottom />
    </>
  );
};
