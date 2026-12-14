import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { savedQuery, uid } from "@/lib/queries";

/** Adds a career or pathway to the student's favourites, or removes it. */
export function SaveButton({
  kind,
  title,
  details,
}: {
  kind: "career" | "pathway";
  title: string;
  details: object;
}) {
  const queryClient = useQueryClient();
  const { data: saved } = useSuspenseQuery(savedQuery);
  const isSaved = saved.some((s) => s.kind === kind && s.title === title);

  const toggle = useMutation({
    mutationFn: async () => {
      const userId = await uid();
      const result = isSaved
        ? await supabase
            .from("saved_items")
            .delete()
            .eq("user_id", userId)
            .eq("kind", kind)
            .eq("title", title)
        : await supabase.from("saved_items").upsert(
            {
              user_id: userId,
              kind,
              title,
              details: JSON.parse(JSON.stringify(details)) as NonNullable<Json>,
            },
            { onConflict: "user_id,kind,title", ignoreDuplicates: true },
          );
      if (result.error) throw result.error;
      return !isSaved;
    },
    onSuccess: (nowSaved) => {
      if (nowSaved) window.__lovableEvents?.track?.("project.item_saved", { kind });
      toast.success(nowSaved ? "Saved to your favourites." : "Removed from your favourites.");
    },
    onError: () => toast.error("Your favourite could not be saved. Please try again."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: savedQuery.queryKey }),
  });

  return (
    <Button
      size="sm"
      variant={isSaved ? "secondary" : "outline"}
      aria-pressed={isSaved}
      disabled={toggle.isPending}
      onClick={() => toggle.mutate()}
    >
      {isSaved ? <BookmarkCheck /> : <Bookmark />}
      {isSaved ? "Saved" : "Save"}
    </Button>
  );
}
