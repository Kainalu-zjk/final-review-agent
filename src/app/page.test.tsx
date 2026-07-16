import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "./page";

describe("Home", () => {
  it("introduces the review workspace", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "期末复习，从资料开始",
      }),
    ).toBeInTheDocument();
  });
});
