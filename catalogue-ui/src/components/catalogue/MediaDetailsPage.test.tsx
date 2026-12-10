import type { ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { createAppTheme } from "@/lib/theme";
import type { Extra, Media } from "@/types";
import { MediaDetailsPage } from "./MediaDetailsPage";

const theme = createAppTheme();

function ThemeWrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

const trailer: Extra = {
  id: 10,
  title: "Trailer",
  runtime: "2m",
  url: "/dune-trailer.mp4",
};

const dune: Media = {
  id: 1,
  title: "Dune",
  type: "movie",
  year: "2021",
  meta: "2h 35m",
  image: "/dune.jpg",
  backdrop: "/dune-backdrop.jpg",
  description: "A noble family becomes embroiled in a war.",
  genres: [{ id: 1, name: "Science Fiction" }],
  extras: [trailer],
};

test("shows the details as a page with focus on Back", async () => {
  const onBack = vi.fn();
  const onPlay = vi.fn();
  const onPlayExtra = vi.fn();
  const screen = await render(
    <MediaDetailsPage
      item={dune}
      onBack={onBack}
      onPlay={onPlay}
      onPlayExtra={onPlayExtra}
    />,
    { wrapper: ThemeWrapper },
  );

  const page = screen.getByRole("region", { name: "Dune details" });
  await expect.element(page).toBeVisible();
  await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByRole("heading", { name: "Dune" })).toBeVisible();
  await expect.element(page.getByText(dune.description)).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Back" })).toHaveFocus();

  await page.getByRole("button", { name: "Play now" }).click();
  expect(onPlay).toHaveBeenCalledWith(dune);

  await page.getByRole("button", { name: /Trailer/ }).click();
  expect(onPlayExtra).toHaveBeenCalledWith(dune, trailer);

  await page.getByRole("button", { name: "Back" }).click();
  expect(onBack).toHaveBeenCalledOnce();
});

test("hides the details while the player covers them", async () => {
  const screen = await render(
    <MediaDetailsPage
      item={dune}
      covered
      onBack={vi.fn()}
      onPlay={vi.fn()}
      onPlayExtra={vi.fn()}
    />,
    { wrapper: ThemeWrapper },
  );

  const page = screen.container.querySelector("section");
  expect(page?.hasAttribute("inert")).toBe(true);
  await expect.element(screen.getByText(dune.description)).not.toBeVisible();
});
