#!/usr/bin/env node
import { runCli } from "../index.js";

const result = runCli(process.argv.slice(2));
const output = result.exitCode === 0 ? process.stdout : process.stderr;
output.write(`${result.message}\n`);
process.exitCode = result.exitCode;
