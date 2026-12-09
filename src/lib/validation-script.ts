import type { Post } from "@/lib/types";

export type ValidationScript = {
  whatToTest: string;
  whereFails: string;
  expectedReturn: string;
};

export function normalizeValidationField(value: unknown): string | null {
  const s = String(value ?? "").trim();
  return s.length ? s : null;
}

export function hasValidationScript(post: Pick<Post, "validation_what_to_test" | "validation_where_fails" | "validation_expected_return">): boolean {
  return Boolean(
    post.validation_what_to_test ||
      post.validation_where_fails ||
      post.validation_expected_return
  );
}

export function getValidationScriptPoints(
  post: Pick<Post, "validation_what_to_test" | "validation_where_fails" | "validation_expected_return">
): { key: string; label: string; value: string }[] {
  const points: { key: string; label: string; value: string }[] = [];
  if (post.validation_what_to_test) {
    points.push({ key: "what", label: "O que testar", value: post.validation_what_to_test });
  }
  if (post.validation_where_fails) {
    points.push({
      key: "fails",
      label: "Onde costuma falhar",
      value: post.validation_where_fails,
    });
  }
  if (post.validation_expected_return) {
    points.push({
      key: "return",
      label: "Retorno esperado",
      value: post.validation_expected_return,
    });
  }
  return points;
}
