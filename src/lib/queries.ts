import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ReportKind, ReportMap, ResumeData } from "./reports";

// Every read here runs as the signed-in student; the database only returns their own rows.
async function uid(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Not signed in");
  return id;
}

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const id = await uid();
    const found = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    if (found.error) throw found.error;
    if (found.data) return found.data;
    const created = await supabase.from("profiles").insert({ id }).select("*").single();
    if (created.error) throw created.error;
    return created.data;
  },
});

export const recordsQuery = queryOptions({
  queryKey: ["records"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("academic_records")
      .select("*")
      .eq("user_id", await uid())
      .order("year", { ascending: true, nullsFirst: true });
    if (error) throw error;
    return data;
  },
});

export const reportQuery = <K extends ReportKind>(kind: K) =>
  queryOptions({
    queryKey: ["report", kind],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_reports")
        .select("id, content, created_at")
        .eq("user_id", await uid())
        .eq("kind", kind)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        id: data.id,
        created_at: data.created_at,
        content: data.content as unknown as ReportMap[K],
      };
    },
  });

/** Which kinds of AI result the student already has. */
export const reportKindsQuery = queryOptions({
  queryKey: ["report", "kinds"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("ai_reports")
      .select("kind")
      .eq("user_id", await uid());
    if (error) throw error;
    return [...new Set(data.map((r) => r.kind))];
  },
});

export const stepsQuery = queryOptions({
  queryKey: ["steps"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("roadmap_steps")
      .select("*")
      .eq("user_id", await uid())
      .order("position");
    if (error) throw error;
    return data;
  },
});

export const resumeQuery = queryOptions({
  queryKey: ["resume"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("resumes")
      .select("data")
      .eq("user_id", await uid())
      .maybeSingle();
    if (error) throw error;
    return data ? (data.data as unknown as Partial<ResumeData>) : null;
  },
});

export const chatQuery = queryOptions({
  queryKey: ["chat"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("chat_messages")
      .select("id, role, content")
      .eq("user_id", await uid())
      .order("created_at");
    if (error) throw error;
    return data;
  },
});

/** Careers and pathways the student marked as favourites, newest first. */
export const savedQuery = queryOptions({
  queryKey: ["saved"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("saved_items")
      .select("id, kind, title, details")
      .eq("user_id", await uid())
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export { uid };
