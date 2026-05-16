import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { PenLine, LogOut, LayoutGrid } from "lucide-react";

export function SiteHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-6 py-5 flex items-center justify-between">
        <Link to="/" className="font-serif text-2xl tracking-tight">
          <span className="text-primary">Ember</span>
          <span className="text-foreground">&amp;Ink</span>
        </Link>
        <nav className="flex items-center gap-2">
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/dashboard"><LayoutGrid className="size-4" /> My posts</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/new"><PenLine className="size-4" /> Write</Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => { await signOut(); navigate({ to: "/" }); }}
              >
                <LogOut className="size-4" />
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/signup">Start writing</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
