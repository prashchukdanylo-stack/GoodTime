import { executeContractEmit } from "@prisma/orm-toolchain/cli/control-api";
import config from "../../prisma.config.ts";

const result = await executeContractEmit({
  config: config.orm,
  cwd: process.cwd(),
});
console.log(
  `Emitted contract ${result.storageHash} -> ${result.files.json}, ${result.files.dts}`,
);
