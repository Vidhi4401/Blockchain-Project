const contractAddress = "YOUR_CONTRACT_ADDRESS_HERE";
const contractABI = [
  "function addVoter(address _voter) external",
  "function startCommitPhase() external",
  "function startRevealPhase() external",
  "function endElection() external",
  "function commitVote(bytes32 _commitment) external",
  "function revealVote(uint _candidateIndex, string calldata _secret) external",
  "function totalCandidates() view returns (uint)",
  "function getCandidate(uint) view returns (string memory, uint256)",
  "function phase() view returns (uint8)",
  "function computeCommitment(uint, string calldata) pure returns (bytes32)",
  "function winner() view returns (uint, string memory, uint256)"
];

let provider, signer, contract;

document.getElementById("connect").onclick = async () => {
  if (!window.ethereum) return alert("Install MetaMask first!");
  provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  signer = await provider.getSigner();
  contract = new ethers.Contract(contractAddress, contractABI, signer);
  document.getElementById("status").innerText = `✅ Connected: ${await signer.getAddress()}`;
  await refreshUI();
};

// Refresh all UI parts
async function refreshUI() {
  await loadCandidates();
  await updatePhase();
  await loadWinner();
}

// Load candidates list
async function loadCandidates() {
  const total = await contract.totalCandidates();
  const select = document.getElementById("candidateSelect");
  select.innerHTML = "";
  let html = "";
  for (let i = 0; i < total; i++) {
    const [name, votes] = await contract.getCandidate(i);
    html += `<p>${i}. ${name} — ${votes} votes</p>`;
    const opt = document.createElement("option");
    opt.value = i;
    opt.text = name;
    select.appendChild(opt);
  }
  document.getElementById("candidates").innerHTML = html;
}

// Get readable phase
function phaseName(code) {
  switch (Number(code)) {
    case 0: return "Registration 📝";
    case 1: return "Commit Phase 🟠";
    case 2: return "Reveal Phase 🟡";
    case 3: return "Ended 🔴";
    default: return "Unknown";
  }
}

// Update current phase text
async function updatePhase() {
  const p = await contract.phase();
  document.getElementById("phase").innerText = phaseName(p);
}

// Admin: add voter
document.getElementById("addVoter").onclick = async () => {
  const address = document.getElementById("voterAddress").value;
  if (!address) return alert("Enter voter address");
  await (await contract.addVoter(address)).wait();
  alert("✅ Voter added successfully");
};

// Admin: start commit phase
document.getElementById("startCommit").onclick = async () => {
  await (await contract.startCommitPhase()).wait();
  alert("🟠 Commit phase started");
  await refreshUI();
};

// Admin: start reveal phase
document.getElementById("startReveal").onclick = async () => {
  await (await contract.startRevealPhase()).wait();
  alert("🟡 Reveal phase started");
  await refreshUI();
};

// Admin: end election
document.getElementById("endElection").onclick = async () => {
  await (await contract.endElection()).wait();
  alert("🔴 Election ended");
  await refreshUI();
};

// Voter: commit vote
document.getElementById("commitVote").onclick = async () => {
  const candidate = document.getElementById("candidateSelect").value;
  const secret = document.getElementById("secret").value.trim();
  if (!secret) return alert("Enter your secret word!");
  const commitment = await contract.computeCommitment(candidate, secret);
  await (await contract.commitVote(commitment)).wait();
  alert("✅ Vote committed!");
};

// Voter: reveal vote
document.getElementById("revealVote").onclick = async () => {
  const candidate = document.getElementById("candidateSelect").value;
  const secret = document.getElementById("secret").value.trim();
  await (await contract.revealVote(candidate, secret)).wait();
  alert("🔍 Vote revealed!");
  await refreshUI();
};

// Show winner (only if election ended)
async function loadWinner() {
  const p = await contract.phase();
  if (Number(p) === 3) {
    try {
      const [idx, name, votes] = await contract.winner();
      document.getElementById("winner").innerText = `🏆 ${name} with ${votes} votes!`;
    } catch {
      document.getElementById("winner").innerText = "No winner yet.";
    }
  } else {
    document.getElementById("winner").innerText = "Election not ended yet.";
  }
}
