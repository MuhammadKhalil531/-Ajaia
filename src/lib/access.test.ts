import { describe, it, expect } from "vitest";
import { canView, canEdit, canManage } from "./access";

const doc = { ownerId: "alice" };
const shares = [{ userId: "bob" }];

describe("access", () => {
  it("owner can view", () => expect(canView(doc, shares, "alice")).toBe(true));
  it("owner can edit", () => expect(canEdit(doc, shares, "alice")).toBe(true));
  it("owner can manage", () => expect(canManage(doc, "alice")).toBe(true));

  it("shared user can view", () => expect(canView(doc, shares, "bob")).toBe(true));
  it("shared user can edit", () => expect(canEdit(doc, shares, "bob")).toBe(true));
  it("shared user cannot manage", () => expect(canManage(doc, "bob")).toBe(false));

  it("stranger cannot view", () => expect(canView(doc, shares, "carol")).toBe(false));
  it("stranger cannot edit", () => expect(canEdit(doc, shares, "carol")).toBe(false));
  it("stranger cannot manage", () => expect(canManage(doc, "carol")).toBe(false));

  // shared user has access (canView=true) but not ownership (canManage=false)
  // → routes must return 403, not 404, for owner-only actions
  it("shared user yields canView=true + canManage=false (403 territory)", () => {
    expect(canView(doc, shares, "bob")).toBe(true);
    expect(canManage(doc, "bob")).toBe(false);
  });

  // stranger yields canView=false → routes return 404 (no access at all)
  it("stranger yields canView=false (404 territory)", () => {
    expect(canView(doc, shares, "carol")).toBe(false);
  });
});
