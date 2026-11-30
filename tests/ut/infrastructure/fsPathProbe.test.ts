import { describe, expect, test } from "bun:test";
import { fsPathProbe } from "@/infrastructure";
import { fixtureConfig, fixturePath } from "../../helpers";

describe("fsPathProbe", () => {
  test("ファイル、ディレクトリ、存在しないパスを区別する", () => {
    expect(fsPathProbe(fixtureConfig("valid"))).toBe("file");
    expect(fsPathProbe(fixturePath("valid"))).toBe("dir");
    expect(fsPathProbe(fixturePath("valid", "missing"))).toBe("missing");
  });
});
