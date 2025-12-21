import { Command } from "commander";
import { createPrompt, updatePrompt } from "../prompts/index.js";
import { getPrompt, listPrompts, deletePrompt } from "../storage/prompts.js";

export function createPromptCommand(): Command {
  const cmd = new Command("prompt").description("Manage prompts");

  cmd
    .command("create")
    .description("Create a new prompt")
    .requiredOption("-n, --name <name>", "Prompt name")
    .requiredOption("-s, --system <text>", "System prompt text")
    .requiredOption("-m, --message <text>", "User message text")
    .option("--model <model>", "Model to use", "claude-sonnet-4-20250514")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      name: string;
      system: string;
      message: string;
      model: string;
      json?: boolean;
    }) => {
      try {
        const prompt = await createPrompt({
          name: opts.name,
          systemPrompt: opts.system,
          userMessage: opts.message,
          model: opts.model,
        });

        if (opts.json) {
          console.log(JSON.stringify(prompt, null, 2));
        } else {
          console.log(`Created prompt: ${prompt.id}`);
          console.log(`  Name: ${prompt.name}`);
          console.log(`  Version: ${prompt.version}`);
          console.log(`  Variables: ${prompt.variables.join(", ") || "(none)"}`);
          console.log(`  Model: ${prompt.model}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("list")
    .description("List all prompts")
    .option("--json", "Output as JSON")
    .action(async (opts: { json?: boolean }) => {
      try {
        const prompts = await listPrompts();

        if (opts.json) {
          console.log(JSON.stringify(prompts, null, 2));
        } else if (prompts.length === 0) {
          console.log("No prompts found.");
        } else {
          console.log("Prompts:");
          for (const p of prompts) {
            console.log(`  ${p.id}: ${p.name} (v${p.version})`);
          }
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("show")
    .description("Show prompt details")
    .argument("<id>", "Prompt ID")
    .option("--json", "Output as JSON")
    .action(async (id: string, opts: { json?: boolean }) => {
      try {
        const prompt = await getPrompt(id);

        if (!prompt) {
          console.error(`Prompt not found: ${id}`);
          process.exit(1);
        }

        if (opts.json) {
          console.log(JSON.stringify(prompt, null, 2));
        } else {
          console.log(`ID: ${prompt.id}`);
          console.log(`Name: ${prompt.name}`);
          console.log(`Version: ${prompt.version}`);
          console.log(`Model: ${prompt.model}`);
          console.log(`Variables: ${prompt.variables.join(", ") || "(none)"}`);
          console.log(`Created: ${prompt.createdAt}`);
          console.log(`Updated: ${prompt.updatedAt}`);
          console.log("\nSystem Prompt:");
          console.log(prompt.systemPrompt);
          console.log("\nUser Message:");
          console.log(prompt.userMessage);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("update")
    .description("Update a prompt (creates new version)")
    .argument("<id>", "Prompt ID")
    .option("-s, --system <text>", "New system prompt text")
    .option("-m, --message <text>", "New user message text")
    .option("--model <model>", "New model")
    .option("-n, --name <name>", "New name")
    .option("--json", "Output as JSON")
    .action(async (id: string, opts: {
      system?: string;
      message?: string;
      model?: string;
      name?: string;
      json?: boolean;
    }) => {
      try {
        const prompt = await updatePrompt(id, {
          systemPrompt: opts.system,
          userMessage: opts.message,
          model: opts.model,
          name: opts.name,
        });

        if (!prompt) {
          console.error(`Prompt not found: ${id}`);
          process.exit(1);
        }

        if (opts.json) {
          console.log(JSON.stringify(prompt, null, 2));
        } else {
          console.log(`Updated prompt: ${prompt.id} (now v${prompt.version})`);
          console.log(`  Variables: ${prompt.variables.join(", ") || "(none)"}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("delete")
    .description("Delete a prompt")
    .argument("<id>", "Prompt ID")
    .action(async (id: string) => {
      try {
        const deleted = await deletePrompt(id);

        if (deleted) {
          console.log(`Deleted prompt: ${id}`);
        } else {
          console.error(`Prompt not found: ${id}`);
          process.exit(1);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  return cmd;
}
