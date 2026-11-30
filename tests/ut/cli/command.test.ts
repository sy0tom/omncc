import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";
import { createCommand } from "@/cli";
import * as usecase from "@/usecase";
import pkg from "../../../package.json" with { type: "json" };

const execute = mock(async () => "/abs/out");

let log: ReturnType<typeof spyOn>;
let factory: ReturnType<typeof spyOn>;

beforeEach(() => {
  execute.mockClear();
  factory = spyOn(usecase, "buildOmniConfigBuildUseCase").mockReturnValue({
    execute,
  });
  log = spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  factory.mockRestore();
  log.mockRestore();
});

function parse(...args: string[]) {
  return createCommand().parseAsync(["bun", "omncc", ...args]);
}

describe("omncc build", () => {
  test("-o と -f を use case のオプションに渡し、出力先を表示する", async () => {
    await parse("build", "omnc.yaml", "-o", "out", "-f");

    expect(execute).toHaveBeenCalledWith("omnc.yaml", {
      output: "out",
      force: true,
    });
    expect(log).toHaveBeenCalledWith("Built /abs/out");
  });

  test("--output と --force の長い形も受け付ける", async () => {
    await parse("build", "omnc.yaml", "--output", "out", "--force");

    expect(execute).toHaveBeenCalledWith("omnc.yaml", {
      output: "out",
      force: true,
    });
  });

  test("オプションを省くと、どちらも渡さない", async () => {
    await parse("build", "omnc.yaml");

    expect(execute).toHaveBeenCalledWith("omnc.yaml", {});
  });

  test("実行ごとに作り直すので、前回のオプションが残らない", async () => {
    await parse("build", "omnc.yaml", "-f");
    await parse("build", "omnc.yaml");

    expect(execute).toHaveBeenLastCalledWith("omnc.yaml", {});
  });
});

describe("omncc --version", () => {
  test("package.json の version を使う", () => {
    expect(createCommand().version()).toBe(pkg.version);
  });
});
