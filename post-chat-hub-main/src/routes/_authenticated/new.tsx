import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { slugify, withSuffix } from "@/lib/slug";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/new")({
  component: NewPost,
});

function NewPost() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim() || !content.trim()) return toast.error("Title and content are required");
    setSaving(true);
    const baseSlug = slugify(title) || "post";
    // Try slug, fallback to suffixed
    let slug = baseSlug;
    const { data: existing } = await supabase.from("posts").select("id").eq("slug", slug).maybeSingle();
    if (existing) slug = withSuffix(baseSlug);

    const { data, error } = await supabase
      .from("posts")
      .insert({
        author_id: user.id,
        title: title.trim(),
        slug,
        excerpt: excerpt.trim() || null,
        cover_image_url: coverUrl.trim() || null,
        content: content.trim(),
        published,
      })
      .select("slug")
      .single();
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(published ? "Published" : "Saved as draft");
    navigate({ to: "/post/$slug", params: { slug: data.slug } });
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="font-serif text-5xl mb-8">New post</h1>
        <form onSubmit={submit} className="space-y-6">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input id="title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className="font-serif text-2xl h-auto py-3" />
          </div>
          <div>
            <Label htmlFor="excerpt">Excerpt <span className="text-muted-foreground">(optional)</span></Label>
            <Input id="excerpt" maxLength={280} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="cover">Cover image URL <span className="text-muted-foreground">(optional)</span></Label>
            <Input id="cover" type="url" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://…" />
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
              placeholder="Begin here…"
            />
          </div>
          <div className="flex items-center gap-3 py-2">
            <Switch id="pub" checked={published} onCheckedChange={setPublished} />
            <Label htmlFor="pub" className="cursor-pointer">
              {published ? "Publish immediately" : "Save as draft"}
            </Label>
          </div>
          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save post"}</Button>
            <Button type="button" variant="ghost" onClick={() => navigate({ to: "/dashboard" })}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
