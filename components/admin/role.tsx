"use client";

import { createContext, useContext } from "react";

// Для прав доступу власник — це адміністратор; окремо можна дізнатися, чи це власник.
export type StaffRole = "admin" | "judge";

const RoleContext = createContext<StaffRole>("judge");
const OwnerContext = createContext<boolean>(false);

export const RoleProvider = RoleContext.Provider;
export const OwnerProvider = OwnerContext.Provider;

export function useRole(): StaffRole {
  return useContext(RoleContext);
}

export function useIsOwner(): boolean {
  return useContext(OwnerContext);
}
