import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { NormalizedService } from "@/lib/contracts";
import * as safeLink from "@/lib/safe-link";

import { ServiceCard } from "./ServiceCard";

// 用轻量按钮替身模拟内嵌交互控件（如 ProbeSlot/DockerSlot 的重试按钮），避免依赖网络轮询
const innerClickSpy = vi.fn();

vi.mock("@/components/services/ProbeSlot", () => ({
  ProbeSlot: () => (
    <button type="button" onClick={innerClickSpy}>
      重试探针
    </button>
  ),
}));

function buildService(): NormalizedService {
  return {
    id: "svc-1",
    name: "测试服务",
    href: "https://example.com",
    target: "_blank",
    httpProbe: { enabled: true, probeId: "probe-1" },
  };
}

describe("ServiceCard 键盘事件隔离", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    innerClickSpy.mockReset();
  });

  it("焦点在卡片本身时按 Enter 或 Space 触发外链跳转", () => {
    const openSpy = vi.spyOn(safeLink, "openSafeHref").mockImplementation(() => true);
    render(<ServiceCard service={buildService()} />);

    const cardLink = screen.getByRole("link", { name: /测试服务/ });
    const enterAllowed = fireEvent.keyDown(cardLink, { key: "Enter" });
    const spaceAllowed = fireEvent.keyDown(cardLink, { key: " " });

    expect(enterAllowed).toBe(false);
    expect(spaceAllowed).toBe(false);
    expect(openSpy).toHaveBeenCalledTimes(2);
    expect(openSpy).toHaveBeenCalledWith("https://example.com", "_blank");
  });

  it("焦点在内嵌按钮上按 Enter 或 Space 不阻断默认行为且不触发外链跳转", () => {
    const openSpy = vi.spyOn(safeLink, "openSafeHref").mockImplementation(() => true);
    render(<ServiceCard service={buildService()} />);

    const retryButton = screen.getByRole("button", { name: "重试探针" });
    const enterNotPrevented = fireEvent.keyDown(retryButton, { key: "Enter" });
    const spaceNotPrevented = fireEvent.keyDown(retryButton, { key: " " });

    expect(enterNotPrevented).toBe(true);
    expect(spaceNotPrevented).toBe(true);
    expect(openSpy).not.toHaveBeenCalled();
  });
});
