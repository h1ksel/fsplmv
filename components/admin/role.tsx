"use client";

import { createContext, useContext } from "react";

export type StaffRole = "admin" | "judge";

const RoleContext = createContext<StaffRole>("judge");

export const RoleProvider = RoleContext.Provider;

export function useRole(): StaffRole {
  return useContext(RoleContext);
}
