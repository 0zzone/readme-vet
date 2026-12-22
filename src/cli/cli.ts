#!/usr/bin/env node
import { runCli } from "../index.js";

const result = runCli(process.argv.slice(2));
const output = result.exitCode === 2 ? process.stderr : process.stdout;
output.write(`${result.message}\n`);
process.exitCode = result.exitCode;
