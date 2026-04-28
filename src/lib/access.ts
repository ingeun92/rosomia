export type AccessRole = "anonymous_reader" | "authenticated_user" | "admin_operator";

export function canReadPublicEvents(role: AccessRole): boolean {
  void role;
  return true;
}

export function canAccessAdmin(role: AccessRole): boolean {
  return role === "admin_operator";
}

export function canUseFutureCommunityFeature(role: AccessRole): boolean {
  return role === "authenticated_user" || role === "admin_operator";
}

export function canMutateSourceOrEvent(role: AccessRole): boolean {
  return role === "admin_operator";
}
