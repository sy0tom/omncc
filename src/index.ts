#!/usr/bin/env bun
import { CommanderError } from "commander";
import { createCommand } from "@/cli";

/** CLI を実行し、終了コードを返す */
export async function main(argv: string[]): Promise<number> {
  try {
    await createCommand().parseAsync(argv);
    return 0;
  } catch (error) {
    // commander は自分のエラーを表示済みなので、終了コードだけ引き継ぐ
    if (error instanceof CommanderError) return error.exitCode;
    console.error(
      error instanceof Error ? error.message : "An unknown error occurred",
    );
    return 1;
  }
}

if (import.meta.main) {
  process.exitCode = await main(process.argv);
}
