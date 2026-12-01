import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ArticleMediaProvider, Figure, Gallery, MarkdownImage } from "./ArticleMedia";

function renderWithMedia(ui: React.ReactElement) {
  return render(<ArticleMediaProvider>{ui}</ArticleMediaProvider>);
}

describe("Figure and lightbox", () => {
  it("renders caption and credit, and opens a lightbox on click", () => {
    renderWithMedia(
      <Figure
        src="/images/demo.webp"
        alt="Grafik contoh"
        caption="Keterangan gambar."
        credit="Penulis, 2026"
      />,
    );

    expect(screen.getByText("Keterangan gambar.")).toBeInTheDocument();
    expect(screen.getByText("Sumber: Penulis, 2026")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Perbesar gambar: Grafik contoh/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getAllByText("Keterangan gambar.").length).toBeGreaterThan(1);
    expect(screen.getByRole("button", { name: "Tutup pratinjau" })).toBeInTheDocument();
  });

  it("closes the lightbox with Escape", () => {
    renderWithMedia(
      <Figure src="/images/demo.webp" alt="Gambar uji" caption="Teks caption" />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Perbesar gambar/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lets a gallery step between images with the next button", () => {
    renderWithMedia(
      <Gallery>
        <Figure src="/one.webp" alt="Satu" caption="Pertama" />
        <Figure src="/two.webp" alt="Dua" caption="Kedua" />
      </Gallery>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Perbesar gambar: Satu/i }));
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gambar berikutnya" }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    expect(screen.getAllByText("Kedua").length).toBeGreaterThan(0);
  });

  it("wraps plain markdown images with the same figure chrome", () => {
    renderWithMedia(<MarkdownImage src="/plain.webp" alt="Gambar markdown" title="Caption dari title" />);
    expect(screen.getByText("Caption dari title")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Perbesar gambar: Gambar markdown/i })).toBeInTheDocument();
  });
});
