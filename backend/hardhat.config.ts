import { defineConfig } from "hardhat/config";
import hardhatToolboxMochaEthers from "@nomicfoundation/hardhat-toolbox-mocha-ethers";

export default defineConfig({
  // Hardhat 3 requires plugins to be explicitly listed here now
  plugins: [hardhatToolboxMochaEthers], 
  solidity: {
    version: "0.8.28",
  },
});