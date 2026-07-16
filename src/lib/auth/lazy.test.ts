import { describe, expect, it, vi } from "vitest";

import { createLazyValue } from "./lazy";

describe("createLazyValue", () => {
  it("does not initialize the runtime dependency until first use", () => {
    const factory = vi.fn(() => ({ id: "auth" }));
    const getValue = createLazyValue(factory);

    expect(factory).not.toHaveBeenCalled();
    expect(getValue()).toEqual({ id: "auth" });
    expect(getValue()).toEqual({ id: "auth" });
    expect(factory).toHaveBeenCalledTimes(1);
  });
});
