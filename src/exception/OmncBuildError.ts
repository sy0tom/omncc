export class OmncBuildError extends Error {
  constructor(readonly errors: string[]) {
    super(`omncc build failed:\n${errors.map((e) => `  - ${e}`).join("\n")}`);
    this.name = "OmncBuildError";
  }
}
