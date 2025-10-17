import hre from "hardhat";

async function main() {
  console.log("🚀 Starting deployment...");

  // ✅ Use ethers instead of viem
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer address:", deployer.address);

  // ✅ Compile and deploy the contract
  const Voting = await hre.ethers.getContractFactory("Voting");
  const voting = await Voting.deploy(["Alice", "Bob", "Charlie"]); // example candidates
  await voting.waitForDeployment();

  console.log("✅ Contract deployed at:", await voting.getAddress());
}

main().catch((err) => {
  console.error("❌ Deployment failed:", err);
  process.exitCode = 1;
});
