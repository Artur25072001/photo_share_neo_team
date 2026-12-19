import { createBrowserRouter } from "react-router-dom";
import Layout from "../components/layout/Layout";
import ProtectedRoute from "../components/common/ProtectedRoute";
import RoleRoute from "../components/common/RoleRoute";
import WelcomePage from "../pages/WelcomePage";
import AuthPage from "../pages/AuthPage";
import HomePage from "../pages/HomePage";
import PhotoPage from "../pages/PhotoPage";
import UploadPage from "../pages/UploadPage";
import ProfilePage from "../pages/ProfilePage";
import SettingsPage from "../pages/SettingsPage";
import SearchPage from "../pages/SearchPage";
import AdminPage from "../pages/AdminPage";
import AboutPage from "../pages/AboutPage";
import NotFoundPage from "../pages/NotFoundPage";

export const router = createBrowserRouter([
  { path: "/auth", element: <AuthPage /> },
  {
    element: <Layout />,
    children: [
      { path: "/", element: <WelcomePage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/profile/:username", element: <ProfilePage /> },
      { path: "/photo/:id", element: <PhotoPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/home", element: <HomePage /> },
          { path: "/upload", element: <UploadPage /> },
          { path: "/settings", element: <SettingsPage /> },
          { path: "/search", element: <SearchPage /> },
          {
            // сторінка лише для модераторів і адміністраторів
            element: <RoleRoute roles={["moderator", "admin"]} />,
            children: [{ path: "/admin", element: <AdminPage /> }],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
