// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract Ownable {
    address public owner;
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    constructor() { owner = msg.sender; }
    modifier onlyOwner() {
        require(msg.sender == owner, "Ownable: caller is not the owner");
        _;
    }
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "new owner zero");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}

contract EVoting is Ownable {
    struct Candidate { string name; uint256 votes; }

    Candidate[] public candidates;
    mapping(address => bool) public eligible;
    mapping(address => bytes32) public commitments;
    mapping(address => bool) public revealed;

    enum Phase { Registration, Commit, Reveal, Ended }
    Phase public phase;

    event VoterAdded(address voter);
    event CommitMade(address indexed voter, bytes32 commitment);
    event VoteRevealed(address indexed voter, uint indexed candidateIndex);
    event PhaseChanged(Phase newPhase);

    constructor(string[] memory _candidateNames) {
        for (uint i = 0; i < _candidateNames.length; i++) {
            candidates.push(Candidate({ name: _candidateNames[i], votes: 0 }));
        }
        phase = Phase.Registration;
    }

    modifier inPhase(Phase p) {
        require(phase == p, "Wrong phase");
        _;
    }

    function startCommitPhase() external onlyOwner inPhase(Phase.Registration) {
        phase = Phase.Commit;
        emit PhaseChanged(phase);
    }
    function startRevealPhase() external onlyOwner inPhase(Phase.Commit) {
        phase = Phase.Reveal;
        emit PhaseChanged(phase);
    }
    function endElection() external onlyOwner inPhase(Phase.Reveal) {
        phase = Phase.Ended;
        emit PhaseChanged(phase);
    }

    function addVoter(address _voter) external onlyOwner inPhase(Phase.Registration) {
        require(!eligible[_voter], "already eligible");
        eligible[_voter] = true;
        emit VoterAdded(_voter);
    }

    function commitVote(bytes32 _commitment) external inPhase(Phase.Commit) {
        require(eligible[msg.sender], "not eligible");
        require(commitments[msg.sender] == bytes32(0), "already committed");
        commitments[msg.sender] = _commitment;
        emit CommitMade(msg.sender, _commitment);
    }

    function revealVote(uint _candidateIndex, string calldata _secret) external inPhase(Phase.Reveal) {
        require(eligible[msg.sender], "not eligible");
        require(commitments[msg.sender] != bytes32(0), "no commitment");
        require(!revealed[msg.sender], "already revealed");
        bytes32 recomputed = keccak256(abi.encodePacked(_candidateIndex, _secret));
        require(recomputed == commitments[msg.sender], "commit mismatch");
        candidates[_candidateIndex].votes += 1;
        revealed[msg.sender] = true;
        emit VoteRevealed(msg.sender, _candidateIndex);
    }

    function winner() external view inPhase(Phase.Ended) returns (uint winnerIndex, string memory winnerName, uint256 votes) {
        uint best = 0;
        for (uint i = 1; i < candidates.length; i++) {
            if (candidates[i].votes > candidates[best].votes) best = i;
        }
        return (best, candidates[best].name, candidates[best].votes);
    }
}
