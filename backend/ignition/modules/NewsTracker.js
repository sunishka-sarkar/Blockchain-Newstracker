import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("NewsTrackerModule", (m) => {
  // Tells Hardhat to deploy our specific contract
  const newsTracker = m.contract("NewsTracker");

  return { newsTracker };
});