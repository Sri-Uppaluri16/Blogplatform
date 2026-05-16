import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/edit/$id")({
  component: EditPost,
});

function EditPost() {
  const { id } = Route.useParams();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["post-edit", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, title, excerpt, cover_image_url, content, published, slug")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) {
      setTitle(data.title);
      setExcerpt(data.excerpt ?? "");
      setCoverUrl(data.cover_image_url ?? "");
      setContent(data.content);
      setPublished(data.published);
    }
  }, [data]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return toast.error("Title and content required");
    setSaving(true);
    const { error } = await supabase
      .from("posts")
      .update({
        title: title.trim(),
        excerpt: excerpt.trim() || null,
        cover_image_url: coverUrl.trim() || null,
        content: content.trim(),
        published,
      })
      .eq("id", id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    if (data) navigate({ to: "/post/$slug", params: { slug: data.slug } });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <div className="mx-auto max-w-3xl px-6 py-12 text-muted-foreground">Loading…</div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <div className="mx-auto max-w-3xl px-6 py-12">Post not found.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="font-serif text-5xl mb-8">Edit post</h1>
        <form onSubmit={submit} className="space-y-6">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input id="title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className="font-serif text-2xl h-auto py-3" />
          </div>
          <div>
            <Label htmlFor="excerpt">Excerpt</Label>
            <Input id="excerpt" maxLength={280} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="cover">Cover image URL</Label>
            <Input id="cover" type="url" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="content">Content</Label>
            <Textarea
              id="content"
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={20}
              className="font-serif text-lg leading-relaxed bg-card"
            />
          </div>
          <div className="flex items-center gap-3 py-2">
            <Switch id="pub" checked={published} onCheckedChange={setPublished} />
            <Label htmlFor="pub" className="cursor-pointer">
              {published ? "Published" : "Draft"}
            </Label>
          </div>
          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
            <Button type="button" variant="ghost" onClick={() => navigate({ to: "/dashboard" })}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
