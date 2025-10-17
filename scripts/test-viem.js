import hre from "hardhat";

async function main() {
  console.log("Testing hre.viem...");
  console.log("hre.viem =", hre.viem);

  if (hre.viem) {
    const [client] = await hre.viem.getWalletClients();
    console.log("Deployer:", client.account.address);
  } else {
    console.error("❌ hre.viem is undefined");
  }
}

main().catch(console.error);
