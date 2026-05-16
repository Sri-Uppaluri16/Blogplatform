import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { PenLine, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: posts, isLoading } = useQuery({
    queryKey: ["my-posts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, slug, title, published, created_at")
        .eq("author_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Post deleted");
      qc.invalidateQueries({ queryKey: ["my-posts"] });
      qc.invalidateQueries({ queryKey: ["posts", "feed"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">Your desk</p>
            <h1 className="font-serif text-5xl">My posts</h1>
          </div>
          <Button asChild>
            <Link to="/new"><Plus className="size-4" /> New post</Link>
          </Button>
        </div>

        {isLoading && <p className="text-muted-foreground">Loading…</p>}

        {!isLoading && (posts?.length ?? 0) === 0 && (
          <div className="text-center py-20 border border-dashed border-border rounded-lg">
            <h2 className="font-serif text-2xl mb-2">A blank page awaits</h2>
            <p className="text-muted-foreground mb-6">You haven't written anything yet.</p>
            <Button asChild>
              <Link to="/new">Write your first post</Link>
            </Button>
          </div>
        )}

        <ul className="divide-y divide-border">
          {posts?.map((p) => (
            <li key={p.id} className="py-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <Link to="/post/$slug" params={{ slug: p.slug }} className="font-serif text-xl hover:text-primary">
                  {p.title}
                </Link>
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(p.created_at), "MMM d, yyyy")} ·{" "}
                  {p.published ? "Published" : "Draft"}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/edit/$id" params={{ id: p.id }}><PenLine className="size-4" /></Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete "${p.title}"? This can't be undone.`)) del.mutate(p.id);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
