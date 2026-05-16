import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { format } from "date-fns";

export const Route = createFileRoute("/")({
  component: HomePage,
});

type FeedPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  cover_image_url: string | null;
  created_at: string;
  author_id: string;
};

type Profile = { id: string; display_name: string };

function HomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["posts", "feed"],
    queryFn: async () => {
      const { data: posts, error } = await supabase
        .from("posts")
        .select("id, slug, title, excerpt, cover_image_url, created_at, author_id")
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;

      const authorIds = Array.from(new Set((posts ?? []).map((p) => p.author_id)));
      let profiles: Record<string, Profile> = {};
      if (authorIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, display_name")
          .in("id", authorIds);
        profiles = Object.fromEntries((profs ?? []).map((p) => [p.id, p as Profile]));
      }
      return { posts: (posts ?? []) as FeedPost[], profiles };
    },
  });

  const posts = data?.posts ?? [];
  const featured = posts[0];
  const secondary = posts.slice(1, 3);
  const rest = posts.slice(3);

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-4">
            Issue · {format(new Date(), "MMMM yyyy")}
          </p>
          <h1 className="font-serif text-5xl md:text-7xl leading-[1.05] max-w-3xl">
            A warm corner of the internet for
            <em className="text-primary"> writers, readers, </em>
            and everyone in between.
          </h1>
          <p className="mt-6 max-w-xl text-muted-foreground text-lg">
            Publish essays, jot field notes, and join a conversation in the margins.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-12 md:py-16">
        {isLoading && <p className="text-muted-foreground">Loading stories…</p>}

        {!isLoading && posts.length === 0 && (
          <div className="text-center py-24 border border-dashed border-border rounded-lg">
            <h2 className="font-serif text-3xl mb-2">The page is blank</h2>
            <p className="text-muted-foreground mb-6">Be the first to write something here.</p>
            <Link to="/signup" className="text-primary underline underline-offset-4">
              Create an account →
            </Link>
          </div>
        )}

        {featured && (
          <div className="grid md:grid-cols-12 gap-10 md:gap-12 mb-16">
            <article className="md:col-span-7">
              <PostCard post={featured} author={data?.profiles[featured.author_id]} size="lg" />
            </article>
            <div className="md:col-span-5 flex flex-col gap-10 md:border-l md:border-border md:pl-10">
              {secondary.map((p) => (
                <PostCard key={p.id} post={p} author={data?.profiles[p.author_id]} size="sm" />
              ))}
            </div>
          </div>
        )}

        {rest.length > 0 && (
          <>
            <div className="flex items-baseline justify-between mb-8 border-t border-border pt-8">
              <h2 className="font-serif text-3xl">More from the desk</h2>
              <span className="text-sm text-muted-foreground">{rest.length} stories</span>
            </div>
            <div className="grid md:grid-cols-3 gap-10">
              {rest.map((p) => (
                <PostCard key={p.id} post={p} author={data?.profiles[p.author_id]} size="sm" />
              ))}
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-border mt-20">
        <div className="mx-auto max-w-6xl px-6 py-10 flex flex-col md:flex-row justify-between gap-4 text-sm text-muted-foreground">
          <p className="font-serif italic">Ember &amp; Ink — set in Lora &amp; Nunito Sans</p>
          <p>© {new Date().getFullYear()} — written by humans, hosted with care.</p>
        </div>
      </footer>
    </div>
  );
}

function PostCard({
  post,
  author,
  size,
}: {
  post: FeedPost;
  author?: Profile;
  size: "lg" | "sm";
}) {
  return (
    <Link
      to="/post/$slug"
      params={{ slug: post.slug }}
      className="group block"
    >
      {post.cover_image_url && (
        <div className={`overflow-hidden rounded-md mb-5 bg-muted ${size === "lg" ? "aspect-[4/3]" : "aspect-[3/2]"}`}>
          <img
            src={post.cover_image_url}
            alt=""
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
          />
        </div>
      )}
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
        {format(new Date(post.created_at), "MMM d, yyyy")} · {author?.display_name ?? "Anonymous"}
      </p>
      <h3 className={`font-serif leading-tight group-hover:text-primary transition-colors ${size === "lg" ? "text-4xl md:text-5xl" : "text-2xl"}`}>
        {post.title}
      </h3>
      {post.excerpt && (
        <p className={`text-muted-foreground mt-3 ${size === "lg" ? "text-lg" : "text-sm"}`}>
          {post.excerpt}
        </p>
      )}
    </Link>
  );
}
