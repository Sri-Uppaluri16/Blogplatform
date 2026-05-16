import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/post/$slug")({
  component: PostPage,
});

type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  created_at: string;
  author_id: string;
};

type Comment = {
  id: string;
  content: string;
  created_at: string;
  author_id: string;
};

function PostPage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["post", slug],
    queryFn: async () => {
      const { data: post, error } = await supabase
        .from("posts")
        .select("id, slug, title, excerpt, content, cover_image_url, created_at, author_id")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      if (!post) return null;

      const [{ data: comments }, { data: author }] = await Promise.all([
        supabase
          .from("comments")
          .select("id, content, created_at, author_id")
          .eq("post_id", post.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("profiles")
          .select("id, display_name")
          .eq("id", post.author_id)
          .maybeSingle(),
      ]);

      const commenterIds = Array.from(new Set((comments ?? []).map((c) => c.author_id)));
      const { data: commenters } = commenterIds.length
        ? await supabase.from("profiles").select("id, display_name").in("id", commenterIds)
        : { data: [] as { id: string; display_name: string }[] };

      const profileMap = Object.fromEntries(
        (commenters ?? []).map((p) => [p.id, p.display_name]),
      );

      return {
        post: post as Post,
        comments: (comments ?? []) as Comment[],
        authorName: author?.display_name ?? "Anonymous",
        commenterNames: profileMap,
      };
    },
  });

  const postComment = useMutation({
    mutationFn: async () => {
      if (!user || !data?.post) throw new Error("Sign in to comment");
      const text = draft.trim();
      if (!text) throw new Error("Comment can't be empty");
      if (text.length > 2000) throw new Error("Comment too long");
      const { error } = await supabase.from("comments").insert({
        post_id: data.post.id,
        author_id: user.id,
        content: text,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      qc.invalidateQueries({ queryKey: ["post", slug] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["post", slug] }),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <div className="mx-auto max-w-2xl px-6 py-20 text-muted-foreground">Loading…</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <div className="mx-auto max-w-2xl px-6 py-20 text-center">
          <h1 className="font-serif text-4xl">Post not found</h1>
          <Link to="/" className="text-primary underline mt-4 inline-block">Back home</Link>
        </div>
      </div>
    );
  }

  const { post, comments, authorName, commenterNames } = data;
  const isAuthor = user?.id === post.author_id;

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <article className="mx-auto max-w-2xl px-6 pt-16 pb-12">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-4">
          {format(new Date(post.created_at), "MMMM d, yyyy")} · By {authorName}
        </p>
        <h1 className="font-serif text-4xl md:text-6xl leading-[1.05] mb-6">{post.title}</h1>
        {post.excerpt && (
          <p className="text-xl text-muted-foreground font-serif italic mb-8">{post.excerpt}</p>
        )}

        {isAuthor && (
          <div className="mb-8 flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/edit/$id" params={{ id: post.id }}>Edit post</Link>
            </Button>
          </div>
        )}
      </article>

      {post.cover_image_url && (
        <div className="mx-auto max-w-4xl px-6 mb-12">
          <img src={post.cover_image_url} alt="" className="w-full rounded-md aspect-[16/9] object-cover" />
        </div>
      )}

      <div className="mx-auto max-w-2xl px-6">
        <div className="prose-warm whitespace-pre-wrap">{post.content}</div>
      </div>

      <section className="mx-auto max-w-2xl px-6 mt-20 pb-24">
        <h2 className="font-serif text-3xl mb-6 border-t border-border pt-10">
          In the margins · {comments.length}
        </h2>

        {user ? (
          <form
            onSubmit={(e) => { e.preventDefault(); postComment.mutate(); }}
            className="mb-10"
          >
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add to the conversation…"
              rows={3}
              maxLength={2000}
              className="bg-card"
            />
            <div className="mt-3 flex justify-end">
              <Button type="submit" disabled={postComment.isPending || !draft.trim()}>
                {postComment.isPending ? "Posting…" : "Post comment"}
              </Button>
            </div>
          </form>
        ) : (
          <p className="mb-10 text-sm text-muted-foreground">
            <Link to="/login" className="text-primary underline underline-offset-4">Sign in</Link> to join the conversation.
          </p>
        )}

        <ul className="space-y-6">
          {comments.map((c) => (
            <li key={c.id} className="border-l-2 border-secondary pl-5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm">
                  <span className="font-semibold">{commenterNames[c.author_id] ?? "Reader"}</span>
                  <span className="text-muted-foreground"> · {format(new Date(c.created_at), "MMM d, h:mm a")}</span>
                </p>
                {user?.id === c.author_id && (
                  <button
                    onClick={() => deleteComment.mutate(c.id)}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Delete comment"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap">{c.content}</p>
            </li>
          ))}
          {comments.length === 0 && (
            <li className="text-muted-foreground italic">No comments yet. Be the first.</li>
          )}
        </ul>
      </section>
    </div>
  );
}
