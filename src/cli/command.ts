import { Command } from "commander";
import { buildOmniConfigBuildUseCase } from "@/usecase";

/** commander はパースした値をインスタンスに保持するため、実行ごとに作り直す */
export function createCommand(): Command {
  const command = new Command("omncc").exitOverride();
  command
    .command("build")
    .description("Build the config file")
    .argument("<config>")
    .option("-o, --output <output>", "The output directory to build")
    .option("-f, --force", "remove the output directory if it exists")
    .action(async (config, options) => {
      const outputDir = await buildOmniConfigBuildUseCase().execute(
        config,
        options,
      );
      console.log(`Built ${outputDir}`);
    });
  return command;
}
