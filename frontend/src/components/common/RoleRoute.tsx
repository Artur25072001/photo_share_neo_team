import { Outlet } from "react-router-dom";
import NotFoundPage from "../../pages/NotFoundPage";
import { useAuth } from "../../context/AuthContext";
import type { Role } from "../../api/types";

// Пускає на сторінку лише користувачів із потрібною роллю, іншим показує 404
export default function RoleRoute({ roles }: { roles: Role[] }) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) return <NotFoundPage />;
  return <Outlet />;
}
