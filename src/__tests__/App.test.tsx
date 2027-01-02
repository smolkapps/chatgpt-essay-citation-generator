import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { I18nProvider } from "../i18n/I18nContext";

function renderApp() {
  return render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  cleanup();
});

describe("App", () => {
  it("renders the heading and the honesty notice", () => {
    renderApp();
    expect(
      screen.getByRole("heading", { name: /CiteRight/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(/not an essay writer/i);
  });

  it("starts empty and shows the empty state", () => {
    renderApp();
    expect(screen.getByText(/No sources yet/i)).toBeInTheDocument();
  });

  it("adds a source, fills it in, and formats it in MLA", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /Add source/i }));

    const editor = screen.getByTestId("source-editor");
    fireEvent.change(within(editor).getByLabelText("Author 1 last name"), {
      target: { value: "Gladwell" },
    });
    fireEvent.change(within(editor).getByLabelText("Author 1 first name"), {
      target: { value: "Malcolm" },
    });
    fireEvent.change(within(editor).getByLabelText("Title"), {
      target: { value: "the tipping point" },
    });
    fireEvent.change(within(editor).getByLabelText("Publisher"), {
      target: { value: "Little, Brown" },
    });
    fireEvent.change(within(editor).getByLabelText("Year"), {
      target: { value: "2000" },
    });

    expect(
      screen.getByText("Gladwell, Malcolm. The Tipping Point. Little, Brown, 2000."),
    ).toBeInTheDocument();
  });

  it("reformats when the style switches to APA", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /Add source/i }));
    const editor = screen.getByTestId("source-editor");
    fireEvent.change(within(editor).getByLabelText("Author 1 last name"), {
      target: { value: "Gladwell" },
    });
    fireEvent.change(within(editor).getByLabelText("Author 1 first name"), {
      target: { value: "Malcolm" },
    });
    fireEvent.change(within(editor).getByLabelText("Title"), {
      target: { value: "The Tipping Point" },
    });
    fireEvent.change(within(editor).getByLabelText("Year"), {
      target: { value: "2000" },
    });

    fireEvent.click(screen.getByRole("radio", { name: /APA/i }));
    expect(screen.getByText(/Gladwell, M\. \(2000\)\./)).toBeInTheDocument();
    expect(screen.getByText("References")).toBeInTheDocument();
  });

  it("persists sources across remounts via localStorage", () => {
    const { unmount } = renderApp();
    fireEvent.click(screen.getByRole("button", { name: /Add source/i }));
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Persisted Title" },
    });
    unmount();

    renderApp();
    expect(screen.getByDisplayValue("Persisted Title")).toBeInTheDocument();
  });

  it("loads example sources from the empty state", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /example sources/i }));

    expect(screen.getAllByTestId("source-editor").length).toBeGreaterThanOrEqual(4);
    expect(
      screen.getByText("Carson, Rachel. Silent Spring. Houghton Mifflin, 1962."),
    ).toBeInTheDocument();
    // The whole-list actions appear once there is something to export.
    expect(screen.getByRole("button", { name: /Copy all/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Download \.txt/i })).toBeInTheDocument();
  });

  it("clears all sources after confirmation", () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /example sources/i }));
    fireEvent.click(screen.getByRole("button", { name: /Clear all/i }));

    expect(confirmSpy).toHaveBeenCalled();
    expect(screen.queryAllByTestId("source-editor")).toHaveLength(0);
    expect(screen.getByText(/No sources yet/i)).toBeInTheDocument();
    confirmSpy.mockRestore();
  });

  it("keeps sources when clearing is cancelled", () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /example sources/i }));
    fireEvent.click(screen.getByRole("button", { name: /Clear all/i }));

    expect(screen.getAllByTestId("source-editor").length).toBeGreaterThanOrEqual(4);
    confirmSpy.mockRestore();
  });

  it("labels Chicago NB citations as footnotes", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /example sources/i }));
    fireEvent.click(screen.getByRole("radio", { name: /^Chicago 17th ed\. \(notes/i }));

    expect(screen.getAllByText("Footnote:").length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: /Copy footnote/i }).length,
    ).toBeGreaterThan(0);
  });

  it("numbers IEEE in-text citations by sorted list position", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /example sources/i }));
    fireEvent.click(screen.getByRole("radio", { name: /IEEE/i }));

    // Four example sources → in-text markers [1]..[4], not four copies of [1].
    expect(screen.getByText("[1]")).toBeInTheDocument();
    expect(screen.getByText("[4]")).toBeInTheDocument();
  });

  it("has a share button", () => {
    renderApp();
    expect(screen.getByRole("button", { name: /Share this tool/i })).toBeInTheDocument();
  });

  it("does not overwrite the clipboard when the native share sheet is dismissed", async () => {
    const abortErr = Object.assign(new Error("Share canceled"), { name: "AbortError" });
    const shareMock = vi.fn().mockRejectedValue(abortErr);
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    const origShare = navigator.share;
    const origClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "share", { value: shareMock, configurable: true });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
    try {
      renderApp();
      fireEvent.click(screen.getByRole("button", { name: /Share this tool/i }));
      await vi.waitFor(() => expect(shareMock).toHaveBeenCalledTimes(1));
      expect(writeTextMock).not.toHaveBeenCalled();
      expect(screen.queryByRole("button", { name: /Link copied/i })).not.toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, "share", { value: origShare, configurable: true });
      Object.defineProperty(navigator, "clipboard", { value: origClipboard, configurable: true });
    }
  });

  it("links to how it works and privacy from the first screen", () => {
    renderApp();
    expect(screen.getByRole("link", { name: /How it works/i })).toHaveAttribute(
      "href",
      "/marketing/",
    );
    expect(screen.getByRole("link", { name: /^Privacy$/i })).toHaveAttribute(
      "href",
      "/privacy.html",
    );
  });

  it("matches the container input accessible label to the selected source type", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /Add source/i }));
    const editor = screen.getByTestId("source-editor");
    const typeSelect = within(editor).getByLabelText("Source type");

    fireEvent.change(typeSelect, { target: { value: "journal" } });
    expect(within(editor).getByLabelText("Journal name")).toBeInTheDocument();
    expect(within(editor).queryByLabelText("Container")).not.toBeInTheDocument();

    fireEvent.change(typeSelect, { target: { value: "newspaper" } });
    expect(within(editor).getByLabelText("Newspaper name")).toBeInTheDocument();

    fireEvent.change(typeSelect, { target: { value: "website" } });
    expect(within(editor).getByLabelText("Website / publisher name")).toBeInTheDocument();
  });
});
