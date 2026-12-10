import type { ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { createAppTheme } from "@/lib/theme";
import type { PlayerTarget } from "@/types";
import { PlayerPage } from "./PlayerPage";

const theme = createAppTheme();

function ThemeWrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

const dune: PlayerTarget = {
  title: "Dune",
  subtitle: "2021  ·  2h 35m",
  url: "/dune.mp4",
  mediaId: 1,
  playbackUser: "ada",
};

test("plays the title full screen and goes back", async () => {
  const onBack = vi.fn();
  const screen = await render(<PlayerPage target={dune} onBack={onBack} />, {
    wrapper: ThemeWrapper,
  });

  const page = screen.getByRole("region", { name: "Playing Dune" });
  await expect.element(page).toBeVisible();
  await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByRole("heading", { name: "Dune" })).toBeVisible();
  await expect.element(page.getByText(/2021\s+·\s+2h 35m/)).toBeVisible();
  await expect
    .poll(() => page.element().querySelector("video")?.src ?? "")
    .toContain("/dune.mp4");

  await page.getByRole("button", { name: "Back" }).click();

  expect(onBack).toHaveBeenCalledOnce();
});

test("shows the title without a video when the url is missing", async () => {
  const screen = await render(
    <PlayerPage target={{ ...dune, url: "" }} onBack={vi.fn()} />,
    { wrapper: ThemeWrapper },
  );

  const page = screen.getByRole("region", { name: "Playing Dune" });
  await expect.element(page.getByRole("heading", { name: "Dune" })).toBeVisible();
  expect(page.element().querySelector("video")).toBeNull();
});
