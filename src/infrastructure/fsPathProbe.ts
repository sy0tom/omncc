import { statSync } from "node:fs";
import type { PathProbe } from "@/types";

export const fsPathProbe: PathProbe = (path) => {
  try {
    return statSync(path).isDirectory() ? "dir" : "file";
  } catch {
    return "missing";
  }
};
