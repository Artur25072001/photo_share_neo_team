import { createBrowserRouter } from "react-router-dom";
import Layout from "../components/layout/Layout";
import WelcomePage from "../pages/WelcomePage";
import AuthPage from "../pages/AuthPage";
import HomePage from "../pages/HomePage";
import PhotoPage from "../pages/PhotoPage";
import UploadPage from "../pages/UploadPage";
import ProfilePage from "../pages/ProfilePage";
import SettingsPage from "../pages/SettingsPage";
import SearchPage from "../pages/SearchPage";
import AdminPage from "../pages/AdminPage";

export const router = createBrowserRouter([
  { path: "/auth", element: <AuthPage /> },
  {
    element: <Layout />,
    children: [
      { path: "/", element: <WelcomePage /> },
      { path: "/home", element: <HomePage /> },
      { path: "/photo/:id", element: <PhotoPage /> },
      { path: "/upload", element: <UploadPage /> },
      { path: "/profile/:username", element: <ProfilePage /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "/search", element: <SearchPage /> },
      { path: "/admin", element: <AdminPage /> },
    ],
  },
]);