import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { goBackOut } from "./layouts/quick-exit";
import { Providers } from "./providers/providers";
import { router } from "./routes/router";
import "./styles/global.css";

const root = document.getElementById("root");
if (root && !goBackOut()) {
  createRoot(root).render(
    <StrictMode>
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </StrictMode>,
  );
}
