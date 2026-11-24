"use client";

import { createContext, useContext, type ReactNode } from "react";

export const ConciergeLauncherContext = createContext<ReactNode>(null);

export function HousingConciergeLauncher() {
  return useContext(ConciergeLauncherContext);
}
