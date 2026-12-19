import { Moon, Sun } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-watchlist";
import { useTheme } from "@/components/ThemeProvider";

export function UserThemeControl() {
  const user = useCurrentUser();
  const { theme, toggleTheme } = useTheme();
  const isAdmin = useIsAdmin();
  if (!user) return null;
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  return (
    <div className="flex min-w-0 items-center gap-2">
      {isAdmin && <Link to="/admin" className="text-sm font-medium text-primary hover:underline">Admin</Link>}
      <span title={user.email} className="max-w-48 truncate text-sm text-muted-foreground sm:max-w-64">{user.email}</span>
      <Button variant="outline" size="icon" role="switch" aria-checked={theme === "dark"} aria-label={label} title={label} onClick={toggleTheme}>
        {theme === "dark" ? <Sun /> : <Moon />}
      </Button>
    </div>
  );
}