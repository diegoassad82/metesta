import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SmartAutocomplete } from "@/components/SmartAutocomplete";

vi.mock("@/lib/ai/client", () => ({
  fetchTagSuggestions: vi.fn(async ({ query }: { query: string }) =>
    query ? [{ label: "Validação de IA", score: 1, moderated: false }] : []
  ),
}));

describe("SmartAutocomplete", () => {
  it("Enter antes do debounce adiciona o texto digitado, não a sugestão antiga", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<SmartAutocomplete values={[]} onChange={onChange} />);
    const input = screen.getByRole("combobox");

    await user.type(input, "Validação de I");
    await act(() => new Promise((r) => setTimeout(r, 300)));
    expect(await screen.findByText(/Validação de IA/)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Validação de Ideias" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith(["Validação de Ideias"]);
  });
});
