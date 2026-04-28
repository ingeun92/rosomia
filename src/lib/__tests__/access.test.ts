import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  canMutateSourceOrEvent,
  canReadPublicEvents,
  canUseFutureCommunityFeature
} from "../access";

describe("access model", () => {
  it("allows anonymous public event browsing", () => {
    expect(canReadPublicEvents("anonymous_reader")).toBe(true);
    expect(canReadPublicEvents("authenticated_user")).toBe(true);
    expect(canReadPublicEvents("admin_operator")).toBe(true);
  });

  it("keeps admin pages and mutations admin-only", () => {
    expect(canAccessAdmin("anonymous_reader")).toBe(false);
    expect(canAccessAdmin("authenticated_user")).toBe(false);
    expect(canAccessAdmin("admin_operator")).toBe(true);
    expect(canMutateSourceOrEvent("anonymous_reader")).toBe(false);
    expect(canMutateSourceOrEvent("authenticated_user")).toBe(false);
    expect(canMutateSourceOrEvent("admin_operator")).toBe(true);
  });

  it("gates future community features behind non-anonymous auth", () => {
    expect(canUseFutureCommunityFeature("anonymous_reader")).toBe(false);
    expect(canUseFutureCommunityFeature("authenticated_user")).toBe(true);
    expect(canUseFutureCommunityFeature("admin_operator")).toBe(true);
  });
});
