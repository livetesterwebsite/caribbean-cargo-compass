import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A route file that is a prefix of another (e.g. _app.courier.tsx next to _app.courier.billing.tsx)
// becomes the parent layout and hides its child, unless it renders an Outlet. Use ".index.tsx" instead.
describe("route files", () => {
  it("has no page that accidentally becomes the parent of another page", () => {
    const names = readdirSync(__dirname).filter(f => f.endsWith(".tsx")).map(f => f.replace(/\.tsx$/, ""));
    const parents = names.filter(n => n !== "_app" && names.some(o => o.startsWith(`${n}.`)));
    expect(parents).toEqual([]);
  });
});
