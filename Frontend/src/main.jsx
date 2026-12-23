import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import "@fontsource/akaya-telivigala/latin-400.css";
import "@fontsource/hind-guntur/latin-400.css";
import "@fontsource/hind-guntur/latin-500.css";
import "@fontsource/hind-guntur/latin-600.css";
import "./styles/base.css";
import "./styles/wall.css";
import "./styles/floor.css";
import { router } from "./router.jsx";
import { store } from "./store.js";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
      <Toaster position="bottom-right" containerClassName="toasts" toastOptions={{ className: "toast", duration: 4500 }} />
    </Provider>
  </StrictMode>,
);
