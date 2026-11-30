import { describe, expect, test } from "bun:test";
import { OmncBuildError } from "@/exception";

describe("OmncBuildError", () => {
  test("エラーの一覧を保持し、1 行ずつのメッセージにする", () => {
    const error = new OmncBuildError(["first", "second"]);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("OmncBuildError");
    expect(error.errors).toEqual(["first", "second"]);
    expect(error.message).toBe("omncc build failed:\n  - first\n  - second");
  });
});
