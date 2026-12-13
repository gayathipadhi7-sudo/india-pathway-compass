import type { ReactNode } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generateReport } from "@/lib/ai.functions";
import { profileQuery, reportQuery } from "@/lib/queries";
import type { ReportKind, ReportMap } from "@/lib/reports";

export function useGenerateReport(kind: ReportKind) {
  const qc = useQueryClient();
  const run = useServerFn(generateReport);
  return useMutation({
    mutationFn: (input: { target?: string; interviewType?: string }) =>
      run({ data: { kind, ...input } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // Usage count only: which tool, and the student's broad education stage. Nothing that
      // identifies the student or what the result says.
      window.__lovableEvents?.track?.("project.ai_result_generated", {
        tool: kind,
        education_stage: qc.getQueryData(profileQuery.queryKey)?.education_stage ?? "",
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["report"] }),
        qc.invalidateQueries({ queryKey: ["steps"] }),
      ]);
      toast.success("Your result is ready and saved.");
    },
    onError: () => toast.error("Something went wrong. Please try again."),
  });
}

export function GenerateButton({
  pending,
  label,
  onClick,
  disabled,
}: {
  pending: boolean;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button onClick={onClick} disabled={pending || disabled === true}>
      {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
      {pending ? "Working… up to a minute" : label}
    </Button>
  );
}

/** Shows the student's latest saved AI result of one kind, with a button to create or refresh it. */
export function ReportSection<K extends ReportKind>({
  kind,
  label,
  emptyText,
  children,
}: {
  kind: K;
  label: string;
  emptyText: string;
  children: (content: ReportMap[K]) => ReactNode;
}) {
  const { data: report } = useSuspenseQuery(reportQuery(kind));
  const generate = useGenerateReport(kind);
  return (
    <section>
      {report ? (
        <>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              AI-generated from your profile on{" "}
              {new Date(report.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}.
              Treat it as guidance, not a guarantee.
            </p>
            <GenerateButton
              pending={generate.isPending}
              label="Refresh"
              onClick={() => generate.mutate({})}
            />
          </div>
          {children(report.content)}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <p className="mx-auto max-w-md text-sm text-muted-foreground">{emptyText}</p>
          <div className="mt-4 flex justify-center">
            <GenerateButton
              pending={generate.isPending}
              label={label}
              onClick={() => generate.mutate({})}
            />
          </div>
        </div>
      )}
    </section>
  );
}
