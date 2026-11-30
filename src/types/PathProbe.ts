export type PathKind = "file" | "dir" | "missing";
export type PathProbe = (path: string) => PathKind;
