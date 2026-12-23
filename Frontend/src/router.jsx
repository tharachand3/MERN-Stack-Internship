import { createBrowserRouter } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Account from "./pages/Account.jsx";
import Favourites from "./pages/Favourites.jsx";
import Listen from "./pages/Listen.jsx";
import NotFound from "./pages/NotFound.jsx";
import Parts from "./pages/Parts.jsx";
import { ForgotPassword, ResetPassword } from "./pages/Password.jsx";
import Search from "./pages/Search.jsx";
import SignIn from "./pages/SignIn.jsx";
import SignUp from "./pages/SignUp.jsx";

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Listen /> },
      { path: "/mood/:mood", element: <Listen /> },
      { path: "/search", element: <Search /> },
      { path: "/favourites", element: <Favourites /> },
      { path: "/practice", element: <Parts /> },
      { path: "/sign-in", element: <SignIn /> },
      { path: "/sign-up", element: <SignUp /> },
      { path: "/account", element: <Account /> },
      { path: "/forgot-password", element: <ForgotPassword /> },
      { path: "/reset-password/:token", element: <ResetPassword /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
