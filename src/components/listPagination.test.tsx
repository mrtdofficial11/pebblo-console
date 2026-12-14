import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { pagerProps, useListParams } from "../lib/params";
import { ListCard, Pager } from "./ui";

function List() {
  const { page, pageSize, set } = useListParams(["q"]);
  const data = { page, pageSize, total: 103, pages: Math.ceil(103 / pageSize) };
  return (
    <ListCard footer={<Pager {...pagerProps(data, set)} />}>
      <output>{useLocation().search}</output>
      <button onClick={() => set({ q: "new" })}>Filter</button>
    </ListCard>
  );
}

const host = document.createElement("div");
let root: ReturnType<typeof createRoot>;
function renderList(url: string) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(host);
  act(() => root.render(<MemoryRouter initialEntries={[url]}><List /></MemoryRouter>));
  return host.querySelector("select")!;
}

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

it("defaults to ten rows and resets the page when the size or filter changes", () => {
  const select = renderList("/users?q=test");
  expect(Array.from(select.options, (option) => option.value)).toEqual(["10", "25", "50", "100"]);
  expect(select.value).toBe("10");
  expect(host.textContent).toContain("1–10 of 103");
  const next = host.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!;
  act(() => next.click());
  expect(host.textContent).toContain("11–20 of 103");

  function resize(size: string) {
    select.value = size;
    act(() => { select.dispatchEvent(new Event("change", { bubbles: true })); });
  }
  resize("50");
  expect(host.querySelector("output")?.value).toBe("?q=test&size=50");
  expect(host.textContent).toContain("1–50 of 103");
  act(() => next.click());
  act(() => host.querySelector<HTMLButtonElement>(".list-body button")!.click());
  expect(host.querySelector("output")?.value).toBe("?q=new&size=50");
  resize("10");
  expect(host.querySelector("output")?.value).toBe("?q=new");
});

it("recovers from a stale page and unsupported page size", () => {
  const select = renderList("/users?page=30&size=15");
  expect(select.value).toBe("10");
  expect(host.textContent).toContain("101–103 of 103");
  expect(host.querySelector('[aria-label="Next page"]')?.hasAttribute("disabled")).toBe(true);
});

it("does not repeat a page correction while the old data is still visible", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(host);
  const change = vi.fn();
  for (let render = 0; render < 3; render++) {
    act(() => root.render(<Pager page={5} pages={2} pageSize={10} total={15} onPage={(p) => change(p)} />));
  }
  expect(change).toHaveBeenCalledExactlyOnceWith(2);
});
