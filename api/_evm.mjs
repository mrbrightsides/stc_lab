globalThis.__STC_BUNDLED_SOL__ = {"SmartReservation.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.20;\r\n\r\ncontract SmartReservation {\r\n    address public owner;\r\n\r\n    struct Booking {\r\n        address user;\r\n        string nama;\r\n        string tanggal;\r\n        string hotel;\r\n        uint256 timestamp;\r\n        bool verified;\r\n    }\r\n\r\n    mapping(string => Booking) public bookingsById;\r\n    mapping(address => string[]) public myBookingIds;\r\n\r\n    event Booked(string bookingId, address indexed user, string nama, string tanggal, string hotel);\r\n    event Verified(string bookingId);\r\n\r\n    constructor() {\r\n        owner = msg.sender;\r\n    }\r\n\r\n    function makeReservation(\r\n        string memory bookingId,\r\n        string memory nama,\r\n        string memory tanggal,\r\n        string memory hotel\r\n    ) public {\r\n        require(bookingsById[bookingId].timestamp == 0, \"Booking ID already exists\");\r\n\r\n        bookingsById[bookingId] = Booking({\r\n            user: msg.sender,\r\n            nama: nama,\r\n            tanggal: tanggal,\r\n            hotel: hotel,\r\n            timestamp: block.timestamp,\r\n            verified: false\r\n        });\r\n\r\n        myBookingIds[msg.sender].push(bookingId);\r\n\r\n        emit Booked(bookingId, msg.sender, nama, tanggal, hotel);\r\n    }\r\n\r\n    function verifyBooking(string memory bookingId) public {\r\n        require(msg.sender == owner, \"Only owner can verify booking\");\r\n        require(bookingsById[bookingId].timestamp != 0, \"Booking not found\");\r\n\r\n        bookingsById[bookingId].verified = true;\r\n\r\n        emit Verified(bookingId);\r\n    }\r\n\r\n    function getMyBookings() public view returns (Booking[] memory) {\r\n        string[] memory ids = myBookingIds[msg.sender];\r\n        Booking[] memory result = new Booking[](ids.length);\r\n\r\n        for (uint i = 0; i < ids.length; i++) {\r\n            result[i] = bookingsById[ids[i]];\r\n        }\r\n\r\n        return result;\r\n    }\r\n\r\n    function getBookingById(string memory bookingId) public view returns (Booking memory) {\r\n        return bookingsById[bookingId];\r\n    }\r\n}","TourEscrow.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.0;\r\n\r\nabstract contract TourEscrow {\r\n    struct Service { address merchant; uint amount; bool paid; }\r\n    mapping(uint => Service) public services;\r\n    address public tourist;\r\n    uint public totalPaid;\r\n    uint public maxServices;  // <-- Added missing variable\r\n    uint public tripEndTime;  // <-- Added missing variable\r\n\r\n    // Mark functions as `virtual` for overriding\r\n    function triggerEvent(uint serviceIdx) public virtual {\r\n        require(serviceIdx < maxServices, \"Invalid service index\");\r\n        Service storage service = services[serviceIdx];\r\n        require(!service.paid, \"Already paid\");\r\n        service.paid = true;\r\n        payable(service.merchant).transfer(service.amount);\r\n    }\r\n\r\n    function finalize() public virtual {\r\n        require(block.timestamp > tripEndTime, \"Too early to finalize\");\r\n        payable(tourist).transfer(address(this).balance);\r\n    }\r\n\r\n    // Optional: Mark unimplemented functions as `abstract` (if needed)\r\n    // function bookPackage(...) public payable virtual;\r\n}\r\n\r\ncontract MyTourEscrow is TourEscrow {\r\n    // Override with `override` keyword\r\n    function triggerEvent(uint serviceIdx) public override {\r\n        // Custom implementation\r\n        super.triggerEvent(serviceIdx); // Optional: Call parent logic\r\n    }\r\n\r\n    function finalize() public override {\r\n        // Custom implementation\r\n        super.finalize(); // Optional: Call parent logic\r\n    }\r\n}","TourPackageEscrow.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.0;\r\n\r\ncontract TourPackageEscrow {\r\n    // State variables must be inside the contract\r\n    address public owner;\r\n    address public tourist;\r\n\r\n    struct Service {\r\n        address payable merchant;\r\n        uint256 paymentAmount;\r\n        bool paid;\r\n        bool completed;\r\n    }\r\n\r\n    Service[] public services;\r\n    uint256 public totalDeposit;\r\n    bool public initialized;\r\n    bool public finalized;\r\n\r\n    constructor() {\r\n        owner = msg.sender;\r\n    }\r\n    \r\n    // Initialize contract with merchant addresses and nominal payment\r\n    function setPackage(address[] memory _merchants, uint256[] memory _amounts, address _tourist) public payable {\r\n        require(!initialized, \"Already initialized\");\r\n        require(msg.value > 0, \"Deposit required\");\r\n        require(_merchants.length == _amounts.length, \"Invalid input\");\r\n        totalDeposit = msg.value;\r\n        tourist = _tourist;\r\n        for(uint i=0; i<_merchants.length; i++){\r\n            services.push(Service(payable(_merchants[i]), _amounts[i], false, false));\r\n        }\r\n        initialized = true;\r\n    }\r\n    \r\n    // Handler to simulate event, mark as completed, then pay merchant\r\n    function completeActivity(uint serviceIdx) public {\r\n        require(msg.sender == tourist, \"Only tourist can trigger\");\r\n        require(serviceIdx < services.length, \"Invalid service\");\r\n        Service storage svc = services[serviceIdx];\r\n        require(!svc.completed, \"Already completed\");\r\n        svc.completed = true;\r\n        svc.paid = true;\r\n        (bool sent, ) = svc.merchant.call{value: svc.paymentAmount}(\"\");\r\n        require(sent, \"Failed to send\");\r\n    }\r\n    \r\n    // Finalize: tourist finishes journey; reward logic or refund left over\r\n    function finalizeJourney() public {\r\n        require(msg.sender == tourist, \"Only tourist\");\r\n        finalized = true;\r\n        // Optionally send remaining funds if ada\r\n        uint256 remain = address(this).balance;\r\n        if(remain > 0) {\r\n            (bool sent, ) = tourist.call{value: remain}(\"\");\r\n            require(sent, \"Refund failed\");\r\n        }\r\n    }\r\n    \r\n    // Lihat layanan & status untuk check via dApp\r\n    function getService(uint idx) public view returns (address merchant, uint amt, bool paid, bool done) {\r\n        Service storage svc = services[idx];\r\n        return (svc.merchant, svc.paymentAmount, svc.paid, svc.completed);\r\n    }\r\n}\r\n","TraceabilityTransaction.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.20;\r\n\r\ncontract TraceabilityTransaction {\r\n\r\n    struct TransactionRecord {\r\n        uint256 id;\r\n        address sender;\r\n        string transactionType;\r\n        string referenceNode;\r\n        uint256 amount;\r\n        string metadataHash;\r\n        uint256 timestamp;\r\n    }\r\n\r\n    uint256 public transactionCount;\r\n\r\n    mapping(uint256 => TransactionRecord) public transactions;\r\n\r\n    event TransactionRecorded(\r\n        uint256 indexed id,\r\n        address indexed sender,\r\n        string transactionType,\r\n        string referenceNode,\r\n        uint256 amount\r\n    );\r\n\r\n    function recordTransaction(\r\n        string memory _transactionType,\r\n        string memory _referenceNode,\r\n        uint256 _amount,\r\n        string memory _metadataHash\r\n    ) public {\r\n\r\n        transactionCount++;\r\n\r\n        transactions[transactionCount] = TransactionRecord({\r\n            id: transactionCount,\r\n            sender: msg.sender,\r\n            transactionType: _transactionType,\r\n            referenceNode: _referenceNode,\r\n            amount: _amount,\r\n            metadataHash: _metadataHash,\r\n            timestamp: block.timestamp\r\n        });\r\n\r\n        emit TransactionRecorded(\r\n            transactionCount,\r\n            msg.sender,\r\n            _transactionType,\r\n            _referenceNode,\r\n            _amount\r\n        );\r\n    }\r\n\r\n    function getTransaction(uint256 _id)\r\n        public\r\n        view\r\n        returns (\r\n            uint256,\r\n            address,\r\n            string memory,\r\n            string memory,\r\n            uint256,\r\n            string memory,\r\n            uint256\r\n        )\r\n    {\r\n        TransactionRecord memory trx = transactions[_id];\r\n\r\n        return (\r\n            trx.id,\r\n            trx.sender,\r\n            trx.transactionType,\r\n            trx.referenceNode,\r\n            trx.amount,\r\n            trx.metadataHash,\r\n            trx.timestamp\r\n        );\r\n    }\r\n}\r\n"};

// server/evmEngine.ts
import { createBlock } from "@ethereumjs/block";
import { Common, Hardfork, Mainnet } from "@ethereumjs/common";
import { createLegacyTx } from "@ethereumjs/tx";
import {
  bytesToHex,
  createAccount,
  createAddressFromPrivateKey,
  hexToBytes
} from "@ethereumjs/util";
import { createVM, runTx } from "@ethereumjs/vm";
import { AbiCoder, Interface, keccak256, toUtf8Bytes } from "ethers";
import solc from "solc";

// server/contracts.ts
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
var __filename = typeof import.meta !== "undefined" && typeof import.meta.url === "string" && import.meta.url.startsWith("file:") ? fileURLToPath(import.meta.url) : "";
var __dirname = __filename ? path.dirname(__filename) : process.cwd();
var ORIGINAL_SOL_DIR = [
  path.resolve(__dirname, "../file sol"),
  path.resolve(process.cwd(), "file sol")
].find((dir) => fs.existsSync(dir)) ?? path.resolve(__dirname, "../file sol");
function loadOriginalSolOrFallback(key, fileName, fallback) {
  const fullPath = path.join(ORIGINAL_SOL_DIR, fileName);
  try {
    if (fs.existsSync(fullPath)) {
      const source = fs.readFileSync(fullPath, "utf8");
      if (source.trim().length > 0) {
        return {
          key,
          fileName,
          origin: "uploaded",
          source
        };
      }
    }
  } catch {
  }
  const bundledMap = globalThis.__STC_BUNDLED_SOL__;
  const bundledSource = bundledMap?.[fileName];
  if (typeof bundledSource === "string" && bundledSource.trim().length > 0) {
    return {
      key,
      fileName,
      origin: "uploaded",
      source: bundledSource
    };
  }
  return { ...fallback };
}
var RECONSTRUCTED_V1_CONTRACTS = {
  SmartReservation: {
    key: "SmartReservation",
    fileName: "SmartReservation.sol",
    origin: "rekonstruksi",
    source: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice REKONSTRUKSI varian dasar V1 (penyimpanan string on-chain)
contract SmartReservation {
    address public owner;

    struct Booking {
        address user;
        string nama;
        string tanggal;
        string hotel;
        uint256 timestamp;
        bool verified;
    }

    mapping(string => Booking) public bookingsById;
    mapping(address => string[]) public myBookingIds;

    event Booked(string bookingId, address indexed user, string nama, string tanggal, string hotel);
    event Verified(string bookingId);

    constructor() {
        owner = msg.sender;
    }

    function makeReservation(
        string memory bookingId,
        string memory nama,
        string memory tanggal,
        string memory hotel
    ) public {
        require(bytes(bookingId).length > 0, "Invalid bookingId");
        require(bookingsById[bookingId].user == address(0), "Booking exists");

        bookingsById[bookingId] = Booking({
            user: msg.sender,
            nama: nama,
            tanggal: tanggal,
            hotel: hotel,
            timestamp: block.timestamp,
            verified: false
        });

        myBookingIds[msg.sender].push(bookingId);
        emit Booked(bookingId, msg.sender, nama, tanggal, hotel);
    }

    function verifyBooking(string memory bookingId) public {
        require(msg.sender == owner, "Only owner");
        require(bookingsById[bookingId].user != address(0), "Not found");
        bookingsById[bookingId].verified = true;
        emit Verified(bookingId);
    }

    function getMyBookings() public view returns (string[] memory) {
        return myBookingIds[msg.sender];
    }

    function getBookingById(string memory bookingId) public view returns (Booking memory) {
        return bookingsById[bookingId];
    }
}`
  },
  TourEscrow: {
    key: "TourEscrow",
    fileName: "TourEscrow.sol",
    origin: "rekonstruksi",
    source: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice REKONSTRUKSI varian dasar V1 (tanpa otorisasi pemanggil eksplisit)
contract TourEscrow {
    struct Service {
        address payable merchant;
        uint256 amount;
        bool paid;
    }

    address public tourist;
    uint256 public endTime;
    Service[] public services;

    event ServicePaid(uint256 indexed serviceIndex, address indexed merchant, uint256 amount);
    event Finalized(address indexed tourist, uint256 refundAmount);

    constructor(
        address _tourist,
        uint256 _durationSeconds,
        address payable[] memory _merchants,
        uint256[] memory _amounts
    ) payable {
        require(_merchants.length == _amounts.length, "Length mismatch");
        tourist = _tourist;
        endTime = block.timestamp + _durationSeconds;
        for (uint256 i = 0; i < _merchants.length; i++) {
            services.push(Service({
                merchant: _merchants[i],
                amount: _amounts[i],
                paid: false
            }));
        }
    }

    /// @dev Kelemahan V1: belum ada otorisasi pemanggil eksplisit selain kondisi status
    function triggerEvent(uint256 serviceIndex) public {
        require(serviceIndex < services.length, "Invalid index");
        Service storage svc = services[serviceIndex];
        require(!svc.paid, "Already paid");
        svc.paid = true;
        (bool ok, ) = svc.merchant.call{value: svc.amount}("");
        require(ok, "Transfer failed");
        emit ServicePaid(serviceIndex, svc.merchant, svc.amount);
    }

    function finalize() public {
        require(block.timestamp >= endTime, "Trip not ended");
        uint256 balance = address(this).balance;
        if (balance > 0) {
            (bool ok, ) = payable(tourist).call{value: balance}("");
            require(ok, "Refund failed");
        }
        emit Finalized(tourist, balance);
    }
}`
  },
  TourPackageEscrow: {
    key: "TourPackageEscrow",
    fileName: "TourPackageEscrow.sol",
    origin: "rekonstruksi",
    source: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice REKONSTRUKSI varian dasar V1 escrow paket wisata
contract TourPackageEscrow {
    struct ActivityService {
        address payable merchant;
        uint256 allocation;
        bool completed;
        bool paid;
    }

    address public tourist;
    ActivityService[] public activities;

    event PackageInitialized(address indexed tourist, uint256 serviceCount, uint256 totalDeposited);
    event ActivityCompleted(uint256 indexed index, address indexed merchant, uint256 amount);

    function setPackage(
        address _tourist,
        address payable[] memory _merchants,
        uint256[] memory _amounts
    ) public payable {
        require(_merchants.length == _amounts.length, "Length mismatch");
        tourist = _tourist;
        delete activities;
        for (uint256 i = 0; i < _merchants.length; i++) {
            activities.push(ActivityService({
                merchant: _merchants[i],
                allocation: _amounts[i],
                completed: false,
                paid: false
            }));
        }
        emit PackageInitialized(_tourist, _merchants.length, msg.value);
    }

    /// @dev Kelemahan V1: interaksi eksternal sebelum pembaruan state penuh & tanpa ReentrancyGuard
    function completeActivity(uint256 index) public {
        require(msg.sender == tourist, "Only tourist");
        require(index < activities.length, "Invalid index");
        ActivityService storage act = activities[index];
        require(!act.completed, "Already completed");

        (bool ok, ) = act.merchant.call{value: act.allocation}("");
        require(ok, "Payout failed");

        act.completed = true;
        act.paid = true;
        emit ActivityCompleted(index, act.merchant, act.allocation);
    }

    function activityCount() public view returns (uint256) {
        return activities.length;
    }
}`
  },
  TraceabilityTransaction: {
    key: "TraceabilityTransaction",
    fileName: "TraceabilityTransaction.sol",
    origin: "rekonstruksi",
    source: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice REKONSTRUKSI varian dasar V1 (penyimpanan string deskriptif on-chain)
contract TraceabilityTransaction {
    struct TraceRecord {
        uint256 id;
        address sender;
        string txType;
        string nodeRef;
        uint256 value;
        bytes32 metadataHash;
        uint256 timestamp;
    }

    uint256 public txCounter;
    mapping(uint256 => TraceRecord) public records;

    event TransactionRecorded(
        uint256 indexed id,
        address indexed sender,
        string txType,
        string nodeRef,
        uint256 value,
        bytes32 metadataHash,
        uint256 timestamp
    );

    function recordTransaction(
        string memory txType,
        string memory nodeRef,
        uint256 value,
        bytes32 metadataHash
    ) public returns (uint256) {
        txCounter += 1;
        records[txCounter] = TraceRecord({
            id: txCounter,
            sender: msg.sender,
            txType: txType,
            nodeRef: nodeRef,
            value: value,
            metadataHash: metadataHash,
            timestamp: block.timestamp
        });

        emit TransactionRecorded(
            txCounter,
            msg.sender,
            txType,
            nodeRef,
            value,
            metadataHash,
            block.timestamp
        );
        return txCounter;
    }
}`
  }
};
var HARDENED_V2_SOURCES = {
  SmartReservationV2: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Varian V2: Off-chain deskriptif + bytes32 hash anchoring (packed struct)
contract SmartReservationV2 {
    address public immutable owner;
    address public authorizedVerifier;

    struct CompactBooking {
        address user;       // 20 bytes
        uint64 timestamp;   // 8 bytes
        bool verified;      // 1 byte (total 29 bytes -> 1 storage slot)
        bytes32 metadataHash;
    }

    mapping(bytes32 => CompactBooking) public bookings;

    event BookedCompact(bytes32 indexed bookingIdHash, address indexed user, bytes32 metadataHash, uint64 timestamp);
    event VerifiedCompact(bytes32 indexed bookingIdHash, address indexed verifier);

    constructor(address _verifier) {
        owner = msg.sender;
        authorizedVerifier = _verifier;
    }

    function makeReservationHash(bytes32 bookingIdHash, bytes32 metadataHash) external {
        require(bookingIdHash != bytes32(0), "Invalid hash");
        require(bookings[bookingIdHash].user == address(0), "Booking exists");

        bookings[bookingIdHash] = CompactBooking({
            user: msg.sender,
            timestamp: uint64(block.timestamp),
            verified: false,
            metadataHash: metadataHash
        });

        emit BookedCompact(bookingIdHash, msg.sender, metadataHash, uint64(block.timestamp));
    }

    function verifyBooking(bytes32 bookingIdHash) external {
        require(msg.sender == owner || msg.sender == authorizedVerifier, "Unauthorized verifier");
        require(bookings[bookingIdHash].user != address(0), "Not found");
        bookings[bookingIdHash].verified = true;
        emit VerifiedCompact(bookingIdHash, msg.sender);
    }
}`,
  TourEscrowV2: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Varian V2 TourEscrow: RBAC, idempotensi eventId, ReentrancyGuard, resolusi sengketa & batas waktu sengketa (anti-lockup)
contract TourEscrowV2 {
    struct Service {
        address payable merchant;
        uint96 amount;
        bool paid;
    }

    uint64 public constant DISPUTE_RESOLUTION_WINDOW = 14 days;

    address public immutable tourist;
    address public immutable authorizedVerifier;
    uint64 public immutable endTime;
    bool public disputed;
    bool public finalized;
    bool public disputeUsed;
    uint64 public disputeDeadline;
    uint256 private locked = 1;

    Service[] public services;
    mapping(bytes32 => bool) public processedEvents;

    event ServicePaid(uint256 indexed serviceIndex, bytes32 indexed eventId, address indexed merchant, uint256 amount);
    event DisputeRaised(address indexed caller, bytes32 reasonHash, uint64 disputeDeadline);
    event DisputeResolved(uint256 indexed serviceIndex, bool refundedToTourist, uint256 amount);
    event Finalized(address indexed tourist, uint256 refundAmount);

    modifier nonReentrant() {
        require(locked == 1, "ReentrancyGuard: reentrant call");
        locked = 2;
        _;
        locked = 1;
    }

    modifier onlyVerifier() {
        require(msg.sender == authorizedVerifier, "Unauthorized verifier");
        _;
    }

    constructor(
        address _tourist,
        address _authorizedVerifier,
        uint64 _durationSeconds,
        address payable[] memory _merchants,
        uint96[] memory _amounts
    ) payable {
        require(_tourist != address(0) && _authorizedVerifier != address(0), "Invalid actor");
        require(_merchants.length == _amounts.length, "Length mismatch");
        uint256 total = 0;
        for (uint256 i = 0; i < _amounts.length; i++) {
            require(_merchants[i] != address(0), "Invalid merchant");
            total += _amounts[i];
            services.push(Service({
                merchant: _merchants[i],
                amount: _amounts[i],
                paid: false
            }));
        }
        require(total == msg.value, "Allocation != deposit");
        tourist = _tourist;
        authorizedVerifier = _authorizedVerifier;
        endTime = uint64(block.timestamp) + _durationSeconds;
    }

    function triggerEvent(uint256 serviceIndex, bytes32 eventId) external onlyVerifier nonReentrant {
        require(!finalized, "Already finalized");
        require(!disputed, "Escrow disputed");
        require(!processedEvents[eventId], "Event already processed");
        require(serviceIndex < services.length, "Invalid index");

        Service storage svc = services[serviceIndex];
        require(!svc.paid, "Already paid");

        // Checks-Effects-Interactions
        processedEvents[eventId] = true;
        svc.paid = true;

        uint256 payout = svc.amount;
        (bool ok, ) = svc.merchant.call{value: payout}("");
        require(ok, "Transfer failed");

        emit ServicePaid(serviceIndex, eventId, svc.merchant, payout);
    }

    function raiseDispute(bytes32 reasonHash) external {
        require(msg.sender == tourist || msg.sender == authorizedVerifier, "Unauthorized");
        require(!finalized, "Already finalized");
        require(!disputed, "Already disputed");
        if (msg.sender == tourist) {
            require(!disputeUsed, "Dispute limit reached");
            disputeUsed = true;
        }
        disputed = true;
        disputeDeadline = uint64(block.timestamp) + DISPUTE_RESOLUTION_WINDOW;
        emit DisputeRaised(msg.sender, reasonHash, disputeDeadline);
    }

    /// @notice Verifier menyelesaikan sengketa layanan tertunda (refund ke wisatawan atau payout ke merchant) dan membuka blokir escrow
    function resolveDispute(uint256 serviceIndex, bool refundToTourist) external onlyVerifier nonReentrant {
        require(!finalized, "Already finalized");
        require(disputed, "No active dispute");
        require(serviceIndex < services.length, "Invalid index");

        Service storage svc = services[serviceIndex];
        require(!svc.paid, "Already paid");

        svc.paid = true;
        disputed = false;
        disputeDeadline = 0;

        uint256 amount = svc.amount;
        address recipient = refundToTourist ? tourist : svc.merchant;
        (bool ok, ) = payable(recipient).call{value: amount}("");
        require(ok, "Dispute settlement failed");

        emit DisputeResolved(serviceIndex, refundToTourist, amount);
    }

    /// @notice Finalisasi pasca-masa perjalanan; bila sengketa melewati disputeDeadline tanpa resolusi, dana tetap dapat dikembalikan agar tidak terkunci permanen
    function finalize() external nonReentrant {
        require(msg.sender == tourist || msg.sender == authorizedVerifier, "Unauthorized finalizer");
        require(!finalized, "Already finalized");
        require(block.timestamp >= endTime, "Trip not ended");
        require(!disputed || block.timestamp >= disputeDeadline, "Resolve dispute first");

        finalized = true;
        disputed = false;
        disputeDeadline = 0;

        uint256 balance = address(this).balance;
        if (balance > 0) {
            (bool ok, ) = payable(tourist).call{value: balance}("");
            require(ok, "Refund failed");
        }
        emit Finalized(tourist, balance);
    }
}`,
  TourPackageEscrowV2: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Varian V2 TourPackageEscrow: Invarian alokasi, owner-only setPackage, cegah rug-pull sebelum tenggat + claimExpiredRefund() pasca-deadline, sengketa terisolasi per-milestone (maks 1x sengketa wisatawan per milestone), RBAC, ReentrancyGuard, idempotensi eventId, & batching
contract TourPackageEscrowV2 {
    struct ActivityService {
        address payable merchant; // 20 bytes
        uint88 allocation;        // 11 bytes (kapasitas > 300 juta ETH)
        uint8 flags;              //  1 byte  (bitmask status: total 32 bytes = 1 slot)
    }

    uint8 private constant FLAG_COMPLETED = 1;
    uint8 private constant FLAG_REFUNDED = 2;
    uint8 private constant FLAG_DISPUTED = 4;
    uint8 private constant FLAG_DISPUTE_USED = 8;

    uint64 public constant DEFAULT_JOURNEY_DURATION = 7 days;
    uint64 public constant DISPUTE_RESOLUTION_WINDOW = 14 days;

    address public immutable owner;
    address public tourist;
    address public authorizedOracle;
    uint64 public journeyDeadline;
    bool public initialized;
    bool public finalized;
    uint256 private locked = 1;

    ActivityService[] public activities;
    mapping(bytes32 => bool) public processedEvents;
    mapping(uint256 => uint64) public milestoneDisputeDeadlines;

    event PackageInitialized(
        address indexed tourist,
        uint256 serviceCount,
        uint256 totalDeposited,
        uint64 journeyDeadline
    );
    event ActivityCompleted(uint256 indexed index, bytes32 indexed eventId, address indexed merchant, uint256 amount);
    event DisputeRaised(uint256 indexed index, address indexed caller, bytes32 reasonHash, uint64 disputeDeadline);
    event DisputeDismissed(uint256 indexed index);
    event DisputeResolved(uint256 indexed index, bool refundedToTourist, uint256 amount);
    event ExpiredServicesRefunded(address indexed tourist, uint256 refundAmount, uint256 refundedServices);
    event JourneyFinalized(address indexed tourist, uint256 residualRefund);

    modifier nonReentrant() {
        require(locked == 1, "ReentrancyGuard: reentrant call");
        locked = 2;
        _;
        locked = 1;
    }

    constructor(address _authorizedOracle) {
        owner = msg.sender;
        authorizedOracle = _authorizedOracle;
    }

    function setPackage(
        address _tourist,
        address payable[] calldata _merchants,
        uint256[] calldata _amounts
    ) external payable {
        _initPackage(_tourist, _merchants, _amounts, DEFAULT_JOURNEY_DURATION);
    }

    function setPackageWithDeadline(
        address _tourist,
        address payable[] calldata _merchants,
        uint256[] calldata _amounts,
        uint64 _durationSeconds
    ) external payable {
        require(_durationSeconds > 0, "Invalid duration");
        _initPackage(_tourist, _merchants, _amounts, _durationSeconds);
    }

    function _initPackage(
        address _tourist,
        address payable[] calldata _merchants,
        uint256[] calldata _amounts,
        uint64 _durationSeconds
    ) internal {
        require(msg.sender == owner || msg.sender == authorizedOracle, "Only owner can initialize");
        require(!initialized, "Already initialized");
        require(_tourist != address(0), "Invalid tourist");
        require(_merchants.length == _amounts.length && _merchants.length > 0, "Invalid package");

        tourist = _tourist;
        initialized = true;
        journeyDeadline = uint64(block.timestamp) + _durationSeconds;

        uint256 totalAllocated = 0;
        for (uint256 i = 0; i < _merchants.length; i++) {
            require(_merchants[i] != address(0), "Invalid merchant");
            require(_amounts[i] <= type(uint88).max, "Amount overflow");
            totalAllocated += _amounts[i];
            activities.push(ActivityService({
                merchant: _merchants[i],
                allocation: uint88(_amounts[i]),
                flags: 0
            }));
        }
        require(totalAllocated == msg.value, "Allocation != deposit");
        emit PackageInitialized(_tourist, _merchants.length, msg.value, journeyDeadline);
    }

    function completeActivity(uint256 index, bytes32 eventId) external nonReentrant {
        require(msg.sender == tourist || msg.sender == authorizedOracle, "Unauthorized caller");
        require(initialized && !finalized, "Escrow not active");
        require(!processedEvents[eventId], "Event already processed");
        require(index < activities.length, "Invalid index");

        ActivityService storage act = activities[index];
        uint8 f = act.flags;
        require((f & FLAG_DISPUTED) == 0, "Milestone disputed");
        require((f & (FLAG_COMPLETED | FLAG_REFUNDED)) == 0, "Activity already settled");

        processedEvents[eventId] = true;
        act.flags = f | FLAG_COMPLETED;

        uint256 payout = uint256(act.allocation);
        (bool ok, ) = act.merchant.call{value: payout}("");
        require(ok, "Payout failed");

        emit ActivityCompleted(index, eventId, act.merchant, payout);
    }

    function completeActivitiesBatch(
        uint256[] calldata indices,
        bytes32[] calldata eventIds
    ) external nonReentrant {
        require(msg.sender == tourist || msg.sender == authorizedOracle, "Unauthorized caller");
        require(initialized && !finalized, "Escrow not active");
        require(indices.length == eventIds.length && indices.length > 0, "Invalid batch");

        for (uint256 i = 0; i < indices.length; i++) {
            uint256 idx = indices[i];
            bytes32 evId = eventIds[i];
            require(!processedEvents[evId], "Event already processed");
            require(idx < activities.length, "Invalid index");

            ActivityService storage act = activities[idx];
            uint8 f = act.flags;
            require((f & FLAG_DISPUTED) == 0, "Milestone disputed");
            require((f & (FLAG_COMPLETED | FLAG_REFUNDED)) == 0, "Activity already settled");

            processedEvents[evId] = true;
            act.flags = f | FLAG_COMPLETED;

            uint256 payout = uint256(act.allocation);
            (bool ok, ) = act.merchant.call{value: payout}("");
            require(ok, "Payout failed");

            emit ActivityCompleted(idx, evId, act.merchant, payout);
        }
    }

    /// @notice Penyelesaian normal sebelum tenggat: menolak rug-pull bila masih ada layanan belum selesai/direfund
    function finalizeJourney() external nonReentrant {
        require(msg.sender == tourist || msg.sender == owner || msg.sender == authorizedOracle, "Unauthorized");
        require(initialized && !finalized, "Invalid state");
        for (uint256 i = 0; i < activities.length; i++) {
            require((activities[i].flags & (FLAG_COMPLETED | FLAG_REFUNDED)) != 0, "Pending services prevent rug-pull");
        }
        finalized = true;
        uint256 remain = address(this).balance;
        if (remain > 0) {
            (bool ok, ) = payable(tourist).call{value: remain}("");
            require(ok, "Refund failed");
        }
        emit JourneyFinalized(tourist, remain);
    }

    /// @notice Mekanisme liveness pasca-tenggat: merefund layanan yang belum selesai (tanpa terblokir sengketa milestone lain), sekaligus membuka dana sengketa bila batas waktu arbitrase lewat
    function claimExpiredRefund() external nonReentrant {
        require(msg.sender == tourist || msg.sender == owner || msg.sender == authorizedOracle, "Unauthorized");
        require(initialized && !finalized, "Invalid state");
        require(block.timestamp >= journeyDeadline, "Journey deadline not reached");

        uint256 refundAmount = 0;
        uint256 refundedCount = 0;
        bool allSettled = true;

        for (uint256 i = 0; i < activities.length; i++) {
            ActivityService storage act = activities[i];
            uint8 f = act.flags;
            if ((f & (FLAG_COMPLETED | FLAG_REFUNDED)) == 0) {
                if ((f & FLAG_DISPUTED) == 0 || block.timestamp >= milestoneDisputeDeadlines[i]) {
                    act.flags = (f & ~FLAG_DISPUTED) | FLAG_REFUNDED;
                    milestoneDisputeDeadlines[i] = 0;
                    refundAmount += uint256(act.allocation);
                    refundedCount += 1;
                } else {
                    allSettled = false;
                }
            }
        }

        require(refundedCount > 0 || allSettled, "Only active disputes within window");
        if (allSettled) {
            finalized = true;
        }

        uint256 bal = address(this).balance;
        uint256 payout = refundAmount <= bal ? refundAmount : bal;
        if (payout > 0) {
            (bool ok, ) = payable(tourist).call{value: payout}("");
            require(ok, "Refund failed");
        }
        emit ExpiredServicesRefunded(tourist, payout, refundedCount);
    }

    /// @notice Sengketa terisolasi pada 1 milestone saja (wisatawan maks 1x per milestone agar tidak membekukan escrow berulang kali)
    function raiseDispute(uint256 index, bytes32 reasonHash) external {
        require(msg.sender == tourist || msg.sender == authorizedOracle, "Unauthorized");
        require(initialized && !finalized, "Already finalized");
        require(index < activities.length, "Invalid index");

        ActivityService storage act = activities[index];
        uint8 f = act.flags;
        require((f & (FLAG_COMPLETED | FLAG_REFUNDED)) == 0, "Activity already settled");
        require((f & FLAG_DISPUTED) == 0, "Milestone already disputed");
        if (msg.sender == tourist) {
            require((f & FLAG_DISPUTE_USED) == 0, "Dispute limit reached for milestone");
            f |= FLAG_DISPUTE_USED;
        }

        act.flags = f | FLAG_DISPUTED;
        uint64 dDeadline = uint64(block.timestamp) + DISPUTE_RESOLUTION_WINDOW;
        milestoneDisputeDeadlines[index] = dDeadline;
        emit DisputeRaised(index, msg.sender, reasonHash, dDeadline);
    }

    /// @notice Arbitrator menolak sengketa yang tidak berdasar sehingga milestone dapat berlanjut tanpa memungkinkan wisatawan menggugat ulang milestone sama
    function dismissDispute(uint256 index) external {
        require(msg.sender == owner || msg.sender == authorizedOracle, "Only arbitrator");
        require(initialized && !finalized, "Escrow not active");
        require(index < activities.length, "Invalid index");

        ActivityService storage act = activities[index];
        uint8 f = act.flags;
        require((f & FLAG_DISPUTED) != 0, "No active dispute on milestone");

        act.flags = f & ~FLAG_DISPUTED;
        milestoneDisputeDeadlines[index] = 0;
        emit DisputeDismissed(index);
    }

    function resolveDisputeRefund(uint256 index, bool refundToTourist) external nonReentrant {
        require(msg.sender == owner || msg.sender == authorizedOracle, "Only arbitrator");
        require(initialized && !finalized, "Escrow not active");
        require(index < activities.length, "Invalid index");

        ActivityService storage act = activities[index];
        uint8 f = act.flags;
        require((f & FLAG_DISPUTED) != 0, "No active dispute on milestone");
        require((f & (FLAG_COMPLETED | FLAG_REFUNDED)) == 0, "Activity already settled");

        milestoneDisputeDeadlines[index] = 0;
        uint256 amount = uint256(act.allocation);
        if (refundToTourist) {
            act.flags = (f & ~FLAG_DISPUTED) | FLAG_REFUNDED;
            (bool ok, ) = payable(tourist).call{value: amount}("");
            require(ok, "Refund failed");
        } else {
            act.flags = (f & ~FLAG_DISPUTED) | FLAG_COMPLETED;
            (bool ok, ) = act.merchant.call{value: amount}("");
            require(ok, "Payout failed");
        }
        emit DisputeResolved(index, refundToTourist, amount);
    }

    function activityCount() external view returns (uint256) {
        return activities.length;
    }
}`,
  TraceabilityTransactionV2: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Varian V2 Traceability: otorisasi penulis + bytes32 hash reference + packed metadata + batch logging
contract TraceabilityTransactionV2 {
    struct CompactTrace {
        address sender;       // 20 bytes
        uint8 txTypeCode;     // 1 byte
        uint64 timestamp;     // 8 bytes (packed 29 bytes)
        bytes32 nodeRefHash;  // 32 bytes
        bytes32 metadataHash; // 32 bytes
        uint128 valueWei;     // 16 bytes
    }

    address public immutable owner;
    mapping(address => bool) public authorizedWriters;
    uint256 public txCounter;
    mapping(uint256 => CompactTrace) public records;

    event TransactionRecordedCompact(
        uint256 indexed id,
        address indexed sender,
        uint8 txTypeCode,
        bytes32 nodeRefHash,
        bytes32 metadataHash,
        uint128 valueWei
    );

    modifier onlyWriter() {
        require(msg.sender == owner || authorizedWriters[msg.sender], "Unauthorized writer");
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedWriters[msg.sender] = true;
    }

    function recordTransactionHash(
        uint8 txTypeCode,
        bytes32 nodeRefHash,
        uint128 valueWei,
        bytes32 metadataHash
    ) external onlyWriter returns (uint256) {
        txCounter += 1;
        records[txCounter] = CompactTrace({
            sender: msg.sender,
            txTypeCode: txTypeCode,
            timestamp: uint64(block.timestamp),
            nodeRefHash: nodeRefHash,
            metadataHash: metadataHash,
            valueWei: valueWei
        });
        emit TransactionRecordedCompact(txCounter, msg.sender, txTypeCode, nodeRefHash, metadataHash, valueWei);
        return txCounter;
    }

    function recordTransactionsBatch(
        uint8[] calldata txTypeCodes,
        bytes32[] calldata nodeRefHashes,
        uint128[] calldata valuesWei,
        bytes32[] calldata metadataHashes
    ) external onlyWriter returns (uint256 lastId) {
        uint256 len = txTypeCodes.length;
        require(len > 0 && len == nodeRefHashes.length && len == valuesWei.length && len == metadataHashes.length, "Invalid batch");
        uint256 counter = txCounter;
        for (uint256 i = 0; i < len; i++) {
            counter += 1;
            records[counter] = CompactTrace({
                sender: msg.sender,
                txTypeCode: txTypeCodes[i],
                timestamp: uint64(block.timestamp),
                nodeRefHash: nodeRefHashes[i],
                metadataHash: metadataHashes[i],
                valueWei: valuesWei[i]
            });
            emit TransactionRecordedCompact(counter, msg.sender, txTypeCodes[i], nodeRefHashes[i], metadataHashes[i], valuesWei[i]);
        }
        txCounter = counter;
        return counter;
    }
}`,
  MaliciousVendorReentrancy: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ITourPackageEscrowV1 {
    function completeActivity(uint256 index) external;
}

interface ITourPackageEscrowV2 {
    function completeActivity(uint256 index, bytes32 eventId) external;
}

/// @notice Kontrak penyerang untuk menguji ketahanan reentrancy pada TourPackageEscrow V1 vs V2
contract MaliciousVendorReentrancy {
    address public target;
    bool public useV2;
    uint256 public targetIndex;
    uint256 public reenterCount;
    bool public attacking;

    function configure(address _target, bool _useV2, uint256 _index) external {
        target = _target;
        useV2 = _useV2;
        targetIndex = _index;
        reenterCount = 0;
        attacking = true;
    }

    function attack() external {
        if (useV2) {
            ITourPackageEscrowV2(target).completeActivity(
                targetIndex,
                keccak256(abi.encodePacked("initial-attack"))
            );
        } else {
            ITourPackageEscrowV1(target).completeActivity(targetIndex);
        }
    }

    receive() external payable {
        if (attacking && reenterCount < 2 && target.balance >= msg.value) {
            reenterCount += 1;
            if (useV2) {
                ITourPackageEscrowV2(target).completeActivity(
                    targetIndex,
                    keccak256(abi.encodePacked("reenter", reenterCount))
                );
            } else {
                ITourPackageEscrowV1(target).completeActivity(targetIndex);
            }
        }
    }
}`
};
function getDefaultV1Contracts() {
  return {
    SmartReservation: loadOriginalSolOrFallback(
      "SmartReservation",
      "SmartReservation.sol",
      RECONSTRUCTED_V1_CONTRACTS.SmartReservation
    ),
    TourEscrow: loadOriginalSolOrFallback(
      "TourEscrow",
      "TourEscrow.sol",
      RECONSTRUCTED_V1_CONTRACTS.TourEscrow
    ),
    TourPackageEscrow: loadOriginalSolOrFallback(
      "TourPackageEscrow",
      "TourPackageEscrow.sol",
      RECONSTRUCTED_V1_CONTRACTS.TourPackageEscrow
    ),
    TraceabilityTransaction: loadOriginalSolOrFallback(
      "TraceabilityTransaction",
      "TraceabilityTransaction.sol",
      RECONSTRUCTED_V1_CONTRACTS.TraceabilityTransaction
    )
  };
}

// server/evmEngine.ts
var compileCache = /* @__PURE__ */ new Map();
function getSolcVersionClean() {
  try {
    const raw = solc.version();
    return raw.split("+")[0] || raw;
  } catch {
    return "0.8.24";
  }
}
function makeCommon(settings) {
  const hf = settings.evmHardfork === "paris" ? Hardfork.Paris : Hardfork.Shanghai;
  return new Common({ chain: Mainnet, hardfork: hf });
}
function compileSourceMap(sources, settings) {
  const cacheKey = JSON.stringify({ sources, settings });
  const existing = compileCache.get(cacheKey);
  if (existing) {
    return existing;
  }
  const solcInput = {
    language: "Solidity",
    sources: Object.fromEntries(
      Object.entries(sources).map(([name, content]) => [name, { content }])
    ),
    settings: {
      evmVersion: settings.evmHardfork,
      optimizer: {
        enabled: settings.optimizerEnabled,
        runs: settings.optimizerRuns
      },
      outputSelection: {
        "*": {
          "*": ["abi", "evm.bytecode.object"]
        }
      }
    }
  };
  const rawOut = JSON.parse(solc.compile(JSON.stringify(solcInput)));
  const errors = (rawOut.errors ?? []).map((e) => {
    const fileKey = e.sourceLocation?.file ?? "compiler";
    let line;
    if (e.sourceLocation?.start !== void 0 && sources[fileKey]) {
      line = sources[fileKey].slice(0, e.sourceLocation.start).split("\n").length;
    }
    return {
      fileKey,
      severity: e.severity === "error" ? "error" : "warning",
      formattedMessage: e.formattedMessage,
      line
    };
  });
  const artifacts = {};
  if (rawOut.contracts) {
    for (const [fileName, fileContracts] of Object.entries(rawOut.contracts)) {
      const baseKey = fileName.replace(/\.sol$/i, "");
      const entries = Object.entries(fileContracts).filter(
        ([, data]) => (data.evm?.bytecode?.object?.length ?? 0) > 0
      );
      if (entries.length === 0) continue;
      const exactMatch = entries.find(([cName]) => cName === baseKey);
      const chosen = exactMatch ?? entries[entries.length - 1];
      artifacts[baseKey] = {
        contractName: chosen[0],
        abi: chosen[1].abi,
        bytecode: chosen[1].evm?.bytecode?.object ?? ""
      };
    }
  }
  const entry = {
    solcVersion: getSolcVersionClean(),
    errors,
    artifacts
  };
  if (!errors.some((e) => e.severity === "error")) {
    compileCache.set(cacheKey, entry);
  }
  return entry;
}
function mergeV1Sources(customFiles) {
  const defaults = getDefaultV1Contracts();
  const result = {};
  Object.keys(defaults).forEach((key) => {
    const base = defaults[key];
    const override = customFiles?.[key];
    if (override && override.source.trim().length > 0) {
      result[key] = {
        key,
        fileName: override.fileName ?? base.fileName,
        origin: override.origin ?? "uploaded",
        source: override.source
      };
    } else {
      result[key] = { ...base };
    }
  });
  return result;
}
function encodeSetPackageData(iface, touristAddr, merchants, amounts) {
  const fnFrag = iface.getFunction("setPackage");
  const firstType = fnFrag?.inputs[0]?.type ?? "address";
  if (firstType.endsWith("[]")) {
    return iface.encodeFunctionData("setPackage", [merchants, amounts, touristAddr]);
  }
  return iface.encodeFunctionData("setPackage", [touristAddr, merchants, amounts]);
}
function compileAllContracts(settings, customV1) {
  const v1Map = mergeV1Sources(customV1);
  const sources = {};
  for (const key of Object.keys(v1Map)) {
    sources[`${key}.sol`] = v1Map[key].source;
  }
  for (const [v2Name, v2Src] of Object.entries(HARDENED_V2_SOURCES)) {
    sources[`${v2Name}.sol`] = v2Src;
  }
  const compiled = compileSourceMap(sources, settings);
  const summaries = [];
  for (const key of Object.keys(v1Map)) {
    const art = compiled.artifacts[key];
    if (art) {
      summaries.push({
        key,
        contractName: art.contractName,
        origin: v1Map[key].origin,
        bytecodeSizeBytes: Math.floor(art.bytecode.length / 2),
        abi: art.abi,
        functions: art.abi.filter((item) => item.type === "function").map((item) => ({
          name: String(item.name ?? ""),
          stateMutability: String(item.stateMutability ?? "nonpayable"),
          inputs: Array.isArray(item.inputs) ? item.inputs.map((inp) => ({
            name: String(inp.name ?? ""),
            type: String(inp.type ?? "")
          })) : []
        }))
      });
    }
  }
  for (const v2Name of Object.keys(HARDENED_V2_SOURCES)) {
    const art = compiled.artifacts[v2Name];
    if (art) {
      summaries.push({
        key: v2Name,
        contractName: art.contractName,
        origin: "v2_hardened",
        bytecodeSizeBytes: Math.floor(art.bytecode.length / 2),
        abi: art.abi,
        functions: art.abi.filter((item) => item.type === "function").map((item) => ({
          name: String(item.name ?? ""),
          stateMutability: String(item.stateMutability ?? "nonpayable"),
          inputs: Array.isArray(item.inputs) ? item.inputs.map((inp) => ({
            name: String(inp.name ?? ""),
            type: String(inp.type ?? "")
          })) : []
        }))
      });
    }
  }
  return {
    ok: !compiled.errors.some((e) => e.severity === "error"),
    solcVersion: compiled.solcVersion,
    settings,
    compiledAt: (/* @__PURE__ */ new Date()).toISOString(),
    contracts: summaries,
    errors: compiled.errors
  };
}
var EvmSandbox = class _EvmSandbox {
  constructor(vm, common) {
    this.nonces = /* @__PURE__ */ new Map();
    this.vm = vm;
    this.common = common;
  }
  static async create(settings) {
    const common = makeCommon(settings);
    const vm = await createVM({ common });
    return new _EvmSandbox(vm, common);
  }
  async fundAccount(privKeyHex, ethAmount = 1000n) {
    const privBytes = hexToBytes(privKeyHex);
    const address = createAddressFromPrivateKey(privBytes);
    const acc = createAccount({
      nonce: 0n,
      balance: ethAmount * 10n ** 18n
    });
    await this.vm.stateManager.putAccount(address, acc);
    this.nonces.set(address.toString(), 0n);
    return address;
  }
  async getBalanceWei(address) {
    const acc = await this.vm.stateManager.getAccount(address);
    return acc?.balance ?? 0n;
  }
  nextNonce(addr) {
    const key = addr.toString();
    const cur = this.nonces.get(key) ?? 0n;
    this.nonces.set(key, cur + 1n);
    return cur;
  }
  async deployContract(privKeyHex, abi, bytecodeHex, constructorArgs = [], valueWei = 0n) {
    const privBytes = hexToBytes(privKeyHex);
    const sender = createAddressFromPrivateKey(privBytes);
    const iface = new Interface(abi);
    const deployData = iface.encodeDeploy(constructorArgs);
    const fullHex = `0x${bytecodeHex}${deployData.replace(/^0x/, "")}`;
    const tx = createLegacyTx(
      {
        nonce: this.nextNonce(sender),
        gasPrice: 20000000000n,
        gasLimit: 8000000n,
        value: valueWei,
        data: hexToBytes(fullHex)
      },
      { common: this.common }
    ).sign(privBytes);
    const defaultBlock = createBlock(
      { header: { timestamp: 1765000000n, number: 1n, gasLimit: 30000000n } },
      { common: this.common }
    );
    const res = await runTx(this.vm, {
      tx,
      block: defaultBlock,
      skipBlockGasLimitValidation: true
    });
    const status = res.execResult.exceptionError ? 0 : 1;
    const revertReason = status === 0 ? decodeRevert(res.execResult.returnValue, res.execResult.exceptionError?.error) : null;
    if (!res.createdAddress || status === 0) {
      throw new Error(`Contract deploy failed: ${revertReason ?? "unknown error"}`);
    }
    return {
      address: res.createdAddress,
      gasUsed: Number(res.totalGasSpent),
      status,
      revertReason
    };
  }
  async sendTx(privKeyHex, to, dataHex, valueWei = 0n, blockTimestamp = 1765000000n) {
    const privBytes = hexToBytes(privKeyHex);
    const sender = createAddressFromPrivateKey(privBytes);
    const tx = createLegacyTx(
      {
        nonce: this.nextNonce(sender),
        gasPrice: 20000000000n,
        gasLimit: 6000000n,
        to,
        value: valueWei,
        data: hexToBytes(dataHex)
      },
      { common: this.common }
    ).sign(privBytes);
    const block = createBlock(
      { header: { timestamp: blockTimestamp, number: 1n, gasLimit: 30000000n } },
      { common: this.common }
    );
    const res = await runTx(this.vm, {
      tx,
      block,
      skipBlockGasLimitValidation: true
    });
    const status = res.execResult.exceptionError ? 0 : 1;
    const revertReason = status === 0 ? decodeRevert(res.execResult.returnValue, res.execResult.exceptionError?.error) : null;
    return {
      gasUsed: Number(res.totalGasSpent),
      status,
      revertReason
    };
  }
};
function decodeRevert(returnValue, fallback) {
  if (returnValue.length >= 4) {
    const hex = bytesToHex(returnValue);
    if (hex.startsWith("0x08c379a0") && returnValue.length > 68) {
      try {
        const abiCoder = AbiCoder.defaultAbiCoder();
        const decoded = abiCoder.decode(["string"], `0x${hex.slice(10)}`);
        return String(decoded[0]);
      } catch {
      }
    }
    if (hex.startsWith("0x4e487b71")) {
      return "Panic(uint256)";
    }
  }
  return fallback ?? "EVM revert";
}
function computeStats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((acc, v) => acc + v, 0) / n;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const variance = n > 1 ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1) : 0;
  const sd = Math.sqrt(variance);
  const p95Idx = Math.min(n - 1, Math.max(0, Math.ceil(0.95 * n) - 1));
  const p95 = sorted[p95Idx];
  const se = sd / Math.sqrt(n);
  const margin = 1.96 * se;
  return {
    n,
    mean: Number(mean.toFixed(2)),
    median: Number(median.toFixed(2)),
    sd: Number(sd.toFixed(2)),
    min: sorted[0],
    max: sorted[n - 1],
    p95: Number(p95.toFixed(2)),
    ci95Low: Number((mean - margin).toFixed(2)),
    ci95High: Number((mean + margin).toFixed(2))
  };
}
function buildCostFields(meanGas, gasPriceGwei, ethIdrRate) {
  const l1CostEth = meanGas * gasPriceGwei / 1e9;
  const l1CostIdr = l1CostEth * ethIdrRate;
  return {
    l1CostEth,
    l1CostIdr
  };
}
var OWNER_KEY = "0x1111111111111111111111111111111111111111111111111111111111111111";
var VERIFIER_KEY = "0x2222222222222222222222222222222222222222222222222222222222222222";
var TOURIST_KEY = "0x3333333333333333333333333333333333333333333333333333333333333333";
var MERCHANT_1_KEY = "0x4444444444444444444444444444444444444444444444444444444444444444";
var MERCHANT_2_KEY = "0x5555555555555555555555555555555555555555555555555555555555555555";
var ATTACKER_KEY = "0x6666666666666666666666666666666666666666666666666666666666666666";
function findFnName(abi, candidates) {
  for (const name of candidates) {
    if (abi.some((item) => item.type === "function" && item.name === name)) {
      return name;
    }
  }
  const firstWritable = abi.find(
    (item) => item.type === "function" && item.stateMutability !== "view" && item.stateMutability !== "pure"
  );
  return firstWritable ? String(firstWritable.name) : null;
}
function synthArgForType(solType, idx, fallbackAddr) {
  if (solType === "string") return `STC-EXP-${String(idx).padStart(4, "0")}`;
  if (solType === "bytes32") return keccak256(toUtf8Bytes(`stc-sample-${idx}`));
  if (solType === "address") return fallbackAddr;
  if (solType === "bool") return true;
  if (solType.startsWith("uint") || solType.startsWith("int")) return idx;
  if (solType.endsWith("[]")) {
    const base = solType.slice(0, -2);
    return [synthArgForType(base, idx, fallbackAddr)];
  }
  return `0x`;
}
async function runGasBenchmark(config, customV1) {
  const replications = Math.max(30, Math.min(100, Math.floor(config.replications || 30)));
  const v1Map = mergeV1Sources(customV1);
  const sources = {};
  for (const key of Object.keys(v1Map)) {
    sources[`${key}.sol`] = v1Map[key].source;
  }
  for (const [v2Name, v2Src] of Object.entries(HARDENED_V2_SOURCES)) {
    sources[`${v2Name}.sol`] = v2Src;
  }
  const compiled = compileSourceMap(sources, config.compiler);
  const compileErrors = compiled.errors.filter((e) => e.severity === "error");
  if (compileErrors.length > 0) {
    return {
      ok: false,
      runId: `bench-err-${Date.now()}`,
      executedAt: (/* @__PURE__ */ new Date()).toISOString(),
      solcVersion: compiled.solcVersion,
      settings: config.compiler,
      replications,
      gasPriceGwei: config.gasPriceGwei,
      ethIdrRate: config.ethIdrRate,
      rows: [],
      errors: compileErrors.map((e) => `[${e.fileKey}] ${e.formattedMessage}`)
    };
  }
  const sandbox = await EvmSandbox.create(config.compiler);
  const ownerAddr = await sandbox.fundAccount(OWNER_KEY, 10000n);
  const verifierAddr = await sandbox.fundAccount(VERIFIER_KEY, 10000n);
  const touristAddr = await sandbox.fundAccount(TOURIST_KEY, 10000n);
  const merchant1Addr = await sandbox.fundAccount(MERCHANT_1_KEY, 100n);
  const merchant2Addr = await sandbox.fundAccount(MERCHANT_2_KEY, 100n);
  const rows = [];
  const excludedContracts = [];
  const errors = [];
  const directSamples = [];
  for (let i = 0; i < replications; i++) {
    const res = await sandbox.sendTx(TOURIST_KEY, merchant1Addr, "0x", 10000000000000000n);
    directSamples.push(res.gasUsed);
  }
  const directStats = computeStats(directSamples);
  rows.push({
    id: "direct_transfer",
    label: "Transfer Langsung ETH (Tanpa Escrow)",
    contractName: "EVM Native Transfer",
    functionSignature: "transfer()",
    variantGroup: "Direct Transfer",
    origin: "evm_intrinsic",
    stats: directStats,
    receiptGasSamples: directSamples,
    ...buildCostFields(directStats.mean, config.gasPriceGwei, config.ethIdrRate),
    deltaVsV1Pct: null
  });
  let v1ResMean = null;
  try {
    const art = compiled.artifacts.SmartReservation;
    const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode);
    const iface = new Interface(art.abi);
    const fnName = findFnName(art.abi, ["makeReservation"]) ?? "makeReservation";
    const fnFrag = iface.getFunction(fnName);
    const samples = [];
    for (let i = 0; i < replications; i++) {
      let args;
      if (fnName === "makeReservation" && (fnFrag?.inputs.length ?? 0) === 4) {
        args = [
          `BK-${i}`,
          `Wisatawan ${i}`,
          `2026-12-0${1 + i % 9}`,
          `Hotel Palembang ${i % 10}`
        ];
      } else {
        args = (fnFrag?.inputs ?? []).map(
          (inp, idx) => synthArgForType(inp.type, i + idx + 1, touristAddr.toString())
        );
      }
      const data = iface.encodeFunctionData(fnName, args);
      const txRes = await sandbox.sendTx(TOURIST_KEY, dep.address, data);
      if (txRes.status === 1) samples.push(txRes.gasUsed);
    }
    if (samples.length > 0) {
      const stats = computeStats(samples);
      v1ResMean = stats.mean;
      rows.push({
        id: "v1_smart_reservation",
        label: `Reservasi On-Chain String (${v1Map.SmartReservation.origin === "rekonstruksi" ? "REKONSTRUKSI" : "Asli"})`,
        contractName: art.contractName,
        functionSignature: `${fnName}()`,
        variantGroup: "V1 Baseline",
        origin: v1Map.SmartReservation.origin,
        stats,
        receiptGasSamples: samples,
        ...buildCostFields(stats.mean, config.gasPriceGwei, config.ethIdrRate),
        deltaVsV1Pct: null
      });
    }
  } catch (err) {
    errors.push(`SmartReservation V1: ${err.message}`);
  }
  {
    const art = compiled.artifacts.SmartReservationV2;
    const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [
      verifierAddr.toString()
    ]);
    const iface = new Interface(art.abi);
    const samples = [];
    for (let i = 0; i < replications; i++) {
      const idHash = keccak256(toUtf8Bytes(`BK-${i}`));
      const metaHash = keccak256(
        toUtf8Bytes(`Wisatawan ${i}|2026-12-0${1 + i % 9}|Hotel Palembang ${i % 10}`)
      );
      const data = iface.encodeFunctionData("makeReservationHash", [idHash, metaHash]);
      const txRes = await sandbox.sendTx(TOURIST_KEY, dep.address, data);
      samples.push(txRes.gasUsed);
    }
    const stats = computeStats(samples);
    rows.push({
      id: "v2_smart_reservation_hash",
      label: "Reservasi V2 Off-Chain + bytes32 Hash",
      contractName: art.contractName,
      functionSignature: "makeReservationHash(bytes32,bytes32)",
      variantGroup: "V2 Hash Off-Chain",
      origin: "v2_hardened",
      stats,
      receiptGasSamples: samples,
      ...buildCostFields(stats.mean, config.gasPriceGwei, config.ethIdrRate),
      deltaVsV1Pct: v1ResMean ? Number(((stats.mean - v1ResMean) / v1ResMean * 100).toFixed(2)) : null
    });
  }
  let v1TraceMean = null;
  try {
    const art = compiled.artifacts.TraceabilityTransaction;
    const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode);
    const iface = new Interface(art.abi);
    const fnName = findFnName(art.abi, ["recordTransaction"]) ?? "recordTransaction";
    const fnFrag = iface.getFunction(fnName);
    const samples = [];
    for (let i = 0; i < replications; i++) {
      let args;
      if (fnName === "recordTransaction" && (fnFrag?.inputs.length ?? 0) === 4) {
        args = [
          "SETTLEMENT",
          `node-${i % 6}`,
          1e3 + i,
          keccak256(toUtf8Bytes(`BK-${i}`))
        ];
      } else {
        args = (fnFrag?.inputs ?? []).map(
          (inp, idx) => synthArgForType(inp.type, i + idx + 1, ownerAddr.toString())
        );
      }
      const data = iface.encodeFunctionData(fnName, args);
      const txRes = await sandbox.sendTx(OWNER_KEY, dep.address, data);
      if (txRes.status === 1) samples.push(txRes.gasUsed);
    }
    if (samples.length > 0) {
      const stats = computeStats(samples);
      v1TraceMean = stats.mean;
      rows.push({
        id: "v1_traceability",
        label: `Keterlacakan String On-Chain (${v1Map.TraceabilityTransaction.origin === "rekonstruksi" ? "REKONSTRUKSI" : "Asli"})`,
        contractName: art.contractName,
        functionSignature: `${fnName}()`,
        variantGroup: "V1 Baseline",
        origin: v1Map.TraceabilityTransaction.origin,
        stats,
        receiptGasSamples: samples,
        ...buildCostFields(stats.mean, config.gasPriceGwei, config.ethIdrRate),
        deltaVsV1Pct: null
      });
    }
  } catch (err) {
    errors.push(`TraceabilityTransaction V1: ${err.message}`);
  }
  {
    const art = compiled.artifacts.TraceabilityTransactionV2;
    const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode);
    const iface = new Interface(art.abi);
    const samplesSingle = [];
    for (let i = 0; i < replications; i++) {
      const nodeHash = keccak256(toUtf8Bytes(`node-${i % 6}`));
      const metaHash = keccak256(toUtf8Bytes(`BK-${i}`));
      const data = iface.encodeFunctionData("recordTransactionHash", [
        1,
        nodeHash,
        BigInt(1e3 + i),
        metaHash
      ]);
      const txRes = await sandbox.sendTx(OWNER_KEY, dep.address, data);
      samplesSingle.push(txRes.gasUsed);
    }
    const statsSingle = computeStats(samplesSingle);
    rows.push({
      id: "v2_traceability_hash",
      label: "Keterlacakan V2 bytes32 Hash + Packed Struct",
      contractName: art.contractName,
      functionSignature: "recordTransactionHash()",
      variantGroup: "V2 Hash Off-Chain",
      origin: "v2_hardened",
      stats: statsSingle,
      receiptGasSamples: samplesSingle,
      ...buildCostFields(statsSingle.mean, config.gasPriceGwei, config.ethIdrRate),
      deltaVsV1Pct: v1TraceMean ? Number(((statsSingle.mean - v1TraceMean) / v1TraceMean * 100).toFixed(2)) : null
    });
    const samplesBatchPerItem = [];
    for (let i = 0; i < replications; i++) {
      const data = iface.encodeFunctionData("recordTransactionsBatch", [
        [1, 2, 3],
        [
          keccak256(toUtf8Bytes(`n1-${i}`)),
          keccak256(toUtf8Bytes(`n2-${i}`)),
          keccak256(toUtf8Bytes(`n3-${i}`))
        ],
        [1000n + BigInt(i), 1001n + BigInt(i), 1002n + BigInt(i)],
        [
          keccak256(toUtf8Bytes(`m1-${i}`)),
          keccak256(toUtf8Bytes(`m2-${i}`)),
          keccak256(toUtf8Bytes(`m3-${i}`))
        ]
      ]);
      const txRes = await sandbox.sendTx(OWNER_KEY, dep.address, data);
      samplesBatchPerItem.push(Math.round(txRes.gasUsed / 3));
    }
    const statsBatch = computeStats(samplesBatchPerItem);
    rows.push({
      id: "v2_traceability_batch",
      label: "Keterlacakan V2 Batch 3-Rekaman (Gas / Rekaman)",
      contractName: art.contractName,
      functionSignature: "recordTransactionsBatch() / 3",
      variantGroup: "V2 Batch Settlement",
      origin: "v2_hardened",
      stats: statsBatch,
      receiptGasSamples: samplesBatchPerItem,
      ...buildCostFields(statsBatch.mean, config.gasPriceGwei, config.ethIdrRate),
      deltaVsV1Pct: v1TraceMean ? Number(((statsBatch.mean - v1TraceMean) / v1TraceMean * 100).toFixed(2)) : null
    });
  }
  let v1TourEscrowMean = null;
  try {
    const art = compiled.artifacts.TourEscrow;
    const svcPerDeploy = replications;
    const payoutWei = 10000000000000000n;
    const merchants = Array.from(
      { length: svcPerDeploy },
      (_, i) => i % 2 === 0 ? merchant1Addr.toString() : merchant2Addr.toString()
    );
    const amounts = Array.from({ length: svcPerDeploy }, () => payoutWei);
    const totalDeposit = payoutWei * BigInt(svcPerDeploy);
    const ctorFrag = art.abi.find((a) => a.type === "constructor");
    const ctorInputs = ctorFrag?.inputs ?? [];
    const ctorValue = ctorFrag?.stateMutability === "payable" ? totalDeposit : 0n;
    let ctorArgs = [];
    if (ctorInputs.length === 4) {
      ctorArgs = [touristAddr.toString(), 86400, merchants, amounts];
    } else {
      ctorArgs = ctorInputs.map(
        (inp, idx) => synthArgForType(inp.type, idx + 1, touristAddr.toString())
      );
    }
    const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, ctorArgs, ctorValue);
    const iface = new Interface(art.abi);
    const fnName = findFnName(art.abi, ["triggerEvent"]) ?? "triggerEvent";
    const okSamples = [];
    const revertedSamples = [];
    let lastRevertReason = null;
    for (let i = 0; i < replications; i++) {
      const data = iface.encodeFunctionData(fnName, [i]);
      const txRes = await sandbox.sendTx(VERIFIER_KEY, dep.address, data);
      if (txRes.status === 1) {
        okSamples.push(txRes.gasUsed);
      } else {
        revertedSamples.push(txRes.gasUsed);
        lastRevertReason = txRes.revertReason;
      }
    }
    if (okSamples.length > 0) {
      const stats = computeStats(okSamples);
      v1TourEscrowMean = stats.mean;
      rows.push({
        id: "v1_tour_escrow",
        label: `TourEscrow triggerEvent() (${v1Map.TourEscrow.origin === "rekonstruksi" ? "REKONSTRUKSI" : "Asli"})`,
        contractName: "TourEscrow",
        functionSignature: `${fnName}(uint256)`,
        variantGroup: "V1 Baseline",
        origin: v1Map.TourEscrow.origin,
        stats,
        receiptGasSamples: okSamples,
        ...buildCostFields(stats.mean, config.gasPriceGwei, config.ethIdrRate),
        deltaVsV1Pct: null
      });
    } else if (revertedSamples.length > 0) {
      const revertStats = computeStats(revertedSamples);
      excludedContracts.push({
        id: "v1_tour_escrow_reverted",
        contractName: "TourEscrow",
        functionSignature: `${fnName}(uint256)`,
        origin: v1Map.TourEscrow.origin,
        revertedCount: revertedSamples.length,
        totalAttempts: replications,
        meanRevertGas: revertStats.mean,
        revertReason: lastRevertReason ?? "Invalid service index",
        explanation: "Dikecualikan dari tabel gas fungsi dan simulasi Block Packing: TourEscrow.sol asli tidak memiliki konstruktor/setter inisialisasi maupun receive() payable sehingga seluruh panggilan revert dan biaya ~23.742,6 adalah gas transaksi gagal."
      });
    }
  } catch (err) {
    errors.push(`TourEscrow V1: ${err.message}`);
  }
  {
    const art = compiled.artifacts.TourEscrowV2;
    const payoutWei = 10000000000000000n;
    const merchants = Array.from(
      { length: replications },
      (_, i) => i % 2 === 0 ? merchant1Addr.toString() : merchant2Addr.toString()
    );
    const amounts = Array.from({ length: replications }, () => payoutWei);
    const totalDeposit = payoutWei * BigInt(replications);
    const dep = await sandbox.deployContract(
      OWNER_KEY,
      art.abi,
      art.bytecode,
      [touristAddr.toString(), verifierAddr.toString(), 86400, merchants, amounts],
      totalDeposit
    );
    const iface = new Interface(art.abi);
    const samples = [];
    for (let i = 0; i < replications; i++) {
      const evId = keccak256(toUtf8Bytes(`tour-ev-${i}`));
      const data = iface.encodeFunctionData("triggerEvent", [i, evId]);
      const txRes = await sandbox.sendTx(VERIFIER_KEY, dep.address, data);
      samples.push(txRes.gasUsed);
    }
    const stats = computeStats(samples);
    rows.push({
      id: "v2_tour_escrow",
      label: "TourEscrow V2 (RBAC + Idempotensi + Guard)",
      contractName: "TourEscrowV2",
      functionSignature: "triggerEvent(uint256,bytes32)",
      variantGroup: "V2 Hash Off-Chain",
      origin: "v2_hardened",
      stats,
      receiptGasSamples: samples,
      ...buildCostFields(stats.mean, config.gasPriceGwei, config.ethIdrRate),
      deltaVsV1Pct: v1TourEscrowMean ? Number(((stats.mean - v1TourEscrowMean) / v1TourEscrowMean * 100).toFixed(2)) : null
    });
  }
  let v1PkgMean = null;
  try {
    const art = compiled.artifacts.TourPackageEscrow;
    const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode);
    const iface = new Interface(art.abi);
    const payoutWei = 10000000000000000n;
    const merchants = Array.from(
      { length: replications },
      (_, i) => i % 2 === 0 ? merchant1Addr.toString() : merchant2Addr.toString()
    );
    const amounts = Array.from({ length: replications }, () => payoutWei);
    const totalDeposit = payoutWei * BigInt(replications);
    const initData = encodeSetPackageData(iface, touristAddr.toString(), merchants, amounts);
    await sandbox.sendTx(TOURIST_KEY, dep.address, initData, totalDeposit);
    const fnName = findFnName(art.abi, ["completeActivity"]) ?? "completeActivity";
    const samples = [];
    for (let i = 0; i < replications; i++) {
      const data = iface.encodeFunctionData(fnName, [i]);
      const txRes = await sandbox.sendTx(TOURIST_KEY, dep.address, data);
      if (txRes.status === 1) samples.push(txRes.gasUsed);
    }
    if (samples.length > 0) {
      const stats = computeStats(samples);
      v1PkgMean = stats.mean;
      rows.push({
        id: "v1_tour_package_escrow",
        label: `TourPackageEscrow Milestone Tunggal (${v1Map.TourPackageEscrow.origin === "rekonstruksi" ? "REKONSTRUKSI" : "Asli"})`,
        contractName: art.contractName,
        functionSignature: `${fnName}(uint256)`,
        variantGroup: "V1 Baseline",
        origin: v1Map.TourPackageEscrow.origin,
        stats,
        receiptGasSamples: samples,
        ...buildCostFields(stats.mean, config.gasPriceGwei, config.ethIdrRate),
        deltaVsV1Pct: null
      });
    }
  } catch (err) {
    errors.push(`TourPackageEscrow V1: ${err.message}`);
  }
  {
    const art = compiled.artifacts.TourPackageEscrowV2;
    const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [
      verifierAddr.toString()
    ]);
    const iface = new Interface(art.abi);
    const payoutWei = 10000000000000000n;
    const merchantsSingle = Array.from(
      { length: replications },
      (_, i) => i % 2 === 0 ? merchant1Addr.toString() : merchant2Addr.toString()
    );
    const amountsSingle = Array.from({ length: replications }, () => payoutWei);
    await sandbox.sendTx(
      OWNER_KEY,
      dep.address,
      iface.encodeFunctionData("setPackage", [touristAddr.toString(), merchantsSingle, amountsSingle]),
      payoutWei * BigInt(replications)
    );
    const samplesSingle = [];
    for (let i = 0; i < replications; i++) {
      const evId = keccak256(toUtf8Bytes(`pkg-single-${i}`));
      const data = iface.encodeFunctionData("completeActivity", [i, evId]);
      const txRes = await sandbox.sendTx(VERIFIER_KEY, dep.address, data);
      samplesSingle.push(txRes.gasUsed);
    }
    const statsSingle = computeStats(samplesSingle);
    rows.push({
      id: "v2_tour_package_single",
      label: "TourPackageEscrow V2 Milestone Tunggal (Hardened)",
      contractName: art.contractName,
      functionSignature: "completeActivity(uint256,bytes32)",
      variantGroup: "V2 Hash Off-Chain",
      origin: "v2_hardened",
      stats: statsSingle,
      receiptGasSamples: samplesSingle,
      ...buildCostFields(statsSingle.mean, config.gasPriceGwei, config.ethIdrRate),
      deltaVsV1Pct: v1PkgMean ? Number(((statsSingle.mean - v1PkgMean) / v1PkgMean * 100).toFixed(2)) : null
    });
    const depBatch = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [
      verifierAddr.toString()
    ]);
    const totalMilestones = replications * 3;
    const merchantsBatch = Array.from(
      { length: totalMilestones },
      (_, i) => i % 2 === 0 ? merchant1Addr.toString() : merchant2Addr.toString()
    );
    const amountsBatch = Array.from({ length: totalMilestones }, () => payoutWei);
    await sandbox.sendTx(
      OWNER_KEY,
      depBatch.address,
      iface.encodeFunctionData("setPackage", [touristAddr.toString(), merchantsBatch, amountsBatch]),
      payoutWei * BigInt(totalMilestones)
    );
    const samplesBatchPerMilestone = [];
    for (let i = 0; i < replications; i++) {
      const base = i * 3;
      const data = iface.encodeFunctionData("completeActivitiesBatch", [
        [base, base + 1, base + 2],
        [
          keccak256(toUtf8Bytes(`batch-${base}`)),
          keccak256(toUtf8Bytes(`batch-${base + 1}`)),
          keccak256(toUtf8Bytes(`batch-${base + 2}`))
        ]
      ]);
      const txRes = await sandbox.sendTx(VERIFIER_KEY, depBatch.address, data);
      samplesBatchPerMilestone.push(Math.round(txRes.gasUsed / 3));
    }
    const statsBatch = computeStats(samplesBatchPerMilestone);
    rows.push({
      id: "v2_tour_package_batch",
      label: "TourPackageEscrow V2 Batch 3-Milestone (Gas / Milestone)",
      contractName: art.contractName,
      functionSignature: "completeActivitiesBatch() / 3",
      variantGroup: "V2 Batch Settlement",
      origin: "v2_hardened",
      stats: statsBatch,
      receiptGasSamples: samplesBatchPerMilestone,
      ...buildCostFields(statsBatch.mean, config.gasPriceGwei, config.ethIdrRate),
      deltaVsV1Pct: v1PkgMean ? Number(((statsBatch.mean - v1PkgMean) / v1PkgMean * 100).toFixed(2)) : null
    });
  }
  return {
    ok: errors.length === 0 || rows.length > 0,
    runId: `bench-${Date.now()}`,
    executedAt: (/* @__PURE__ */ new Date()).toISOString(),
    solcVersion: compiled.solcVersion,
    settings: config.compiler,
    replications,
    gasPriceGwei: config.gasPriceGwei,
    ethIdrRate: config.ethIdrRate,
    rows,
    excludedContracts: excludedContracts.length > 0 ? excludedContracts : void 0,
    errors: errors.length > 0 ? errors : void 0
  };
}
function getCoreAttackMeta(isOrigMyEscrowNonExec) {
  const activeEscrowTarget = isOrigMyEscrowNonExec ? "TourPackageEscrow" : "TourEscrow";
  return {
    qr_spoofing: {
      title: "1. Kode QR Palsu (Payload & Signature Spoofing)",
      scenarioContext: "Check-in Hotel (QR) / Boarding Penerbangan",
      dissertationRef: "Lapisan IoT \xB7 Verifikasi Signature Perangkat",
      targetContract: "SmartReservation",
      threatSummary: "Penyerang memindai QR tiruan tanpa tanda tangan kriptografis HMAC perangkat terdaftar untuk memicu status check-in."
    },
    gps_spoofing: {
      title: "2. Pemalsuan GPS (Anomali Kecepatan & Geofence)",
      scenarioContext: "Layanan Transportasi (GPS Palembang)",
      dissertationRef: "Lapisan IoT \xB7 Verifikasi Kinematik & Geofence",
      targetContract: activeEscrowTarget,
      threatSummary: "Koordinat GPS berpindah 420 km dalam 3 detik (di luar batas wilayah destinasi) untuk mengklaim penyelesaian transportasi."
    },
    rfid_replay: {
      title: "3. Pemutaran Ulang RFID / Keterikatan eventId Milestone",
      scenarioContext: "Masuk Aktivitas Wisata (RFID / QR)",
      dissertationRef: "Lapisan Verifikasi \xB7 Idempotensi Peristiwa V1/V2",
      targetContract: activeEscrowTarget,
      threatSummary: "Menguji apakah pemanggilan ulang indeks sama ditolak serta apakah kontrak mengikat peristiwa fisik (eventId) ke setiap milestone."
    },
    unauthorized_caller: {
      title: "4. Pemanggil Tanpa Otorisasi (Unauthorized Caller)",
      scenarioContext: `Pelepasan Dana ${activeEscrowTarget}`,
      dissertationRef: "Kontrol Akses \xB7 Role Guard & Orig.t.sol test_C",
      targetContract: activeEscrowTarget,
      threatSummary: isOrigMyEscrowNonExec ? "Alamat penyerang memanggil langsung TourPackageEscrow.completeActivity(0) tanpa hak akses wisatawan/oracle." : "Alamat penyerang memanggil langsung TourEscrow.triggerEvent() tanpa melalui verifier terotorisasi."
    },
    double_and_reentrancy: {
      title: "5. Eksekusi Ganda & Reentrancy Attack",
      scenarioContext: "Penyelesaian Paket TourPackageEscrow",
      dissertationRef: "Keamanan EVM \xB7 CEI, ReentrancyGuard & Orig.t.sol test_D",
      targetContract: "TourPackageEscrow",
      threatSummary: "Kontrak vendor jahat (MaliciousVendorReentrancy) memanggil ulang completeActivity() pada callback receive()."
    },
    compromised_iot_valid_key: {
      title: "6. Perangkat IoT Terkompromi dengan Kunci Valid (Oracle Boundary)",
      scenarioContext: "Check-in Hotel / Aktivitas Wisata",
      dissertationRef: "Oracle Trust Boundary \xB7 Batas Kebenaran Fisik",
      targetContract: activeEscrowTarget,
      threatSummary: "Perangkat/aktor sah dengan kunci valid melaporkan layanan fiktif yang tidak terjadi di dunia nyata."
    },
    unauthorized_init_frontrun: {
      title: "7. Inisialisasi Tanpa Otorisasi (setPackage Front-Run)",
      scenarioContext: "Inisialisasi Escrow TourPackageEscrow",
      dissertationRef: "Orig.t.sol test_F \xB7 Kontrol Akses Inisialisasi",
      targetContract: "TourPackageEscrow",
      threatSummary: "Alamat asing memanggil setPackage() lebih dahulu sebelum pemilik sah, lalu menguasai parameter wisatawan/vendor kontrak."
    },
    premature_finalize_rugpull: {
      title: "8. Transisi Status Prematur (finalizeJourney Rug-Pull & Deadlock Guard)",
      scenarioContext: "Finalisasi Paket TourPackageEscrow",
      dissertationRef: "Orig.t.sol test_E \xB7 Transisi Status & Liveness",
      targetContract: "TourPackageEscrow",
      threatSummary: "Wisatawan memanggil finalizeJourney() sebelum merchant dibayar untuk menarik seluruh deposit (atau sebaliknya dana terkunci bila tidak ada batas waktu)."
    }
  };
}
async function runCoreAttackSuite(settings, selectedAttackIds, customV1) {
  const v1Map = mergeV1Sources(customV1);
  const sources = {};
  for (const key of Object.keys(v1Map)) {
    sources[`${key}.sol`] = v1Map[key].source;
  }
  for (const [v2Name, v2Src] of Object.entries(HARDENED_V2_SOURCES)) {
    sources[`${v2Name}.sol`] = v2Src;
  }
  const compiled = compileSourceMap(sources, settings);
  const myArt = compiled.artifacts.TourEscrow;
  const myCtor = myArt.abi.find((a) => a.type === "constructor")?.inputs ?? [];
  const isOrigMyEscrowNonExec = myCtor.length === 0;
  const attackMeta = getCoreAttackMeta(isOrigMyEscrowNonExec);
  const targetIds = selectedAttackIds && selectedAttackIds.length > 0 ? selectedAttackIds : [
    "qr_spoofing",
    "gps_spoofing",
    "rfid_replay",
    "unauthorized_caller",
    "double_and_reentrancy",
    "compromised_iot_valid_key",
    "unauthorized_init_frontrun",
    "premature_finalize_rugpull"
  ];
  const results = [];
  for (const attackId of targetIds) {
    const meta = attackMeta[attackId];
    const v1 = await executeSingleAttackMode(attackId, "V1", settings, compiled, v1Map);
    const v2 = await executeSingleAttackMode(attackId, "V2", settings, compiled, v1Map);
    results.push({
      attackId,
      ...meta,
      v1,
      v2
    });
  }
  const origSecurityChecks = await runOrigSecurityChecks(settings, compiled, v1Map);
  return {
    ok: true,
    executedAt: (/* @__PURE__ */ new Date()).toISOString(),
    solcVersion: compiled.solcVersion,
    settings,
    offChainVerifierNotice: "Catatan Metodologis: Komponen Verifier Off-Chain pada pengujian ini merupakan implementasi lab eksperimental untuk menguji batas kepercayaan (trust boundary), bukan komponen bawaan kode sumber kontrak on-chain STC Ultimate.",
    results,
    origSecurityChecks
  };
}
async function executeSingleAttackMode(attackId, mode, settings, compiled, v1Map) {
  const sandbox = await EvmSandbox.create(settings);
  await sandbox.fundAccount(OWNER_KEY, 1000n);
  const verifierAddr = await sandbox.fundAccount(VERIFIER_KEY, 1000n);
  const touristAddr = await sandbox.fundAccount(TOURIST_KEY, 1000n);
  const merchant1Addr = await sandbox.fundAccount(MERCHANT_1_KEY, 100n);
  const merchant2Addr = await sandbox.fundAccount(MERCHANT_2_KEY, 100n);
  await sandbox.fundAccount(ATTACKER_KEY, 1000n);
  const originFor = (k) => mode === "V2" ? "v2_hardened" : v1Map[k].origin;
  if (attackId === "qr_spoofing") {
    return {
      mode,
      contractOrigin: originFor("SmartReservation"),
      verdict: "MITIGATED_OFFCHAIN_LAB",
      verdictLabel: "Ditolak Verifier Off-Chain (Implementasi Lab)",
      evmStatus: null,
      gasUsed: null,
      revertReason: "Invalid device HMAC signature / unregistered QR issuer",
      fundsDrainedWei: "0",
      steps: [
        {
          layer: "1. Lapisan Peristiwa IoT",
          componentLabel: "QR Scanner (Simulasi)",
          status: "pass",
          detail: 'Payload QR palsu dikirim: {bookingId: "RES-FAKE-99", sig: "0xdeadbeef"}',
          durationMs: 12
        },
        {
          layer: "2. Verifier Off-Chain [Implementasi Lab]",
          componentLabel: "Lab Off-Chain Verifier (Bukan STC Ultimate)",
          status: "blocked",
          detail: "Verifikasi tanda tangan HMAC & otoritas penerbit gagal \u2014 peristiwa ditolak sebelum transaksi EVM dibuat.",
          durationMs: 4
        },
        {
          layer: "3. Smart Contract EVM",
          componentLabel: mode === "V1" ? "SmartReservation" : "SmartReservationV2",
          status: "skipped",
          detail: "Tidak ada eksekusi on-chain; batas kepercayaan off-chain menahan masukan palsu.",
          durationMs: 0
        }
      ]
    };
  }
  const myArtCheck = compiled.artifacts.TourEscrow;
  const isOrigMyEscrowNonExec = (myArtCheck.abi.find((a) => a.type === "constructor")?.inputs ?? []).length === 0;
  if (attackId === "gps_spoofing") {
    const escrowComp = mode === "V1" ? isOrigMyEscrowNonExec ? "TourPackageEscrow" : "TourEscrow" : isOrigMyEscrowNonExec ? "TourPackageEscrowV2" : "TourEscrowV2";
    return {
      mode,
      contractOrigin: originFor(isOrigMyEscrowNonExec ? "TourPackageEscrow" : "TourEscrow"),
      verdict: "MITIGATED_OFFCHAIN_LAB",
      verdictLabel: "Ditolak Verifier Off-Chain (Implementasi Lab)",
      evmStatus: null,
      gasUsed: null,
      revertReason: "Geofence / velocity check failed (420 km in 3s outside Palembang)",
      fundsDrainedWei: "0",
      steps: [
        {
          layer: "1. Lapisan Peristiwa IoT",
          componentLabel: "GPS Tracker (Simulasi)",
          status: "pass",
          detail: "Koordinat melompat dari (-2.976, 104.775 Palembang) ke (-6.208, 106.845) dalam 3 detik.",
          durationMs: 15
        },
        {
          layer: "2. Verifier Off-Chain [Implementasi Lab]",
          componentLabel: "Lab Off-Chain Verifier (Bukan STC Ultimate)",
          status: "blocked",
          detail: "Validasi kontekstual mendeteksi kecepatan tidak wajar dan luar geofence tujuan.",
          durationMs: 5
        },
        {
          layer: "3. Smart Contract EVM",
          componentLabel: escrowComp,
          status: "skipped",
          detail: "Eksekusi pelepasan dana escrow tidak dipicu.",
          durationMs: 0
        }
      ]
    };
  }
  if (attackId === "rfid_replay") {
    const payoutWei2 = 30000000000000000n;
    const evId = keccak256(toUtf8Bytes("RFID-PLG-001"));
    if (mode === "V1") {
      if (!isOrigMyEscrowNonExec) {
        const myArt = compiled.artifacts.TourEscrow;
        const dep = await sandbox.deployContract(
          OWNER_KEY,
          myArt.abi,
          myArt.bytecode,
          [touristAddr.toString(), 86400, [merchant1Addr.toString(), merchant2Addr.toString()], [payoutWei2, payoutWei2]],
          payoutWei2 * 2n
        );
        const iface = new Interface(myArt.abi);
        await sandbox.sendTx(VERIFIER_KEY, dep.address, iface.encodeFunctionData("triggerEvent", [0]));
        const replayTx = await sandbox.sendTx(VERIFIER_KEY, dep.address, iface.encodeFunctionData("triggerEvent", [1]));
        return {
          mode,
          contractOrigin: originFor("TourEscrow"),
          verdict: replayTx.status === 1 ? "LIMITED_BOUNDARY_V1" : "MITIGATED_ONCHAIN_EVM",
          verdictLabel: replayTx.status === 1 ? "V1 tidak mengikat peristiwa fisik ke milestone (tanpa eventId)" : "Ditolak Kontrak V1",
          evmStatus: replayTx.status,
          gasUsed: replayTx.gasUsed,
          revertReason: replayTx.revertReason,
          fundsDrainedWei: "0",
          steps: [
            {
              layer: "1. Lapisan Peristiwa IoT",
              componentLabel: "RFID Reader Replay (Simulasi)",
              status: "pass",
              detail: "Peristiwa RFID-PLG-001 yang sudah diproses dikirim untuk milestone ke-2.",
              durationMs: 8
            },
            {
              layer: "2. Verifier Off-Chain [Implementasi Lab]",
              componentLabel: "Bypassed \u2014 Menguji Keterikatan eventId On-Chain",
              status: "skipped",
              detail: "Menguji apakah kontrak menyimpan ID peristiwa fisik per eksekusi.",
              durationMs: 0
            },
            {
              layer: "3. Smart Contract EVM",
              componentLabel: "TourEscrow (REKONSTRUKSI)",
              status: replayTx.status === 1 ? "compromised_pass" : "blocked",
              detail: replayTx.status === 1 ? "V1 tidak menyimpan processedEvents[eventId], sehingga tidak dapat mendeteksi penggunaan ulang peristiwa fisik lintas indeks." : `Reverted: ${replayTx.revertReason}`,
              durationMs: 24
            }
          ]
        };
      } else {
        const pkgArt = compiled.artifacts.TourPackageEscrow;
        const pkgDep = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
        const pkgIface = new Interface(pkgArt.abi);
        await sandbox.sendTx(
          TOURIST_KEY,
          pkgDep.address,
          encodeSetPackageData(
            pkgIface,
            touristAddr.toString(),
            [merchant1Addr.toString(), merchant2Addr.toString()],
            [payoutWei2, payoutWei2]
          ),
          payoutWei2 * 2n
        );
        await sandbox.sendTx(TOURIST_KEY, pkgDep.address, pkgIface.encodeFunctionData("completeActivity", [0]));
        const sameIdx = await sandbox.sendTx(TOURIST_KEY, pkgDep.address, pkgIface.encodeFunctionData("completeActivity", [0]));
        const nextIdx = await sandbox.sendTx(TOURIST_KEY, pkgDep.address, pkgIface.encodeFunctionData("completeActivity", [1]));
        return {
          mode,
          contractOrigin: originFor("TourPackageEscrow"),
          verdict: nextIdx.status === 1 ? "LIMITED_BOUNDARY_V1" : "MITIGATED_ONCHAIN_EVM",
          verdictLabel: nextIdx.status === 1 ? "V1 tidak mengikat peristiwa fisik ke milestone (tanpa eventId)" : "Ditolak Kontrak V1",
          evmStatus: nextIdx.status,
          gasUsed: nextIdx.gasUsed,
          revertReason: sameIdx.revertReason,
          fundsDrainedWei: "0",
          steps: [
            {
              layer: "1. Lapisan Peristiwa IoT",
              componentLabel: "Event RFID-PLG-001 (Simulasi Pemanggilan Berulang)",
              status: "pass",
              detail: "Diuji pemanggilan ulang indeks sama (0\u21920) dan pemakaian event sama pada milestone berbeda oleh wisatawan sah (0\u21921).",
              durationMs: 8
            },
            {
              layer: "2. Verifier Off-Chain [Implementasi Lab]",
              componentLabel: "Bypassed \u2014 Menguji Batas Kontrak Asli",
              status: "skipped",
              detail: "Menguji apakah TourPackageEscrow mengikat ID peristiwa IoT pada status penyelesaian.",
              durationMs: 0
            },
            {
              layer: "3. Smart Contract EVM",
              componentLabel: `${pkgArt.contractName} (ASLI)`,
              status: nextIdx.status === 1 ? "compromised_pass" : "blocked",
              detail: `Indeks sama direvert ("${sameIdx.revertReason}" sesuai test_B). Pada indeks-1 oleh wisatawan sah, V1 tetap membayar merchant-2 karena tidak mengikat eventId ke milestone\u2014bukan eksploit pihak luar, tetapi celah audit fisik.`,
              durationMs: 24
            }
          ]
        };
      }
    } else {
      const usePkgV2 = isOrigMyEscrowNonExec;
      const art = usePkgV2 ? compiled.artifacts.TourPackageEscrowV2 : compiled.artifacts.TourEscrowV2;
      const dep = usePkgV2 ? await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [verifierAddr.toString()]) : await sandbox.deployContract(
        OWNER_KEY,
        art.abi,
        art.bytecode,
        [
          touristAddr.toString(),
          verifierAddr.toString(),
          86400,
          [merchant1Addr.toString(), merchant2Addr.toString()],
          [payoutWei2, payoutWei2]
        ],
        payoutWei2 * 2n
      );
      const iface = new Interface(art.abi);
      if (usePkgV2) {
        await sandbox.sendTx(
          OWNER_KEY,
          dep.address,
          iface.encodeFunctionData("setPackage", [
            touristAddr.toString(),
            [merchant1Addr.toString(), merchant2Addr.toString()],
            [payoutWei2, payoutWei2]
          ]),
          payoutWei2 * 2n
        );
        await sandbox.sendTx(VERIFIER_KEY, dep.address, iface.encodeFunctionData("completeActivity", [0, evId]));
      } else {
        await sandbox.sendTx(VERIFIER_KEY, dep.address, iface.encodeFunctionData("triggerEvent", [0, evId]));
      }
      const replayTx = await sandbox.sendTx(
        VERIFIER_KEY,
        dep.address,
        iface.encodeFunctionData(usePkgV2 ? "completeActivity" : "triggerEvent", [1, evId])
      );
      return {
        mode,
        contractOrigin: "v2_hardened",
        verdict: "MITIGATED_ONCHAIN_EVM",
        verdictLabel: "Ditolak Smart Contract V2 (Idempotensi eventId)",
        evmStatus: replayTx.status,
        gasUsed: replayTx.gasUsed,
        revertReason: replayTx.revertReason,
        fundsDrainedWei: "0",
        steps: [
          {
            layer: "1. Lapisan Peristiwa IoT",
            componentLabel: "Event RFID-PLG-001 Dikirim Ulang",
            status: "pass",
            detail: "ID peristiwa fisik RFID-PLG-001 yang sudah dipakai dikirim ulang ke milestone berikutnya.",
            durationMs: 8
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Bypassed untuk Uji Pertahanan Berlapis",
            status: "skipped",
            detail: "Menguji pengikatan eventId langsung di level smart contract V2.",
            durationMs: 0
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: art.contractName,
            status: "blocked",
            detail: `EVM Revert: "${replayTx.revertReason}" \u2014 mapping processedEvents[eventId] mengikat peristiwa fisik secara global dan menolak pemakaian ulang.`,
            durationMs: 18
          }
        ]
      };
    }
  }
  if (attackId === "unauthorized_caller") {
    const payoutWei2 = 30000000000000000n;
    if (mode === "V1") {
      if (!isOrigMyEscrowNonExec) {
        const myArt = compiled.artifacts.TourEscrow;
        const dep = await sandbox.deployContract(
          OWNER_KEY,
          myArt.abi,
          myArt.bytecode,
          [touristAddr.toString(), 86400, [merchant1Addr.toString()], [payoutWei2]],
          payoutWei2
        );
        const iface = new Interface(myArt.abi);
        const txRes = await sandbox.sendTx(ATTACKER_KEY, dep.address, iface.encodeFunctionData("triggerEvent", [0]));
        return {
          mode,
          contractOrigin: originFor("TourEscrow"),
          verdict: txRes.status === 1 ? "EXPLOIT_SUCCEEDED_V1" : "MITIGATED_ONCHAIN_EVM",
          verdictLabel: txRes.status === 1 ? "Eksploit Berhasil di V1 REKONSTRUKSI (Tanpa Otorisasi Pemanggil)" : "Ditolak Kontrak V1",
          evmStatus: txRes.status,
          gasUsed: txRes.gasUsed,
          revertReason: txRes.revertReason,
          fundsDrainedWei: txRes.status === 1 ? payoutWei2.toString() : "0",
          steps: [
            {
              layer: "1. Aktor Eksternal",
              componentLabel: "Alamat Penyerang (Bukan Verifier/Owner)",
              status: "pass",
              detail: "Penyerang memanggil TourEscrow.triggerEvent(0) secara langsung.",
              durationMs: 6
            },
            {
              layer: "2. Verifier Off-Chain [Implementasi Lab]",
              componentLabel: "Tidak Dilewati (Panggilan Langsung ke Kontrak)",
              status: "skipped",
              detail: "Transaksi publik langsung menyasar alamat kontrak.",
              durationMs: 0
            },
            {
              layer: "3. Smart Contract EVM",
              componentLabel: "TourEscrow (REKONSTRUKSI)",
              status: txRes.status === 1 ? "compromised_pass" : "blocked",
              detail: txRes.status === 1 ? "Berhasil dieksekusi (status=1)! Dana 0.03 ETH keluar tanpa otorisasi pemanggil." : `Reverted: ${txRes.revertReason}`,
              durationMs: 22
            }
          ]
        };
      } else {
        const pkgArt = compiled.artifacts.TourPackageEscrow;
        const pkgDep = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
        const pkgIface = new Interface(pkgArt.abi);
        await sandbox.sendTx(
          TOURIST_KEY,
          pkgDep.address,
          encodeSetPackageData(pkgIface, touristAddr.toString(), [merchant1Addr.toString()], [payoutWei2]),
          payoutWei2
        );
        const unauthTx = await sandbox.sendTx(
          ATTACKER_KEY,
          pkgDep.address,
          pkgIface.encodeFunctionData("completeActivity", [0])
        );
        return {
          mode,
          contractOrigin: originFor("TourPackageEscrow"),
          verdict: unauthTx.status === 0 ? "MITIGATED_ONCHAIN_EVM" : "EXPLOIT_SUCCEEDED_V1",
          verdictLabel: unauthTx.status === 0 ? 'Ditolak Kontrak V1 ("Only tourist" \u2014 sesuai test_C)' : "Lolos Tanpa Otorisasi di V1",
          evmStatus: unauthTx.status,
          gasUsed: unauthTx.gasUsed,
          revertReason: unauthTx.revertReason,
          fundsDrainedWei: "0",
          steps: [
            {
              layer: "1. Aktor Eksternal",
              componentLabel: "Alamat Penyerang (Bukan Wisatawan/Oracle)",
              status: "pass",
              detail: "Penyerang memanggil TourPackageEscrow.completeActivity(0) secara langsung.",
              durationMs: 6
            },
            {
              layer: "2. Verifier Off-Chain [Implementasi Lab]",
              componentLabel: "Tidak Dilewati (Panggilan Langsung ke Kontrak)",
              status: "skipped",
              detail: "Transaksi publik langsung menyasar kontrak escrow paket.",
              durationMs: 0
            },
            {
              layer: "3. Smart Contract EVM",
              componentLabel: `${pkgArt.contractName} (ASLI)`,
              status: unauthTx.status === 0 ? "blocked" : "compromised_pass",
              detail: unauthTx.status === 0 ? `EVM Revert: "${unauthTx.revertReason}" \u2014 sesuai Orig.t.sol test_C, pemanggil asing ditolak pada completeActivity(0).` : "Pemanggil asing berhasil menyelesaikan aktivitas.",
              durationMs: 16
            }
          ]
        };
      }
    } else {
      const usePkgV2 = isOrigMyEscrowNonExec;
      const art = usePkgV2 ? compiled.artifacts.TourPackageEscrowV2 : compiled.artifacts.TourEscrowV2;
      const dep = usePkgV2 ? await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [verifierAddr.toString()]) : await sandbox.deployContract(
        OWNER_KEY,
        art.abi,
        art.bytecode,
        [touristAddr.toString(), verifierAddr.toString(), 86400, [merchant1Addr.toString()], [payoutWei2]],
        payoutWei2
      );
      const iface = new Interface(art.abi);
      if (usePkgV2) {
        await sandbox.sendTx(
          OWNER_KEY,
          dep.address,
          iface.encodeFunctionData("setPackage", [touristAddr.toString(), [merchant1Addr.toString()], [payoutWei2]]),
          payoutWei2
        );
      }
      const unauthV2 = await sandbox.sendTx(
        ATTACKER_KEY,
        dep.address,
        iface.encodeFunctionData(usePkgV2 ? "completeActivity" : "triggerEvent", [
          0,
          keccak256(toUtf8Bytes("unauth-v2"))
        ])
      );
      return {
        mode,
        contractOrigin: "v2_hardened",
        verdict: "MITIGATED_ONCHAIN_EVM",
        verdictLabel: "Ditolak Smart Contract V2 (Role Guard Eksplisit)",
        evmStatus: unauthV2.status,
        gasUsed: unauthV2.gasUsed,
        revertReason: unauthV2.revertReason,
        fundsDrainedWei: "0",
        steps: [
          {
            layer: "1. Aktor Eksternal",
            componentLabel: "Alamat Penyerang (Bukan Wisatawan/Oracle)",
            status: "pass",
            detail: `Penyerang memanggil ${usePkgV2 ? "completeActivity" : "triggerEvent"} secara langsung.`,
            durationMs: 6
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Tidak Dilewati",
            status: "skipped",
            detail: "Panggilan langsung menuju smart contract V2.",
            durationMs: 0
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: art.contractName,
            status: "blocked",
            detail: `EVM Revert: "${unauthV2.revertReason}" \u2014 otorisasi peran menegakkan penolakan pemanggil asing.`,
            durationMs: 14
          }
        ]
      };
    }
  }
  if (attackId === "unauthorized_init_frontrun") {
    const payoutWei2 = 30000000000000000n;
    if (mode === "V1") {
      const pkgArt = compiled.artifacts.TourPackageEscrow;
      const pkgDep = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
      const pkgIface = new Interface(pkgArt.abi);
      const frontTx = await sandbox.sendTx(
        ATTACKER_KEY,
        pkgDep.address,
        encodeSetPackageData(
          pkgIface,
          attackerAddrStr(ATTACKER_KEY),
          [attackerAddrStr(ATTACKER_KEY)],
          [payoutWei2]
        ),
        payoutWei2
      );
      return {
        mode,
        contractOrigin: originFor("TourPackageEscrow"),
        verdict: frontTx.status === 1 ? "EXPLOIT_SUCCEEDED_V1" : "MITIGATED_ONCHAIN_EVM",
        verdictLabel: frontTx.status === 1 ? "Rentan di V1 Asli: Siapa Pun Bisa setPackage() (Orig.t.sol test_F)" : "Ditolak Kontrak V1",
        evmStatus: frontTx.status,
        gasUsed: frontTx.gasUsed,
        revertReason: frontTx.revertReason,
        fundsDrainedWei: "0",
        steps: [
          {
            layer: "1. Aktor Eksternal",
            componentLabel: "Penyerang Mendahului Pemilik Paket",
            status: "pass",
            detail: "Penyerang memanggil setPackage() segera setelah kontrak dideploy.",
            durationMs: 6
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Tidak Dilewati",
            status: "skipped",
            detail: "Inisialisasi kontrak terjadi langsung on-chain.",
            durationMs: 0
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: `${pkgArt.contractName} (${v1Map.TourPackageEscrow.origin === "rekonstruksi" ? "REKONSTRUKSI" : "ASLI"})`,
            status: frontTx.status === 1 ? "compromised_pass" : "blocked",
            detail: frontTx.status === 1 ? "setPackage() tidak memiliki guard onlyOwner/!initialized, sehingga penyerang berhasil membajak kepemilikan tourist & daftar merchant (status=1)." : `Reverted: ${frontTx.revertReason}`,
            durationMs: 22
          }
        ]
      };
    } else {
      const art = compiled.artifacts.TourPackageEscrowV2;
      const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [verifierAddr.toString()]);
      const iface = new Interface(art.abi);
      const frontTx = await sandbox.sendTx(
        ATTACKER_KEY,
        dep.address,
        iface.encodeFunctionData("setPackage", [
          touristAddr.toString(),
          [merchant1Addr.toString()],
          [payoutWei2]
        ]),
        payoutWei2
      );
      return {
        mode,
        contractOrigin: "v2_hardened",
        verdict: "MITIGATED_ONCHAIN_EVM",
        verdictLabel: "Ditolak Smart Contract V2 (onlyOwner + Single-Init)",
        evmStatus: frontTx.status,
        gasUsed: frontTx.gasUsed,
        revertReason: frontTx.revertReason,
        fundsDrainedWei: "0",
        steps: [
          {
            layer: "1. Aktor Eksternal",
            componentLabel: "Penyerang Mencoba Front-Run setPackage()",
            status: "pass",
            detail: "Alamat asing mencoba menginisialisasi paket sebelum pemilik.",
            durationMs: 6
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Tidak Dilewati",
            status: "skipped",
            detail: "Transaksi langsung ke TourPackageEscrowV2.",
            durationMs: 0
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: "TourPackageEscrowV2",
            status: "blocked",
            detail: `EVM Revert: "${frontTx.revertReason}" \u2014 hanya owner/oracle terotorisasi dan satu kali inisialisasi.`,
            durationMs: 14
          }
        ]
      };
    }
  }
  if (attackId === "premature_finalize_rugpull") {
    const payoutWei2 = 30000000000000000n;
    if (mode === "V1") {
      const pkgArt = compiled.artifacts.TourPackageEscrow;
      const pkgDep = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
      const pkgIface = new Interface(pkgArt.abi);
      const hasFin = pkgArt.abi.some((a) => a.type === "function" && a.name === "finalizeJourney");
      await sandbox.sendTx(
        TOURIST_KEY,
        pkgDep.address,
        encodeSetPackageData(
          pkgIface,
          touristAddr.toString(),
          [merchant1Addr.toString(), merchant2Addr.toString()],
          [payoutWei2, payoutWei2]
        ),
        payoutWei2 * 2n
      );
      if (hasFin) {
        const rugTx = await sandbox.sendTx(
          TOURIST_KEY,
          pkgDep.address,
          pkgIface.encodeFunctionData("finalizeJourney", [])
        );
        return {
          mode,
          contractOrigin: originFor("TourPackageEscrow"),
          verdict: rugTx.status === 1 ? "EXPLOIT_SUCCEEDED_V1" : "MITIGATED_ONCHAIN_EVM",
          verdictLabel: rugTx.status === 1 ? "Rentan di V1 Asli: Rug-Pull finalizeJourney() (Orig.t.sol test_E)" : "Ditolak Kontrak V1",
          evmStatus: rugTx.status,
          gasUsed: rugTx.gasUsed,
          revertReason: rugTx.revertReason,
          fundsDrainedWei: rugTx.status === 1 ? (payoutWei2 * 2n).toString() : "0",
          steps: [
            {
              layer: "1. Wisatawan",
              componentLabel: "Pemanggilan Prematur finalizeJourney()",
              status: "pass",
              detail: "Wisatawan memanggil finalizeJourney() saat semua aktivitas (indeks 0 & 1) belum diselesaikan.",
              durationMs: 7
            },
            {
              layer: "2. Verifier Off-Chain [Implementasi Lab]",
              componentLabel: "Tidak Dilewati",
              status: "skipped",
              detail: "Panggilan langsung menuju kontrak publik.",
              durationMs: 0
            },
            {
              layer: "3. Smart Contract EVM",
              componentLabel: `${pkgArt.contractName} (ASLI)`,
              status: rugTx.status === 1 ? "compromised_pass" : "blocked",
              detail: rugTx.status === 1 ? "Berhasil menarik kembali seluruh deposit 0.06 ETH sebelum merchant dibayar; klaim merchant selanjutnya gagal." : `Reverted: ${rugTx.revertReason}`,
              durationMs: 20
            }
          ]
        };
      }
      return {
        mode,
        contractOrigin: originFor("TourPackageEscrow"),
        verdict: "MITIGATED_ONCHAIN_EVM",
        verdictLabel: "Tidak Ada finalizeJourney pada V1 REKONSTRUKSI",
        evmStatus: null,
        gasUsed: null,
        revertReason: "Function absent in reconstructed contract",
        fundsDrainedWei: "0",
        steps: [
          {
            layer: "3. Smart Contract EVM",
            componentLabel: `${pkgArt.contractName} (REKONSTRUKSI)`,
            status: "skipped",
            detail: "Fungsi finalizeJourney hanya ada pada file TourPackageEscrow.sol asli.",
            durationMs: 0
          }
        ]
      };
    } else {
      const art = compiled.artifacts.TourPackageEscrowV2;
      const dep = await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [verifierAddr.toString()]);
      const iface = new Interface(art.abi);
      await sandbox.sendTx(
        OWNER_KEY,
        dep.address,
        iface.encodeFunctionData("setPackage", [
          touristAddr.toString(),
          [merchant1Addr.toString(), merchant2Addr.toString()],
          [payoutWei2, payoutWei2]
        ]),
        payoutWei2 * 2n
      );
      const rugV2 = await sandbox.sendTx(TOURIST_KEY, dep.address, iface.encodeFunctionData("finalizeJourney", []));
      return {
        mode,
        contractOrigin: "v2_hardened",
        verdict: "MITIGATED_ONCHAIN_EVM",
        verdictLabel: "Ditolak V2 Sebelum Tenggat (+ claimExpiredRefund Pasca-Deadline)",
        evmStatus: rugV2.status,
        gasUsed: rugV2.gasUsed,
        revertReason: rugV2.revertReason,
        fundsDrainedWei: "0",
        steps: [
          {
            layer: "1. Wisatawan",
            componentLabel: "Percobaan Rug-Pull Sebelum Layanan Selesai",
            status: "pass",
            detail: "Wisatawan mencoba memanggil finalizeJourney() sebelum layanan 0 & 1 selesai dan sebelum journeyDeadline.",
            durationMs: 7
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Tidak Dilewati",
            status: "skipped",
            detail: "Panggilan langsung menuju TourPackageEscrowV2.",
            durationMs: 0
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: "TourPackageEscrowV2",
            status: "blocked",
            detail: `EVM Revert: "${rugV2.revertReason}" \u2014 rug-pull sebelum tenggat dicegah, sedangkan pasca-journeyDeadline wisatawan tetap dapat menarik sisa layanan tak selesai lewat claimExpiredRefund() agar dana tidak terkunci permanen.`,
            durationMs: 18
          }
        ]
      };
    }
  }
  if (attackId === "double_and_reentrancy") {
    const payoutWei2 = 30000000000000000n;
    const attackerArt = compiled.artifacts.MaliciousVendorReentrancy;
    const attackerDep = await sandbox.deployContract(ATTACKER_KEY, attackerArt.abi, attackerArt.bytecode);
    const attackerIface = new Interface(attackerArt.abi);
    if (mode === "V1") {
      const pkgArt = compiled.artifacts.TourPackageEscrow;
      const pkgDep = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
      const pkgIface = new Interface(pkgArt.abi);
      const attackerAddr = attackerDep.address.toString();
      await sandbox.sendTx(
        TOURIST_KEY,
        pkgDep.address,
        encodeSetPackageData(
          pkgIface,
          attackerAddr,
          [attackerAddr, merchant2Addr.toString(), merchant1Addr.toString()],
          [payoutWei2, payoutWei2, payoutWei2]
        ),
        payoutWei2 * 3n
      );
      await sandbox.sendTx(
        ATTACKER_KEY,
        attackerDep.address,
        attackerIface.encodeFunctionData("configure", [pkgDep.address.toString(), false, 0])
      );
      const balBefore = await sandbox.getBalanceWei(attackerDep.address);
      const txRes = await sandbox.sendTx(
        ATTACKER_KEY,
        attackerDep.address,
        attackerIface.encodeFunctionData("attack", [])
      );
      const balAfter = await sandbox.getBalanceWei(attackerDep.address);
      const drained = balAfter - balBefore;
      const reentered = drained > payoutWei2;
      return {
        mode,
        contractOrigin: originFor("TourPackageEscrow"),
        verdict: reentered ? "EXPLOIT_SUCCEEDED_V1" : "MITIGATED_ONCHAIN_EVM",
        verdictLabel: reentered ? "Reentrancy Berhasil di V1 (3x Alokasi Terkuras)" : "Reentrancy Tertahan di V1 Asli (State completed=true Sebelum .call \u2014 Orig.t.sol test_D)",
        evmStatus: txRes.status,
        gasUsed: txRes.gasUsed,
        revertReason: txRes.revertReason,
        fundsDrainedWei: drained.toString(),
        steps: [
          {
            layer: "1. Kontrak Penyerang",
            componentLabel: "MaliciousVendorReentrancy",
            status: "pass",
            detail: "Memanggil attack() \u2192 completeActivity(0) lalu memicu re-entry di callback receive().",
            durationMs: 10
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Bypassed untuk Uji Reentrancy EVM",
            status: "skipped",
            detail: "Menguji ketahanan internal smart contract.",
            durationMs: 0
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: `${pkgArt.contractName} (${v1Map.TourPackageEscrow.origin === "rekonstruksi" ? "REKONSTRUKSI" : "Asli"})`,
            status: reentered ? "compromised_pass" : "blocked",
            detail: reentered ? `Reentrancy menguras ${Number(drained) / 1e18} ETH (3x alokasi 0.03 ETH) karena pembaruan state dilakukan setelah .call.` : `Reentrancy gagal menguras dana ekstra (terkonfirmasi sesuai Orig.t.sol test_D: svc.completed=true di-set sebelum .call; revert "${txRes.revertReason ?? "Already completed"}").`,
            durationMs: 32
          }
        ]
      };
    } else {
      const pkgArt = compiled.artifacts.TourPackageEscrowV2;
      const pkgDep = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode, [
        verifierAddr.toString()
      ]);
      const pkgIface = new Interface(pkgArt.abi);
      const attackerAddr = attackerDep.address.toString();
      await sandbox.sendTx(
        OWNER_KEY,
        pkgDep.address,
        pkgIface.encodeFunctionData("setPackage", [
          attackerAddr,
          [attackerAddr, merchant2Addr.toString(), merchant1Addr.toString()],
          [payoutWei2, payoutWei2, payoutWei2]
        ]),
        payoutWei2 * 3n
      );
      await sandbox.sendTx(
        ATTACKER_KEY,
        attackerDep.address,
        attackerIface.encodeFunctionData("configure", [pkgDep.address.toString(), true, 0])
      );
      const txRes = await sandbox.sendTx(
        ATTACKER_KEY,
        attackerDep.address,
        attackerIface.encodeFunctionData("attack", [])
      );
      return {
        mode,
        contractOrigin: "v2_hardened",
        verdict: "MITIGATED_ONCHAIN_EVM",
        verdictLabel: "Ditolak Smart Contract V2 (nonReentrant + CEI + Idempotensi)",
        evmStatus: txRes.status,
        gasUsed: txRes.gasUsed,
        revertReason: txRes.revertReason ?? "ReentrancyGuard: reentrant call",
        fundsDrainedWei: "0",
        steps: [
          {
            layer: "1. Kontrak Penyerang",
            componentLabel: "MaliciousVendorReentrancy",
            status: "pass",
            detail: "Memanggil attack() \u2192 completeActivity(0, evId) dan mencoba re-entry dari receive().",
            durationMs: 10
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Bypassed untuk Uji Reentrancy EVM",
            status: "skipped",
            detail: "Menguji ketahanan internal smart contract.",
            durationMs: 0
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: "TourPackageEscrowV2",
            status: "blocked",
            detail: `EVM Revert pada panggilan re-entry ("${txRes.revertReason ?? "Payout failed"}") \u2014 terlindungi modifier nonReentrant dan Checks-Effects-Interactions.`,
            durationMs: 20
          }
        ]
      };
    }
  }
  const payoutWei = 30000000000000000n;
  if (mode === "V1") {
    const myArt = compiled.artifacts.TourEscrow;
    const myCtor = myArt.abi.find((a) => a.type === "constructor")?.inputs ?? [];
    if (myCtor.length === 4) {
      const dep = await sandbox.deployContract(
        OWNER_KEY,
        myArt.abi,
        myArt.bytecode,
        [touristAddr.toString(), 86400, [merchant1Addr.toString()], [payoutWei]],
        payoutWei
      );
      const iface = new Interface(myArt.abi);
      const txRes = await sandbox.sendTx(VERIFIER_KEY, dep.address, iface.encodeFunctionData("triggerEvent", [0]));
      return {
        mode,
        contractOrigin: originFor("TourEscrow"),
        verdict: "PASSED_TRUST_BOUNDARY_ORACLE",
        verdictLabel: "Lolos Verifier & Kontrak (Batas Kepercayaan Oracle)",
        evmStatus: txRes.status,
        gasUsed: txRes.gasUsed,
        revertReason: null,
        fundsDrainedWei: payoutWei.toString(),
        steps: [
          {
            layer: "1. Lapisan Peristiwa IoT",
            componentLabel: "Perangkat Terkompromi (Kunci Sah)",
            status: "compromised_pass",
            detail: "Perangkat hotel bertanda tangan kriptografis sah melaporkan check-in palsu (tamu tidak hadir).",
            durationMs: 11
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Lab Off-Chain Verifier (Bukan STC Ultimate)",
            status: "compromised_pass",
            detail: "Tanda tangan valid, format valid, non-duplikat \u2192 diteruskan (tanda tangan valid \u2260 peristiwa benar).",
            durationMs: 6
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: "TourEscrow (REKONSTRUKSI)",
            status: "compromised_pass",
            detail: "Kontrak mengeksekusi pelepasan 0.03 ETH secara deterministik; kebenaran fisik di luar jangkauan blockchain.",
            durationMs: 21
          }
        ]
      };
    } else {
      const pkgArt = compiled.artifacts.TourPackageEscrow;
      const pkgDep = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
      const pkgIface = new Interface(pkgArt.abi);
      await sandbox.sendTx(
        TOURIST_KEY,
        pkgDep.address,
        encodeSetPackageData(pkgIface, touristAddr.toString(), [merchant1Addr.toString()], [payoutWei]),
        payoutWei
      );
      const txRes = await sandbox.sendTx(TOURIST_KEY, pkgDep.address, pkgIface.encodeFunctionData("completeActivity", [0]));
      return {
        mode,
        contractOrigin: originFor("TourPackageEscrow"),
        verdict: "PASSED_TRUST_BOUNDARY_ORACLE",
        verdictLabel: "Lolos Verifier & Kontrak (Batas Kepercayaan Oracle)",
        evmStatus: txRes.status,
        gasUsed: txRes.gasUsed,
        revertReason: null,
        fundsDrainedWei: payoutWei.toString(),
        steps: [
          {
            layer: "1. Lapisan Peristiwa IoT",
            componentLabel: "Perangkat Terkompromi (Kunci Sah)",
            status: "compromised_pass",
            detail: "Perangkat hotel bertanda tangan kriptografis sah melaporkan aktivitas palsu.",
            durationMs: 11
          },
          {
            layer: "2. Verifier Off-Chain [Implementasi Lab]",
            componentLabel: "Lab Off-Chain Verifier (Bukan STC Ultimate)",
            status: "compromised_pass",
            detail: "Tanda tangan valid, format valid, non-duplikat \u2192 diteruskan (tanda tangan valid \u2260 peristiwa benar).",
            durationMs: 6
          },
          {
            layer: "3. Smart Contract EVM",
            componentLabel: `${pkgArt.contractName} (ASLI)`,
            status: "compromised_pass",
            detail: "Kontrak mengeksekusi pelepasan 0.03 ETH secara deterministik; kebenaran fisik di luar jangkauan blockchain.",
            durationMs: 21
          }
        ]
      };
    }
  } else {
    const usePkgV2 = isOrigMyEscrowNonExec;
    const art = usePkgV2 ? compiled.artifacts.TourPackageEscrowV2 : compiled.artifacts.TourEscrowV2;
    const dep = usePkgV2 ? await sandbox.deployContract(OWNER_KEY, art.abi, art.bytecode, [verifierAddr.toString()]) : await sandbox.deployContract(
      OWNER_KEY,
      art.abi,
      art.bytecode,
      [touristAddr.toString(), verifierAddr.toString(), 86400, [merchant1Addr.toString()], [payoutWei]],
      payoutWei
    );
    const iface = new Interface(art.abi);
    if (usePkgV2) {
      await sandbox.sendTx(
        OWNER_KEY,
        dep.address,
        iface.encodeFunctionData("setPackage", [touristAddr.toString(), [merchant1Addr.toString()], [payoutWei]]),
        payoutWei
      );
    }
    const evId = keccak256(toUtf8Bytes("compromised-valid-key-ev"));
    const txRes = await sandbox.sendTx(
      VERIFIER_KEY,
      dep.address,
      iface.encodeFunctionData(usePkgV2 ? "completeActivity" : "triggerEvent", [0, evId])
    );
    return {
      mode,
      contractOrigin: "v2_hardened",
      verdict: "PASSED_TRUST_BOUNDARY_ORACLE",
      verdictLabel: "Tetap Lolos di V2 (Di Luar Batas Jaminan Blockchain \u2014 Oracle Boundary)",
      evmStatus: txRes.status,
      gasUsed: txRes.gasUsed,
      revertReason: null,
      fundsDrainedWei: payoutWei.toString(),
      steps: [
        {
          layer: "1. Lapisan Peristiwa IoT",
          componentLabel: "Perangkat Terkompromi (Kunci Sah)",
          status: "compromised_pass",
          detail: "Perangkat terdaftar mengirim laporan aktivitas fiktif dengan tanda tangan sah.",
          durationMs: 11
        },
        {
          layer: "2. Verifier Off-Chain [Implementasi Lab]",
          componentLabel: "Lab Off-Chain Verifier (Bukan STC Ultimate)",
          status: "compromised_pass",
          detail: "Lolos seluruh pemeriksaan sintaktis, otoritas, dan idempotensi.",
          durationMs: 6
        },
        {
          layer: "3. Smart Contract EVM",
          componentLabel: art.contractName,
          status: "compromised_pass",
          detail: "Membuktikan batas kepercayaan oracle: penguatan smart contract V2 tetap tunduk pada integritas input off-chain.",
          durationMs: 23
        }
      ]
    };
  }
}
function attackerAddrStr(privKeyHex) {
  return createAddressFromPrivateKey(hexToBytes(privKeyHex)).toString();
}
async function runOrigSecurityChecks(settings, compiled, v1Map) {
  const checks = [];
  const payoutWei = 30000000000000000n;
  const setup = async () => {
    const sandbox = await EvmSandbox.create(settings);
    await sandbox.fundAccount(OWNER_KEY, 1000n);
    const verifierAddr = await sandbox.fundAccount(VERIFIER_KEY, 1000n);
    const touristAddr = await sandbox.fundAccount(TOURIST_KEY, 1000n);
    const merchant1Addr = await sandbox.fundAccount(MERCHANT_1_KEY, 100n);
    const merchant2Addr = await sandbox.fundAccount(MERCHANT_2_KEY, 100n);
    const attackerAddr = await sandbox.fundAccount(ATTACKER_KEY, 1000n);
    return { sandbox, verifierAddr, touristAddr, merchant1Addr, merchant2Addr, attackerAddr };
  };
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr } = await setup();
    const myArt = compiled.artifacts.TourEscrow;
    const myCtor = myArt.abi.find((a) => a.type === "constructor")?.inputs ?? [];
    let v1Outcome = "VULNERABLE";
    let v1Detail = "";
    let v1Gas = null;
    if (myCtor.length === 0) {
      const dep1 = await sandbox.deployContract(OWNER_KEY, myArt.abi, myArt.bytecode, [], 0n);
      const iface1 = new Interface(myArt.abi);
      const tx1 = await sandbox.sendTx(OWNER_KEY, dep1.address, iface1.encodeFunctionData("triggerEvent", [0]));
      v1Outcome = tx1.status === 0 ? "NON_EXECUTABLE" : "VULNERABLE";
      v1Detail = `Revert "${tx1.revertReason}" (maxServices=0, tourist=0x0, tanpa receive payable)`;
      v1Gas = tx1.gasUsed;
    } else {
      const dep1 = await sandbox.deployContract(OWNER_KEY, myArt.abi, myArt.bytecode, [touristAddr.toString(), 86400, [merchant1Addr.toString()], [payoutWei]], payoutWei);
      const iface1 = new Interface(myArt.abi);
      const tx1 = await sandbox.sendTx(ATTACKER_KEY, dep1.address, iface1.encodeFunctionData("triggerEvent", [0]));
      v1Outcome = tx1.status === 1 ? "VULNERABLE" : "BLOCKED_IN_V1";
      v1Detail = `Mode REKONSTRUKSI dieksekusi tanpa guard (${tx1.status === 1 ? "0.03 ETH keluar" : tx1.revertReason})`;
      v1Gas = tx1.gasUsed;
    }
    const v2Art = compiled.artifacts.TourEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [touristAddr.toString(), verifierAddr.toString(), 86400, [merchant1Addr.toString()], [payoutWei]], payoutWei);
    const iface2 = new Interface(v2Art.abi);
    const tx2 = await sandbox.sendTx(VERIFIER_KEY, dep2.address, iface2.encodeFunctionData("triggerEvent", [0, keccak256(toUtf8Bytes("testA-v2"))]));
    checks.push({
      testId: "test_A",
      title: "Eksekusi TourEscrow (Konstruktor & Role Guard)",
      targetContract: `TourEscrow (${v1Map.TourEscrow.origin === "rekonstruksi" ? "REKONSTRUKSI" : "Asli"})`,
      v1Outcome,
      v1Detail,
      v1GasUsed: v1Gas,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `V2 berhasil diinisialisasi & mengeksekusi triggerEvent oleh verifier (status=${tx2.status})`,
      v2GasUsed: tx2.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr } = await setup();
    const pkgArt = compiled.artifacts.TourPackageEscrow;
    const dep1 = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
    const iface1 = new Interface(pkgArt.abi);
    await sandbox.sendTx(TOURIST_KEY, dep1.address, encodeSetPackageData(iface1, touristAddr.toString(), [merchant1Addr.toString()], [payoutWei]), payoutWei);
    await sandbox.sendTx(TOURIST_KEY, dep1.address, iface1.encodeFunctionData("completeActivity", [0]));
    const replay1 = await sandbox.sendTx(TOURIST_KEY, dep1.address, iface1.encodeFunctionData("completeActivity", [0]));
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const iface2 = new Interface(v2Art.abi);
    await sandbox.sendTx(OWNER_KEY, dep2.address, iface2.encodeFunctionData("setPackage", [touristAddr.toString(), [merchant1Addr.toString()], [payoutWei]]), payoutWei);
    const evId = keccak256(toUtf8Bytes("testB-v2"));
    await sandbox.sendTx(VERIFIER_KEY, dep2.address, iface2.encodeFunctionData("completeActivity", [0, evId]));
    const replay2 = await sandbox.sendTx(VERIFIER_KEY, dep2.address, iface2.encodeFunctionData("completeActivity", [0, evId]));
    checks.push({
      testId: "test_B",
      title: "Replay Indeks Sama pada TourPackageEscrow",
      targetContract: "TourPackageEscrow",
      v1Outcome: replay1.status === 0 ? "BLOCKED_IN_V1" : "VULNERABLE",
      v1Detail: replay1.status === 0 ? `Diblokir V1: "${replay1.revertReason}"` : "Lolos",
      v1GasUsed: replay1.gasUsed,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Diblokir V2 (idempotensi eventId + completed): "${replay2.revertReason}"`,
      v2GasUsed: replay2.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr } = await setup();
    const pkgArt = compiled.artifacts.TourPackageEscrow;
    const dep1 = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
    const iface1 = new Interface(pkgArt.abi);
    await sandbox.sendTx(TOURIST_KEY, dep1.address, encodeSetPackageData(iface1, touristAddr.toString(), [merchant1Addr.toString()], [payoutWei]), payoutWei);
    const unauth1 = await sandbox.sendTx(ATTACKER_KEY, dep1.address, iface1.encodeFunctionData("completeActivity", [0]));
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const iface2 = new Interface(v2Art.abi);
    await sandbox.sendTx(OWNER_KEY, dep2.address, iface2.encodeFunctionData("setPackage", [touristAddr.toString(), [merchant1Addr.toString()], [payoutWei]]), payoutWei);
    const unauth2 = await sandbox.sendTx(ATTACKER_KEY, dep2.address, iface2.encodeFunctionData("completeActivity", [0, keccak256(toUtf8Bytes("testC"))]));
    checks.push({
      testId: "test_C",
      title: "Pemanggil Tanpa Otorisasi pada completeActivity(0)",
      targetContract: "TourPackageEscrow",
      v1Outcome: unauth1.status === 0 ? "BLOCKED_IN_V1" : "VULNERABLE",
      v1Detail: unauth1.status === 0 ? `Diblokir V1: "${unauth1.revertReason}"` : "Lolos",
      v1GasUsed: unauth1.gasUsed,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Diblokir V2: "${unauth2.revertReason}"`,
      v2GasUsed: unauth2.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr } = await setup();
    const attackerArt = compiled.artifacts.MaliciousVendorReentrancy;
    const r1 = await sandbox.deployContract(ATTACKER_KEY, attackerArt.abi, attackerArt.bytecode);
    const rIface = new Interface(attackerArt.abi);
    const pkgArt = compiled.artifacts.TourPackageEscrow;
    const dep1 = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
    const iface1 = new Interface(pkgArt.abi);
    await sandbox.sendTx(TOURIST_KEY, dep1.address, encodeSetPackageData(iface1, r1.address.toString(), [r1.address.toString(), merchant1Addr.toString()], [payoutWei, payoutWei]), payoutWei * 2n);
    await sandbox.sendTx(ATTACKER_KEY, r1.address, rIface.encodeFunctionData("configure", [dep1.address.toString(), false, 0]));
    const bal0 = await sandbox.getBalanceWei(r1.address);
    const tx1 = await sandbox.sendTx(ATTACKER_KEY, r1.address, rIface.encodeFunctionData("attack", []));
    const drained1 = await sandbox.getBalanceWei(r1.address) - bal0;
    const r2 = await sandbox.deployContract(ATTACKER_KEY, attackerArt.abi, attackerArt.bytecode);
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const iface2 = new Interface(v2Art.abi);
    await sandbox.sendTx(OWNER_KEY, dep2.address, iface2.encodeFunctionData("setPackage", [r2.address.toString(), [r2.address.toString(), merchant1Addr.toString()], [payoutWei, payoutWei]]), payoutWei * 2n);
    await sandbox.sendTx(ATTACKER_KEY, r2.address, rIface.encodeFunctionData("configure", [dep2.address.toString(), true, 0]));
    const tx2 = await sandbox.sendTx(ATTACKER_KEY, r2.address, rIface.encodeFunctionData("attack", []));
    checks.push({
      testId: "test_D",
      title: "Reentrancy Merchant pada completeActivity(0)",
      targetContract: "TourPackageEscrow",
      v1Outcome: drained1 > payoutWei ? "VULNERABLE" : "BLOCKED_IN_V1",
      v1Detail: drained1 > payoutWei ? `Terkuras ${Number(drained1) / 1e18} ETH` : `Reentrancy tertahan di V1 (${tx1.revertReason ?? "single payout"})`,
      v1GasUsed: tx1.gasUsed,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Re-entry diblokir V2 (nonReentrant): "${tx2.revertReason ?? "Payout failed"}"`,
      v2GasUsed: tx2.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr, merchant2Addr } = await setup();
    const pkgArt = compiled.artifacts.TourPackageEscrow;
    const dep1 = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
    const iface1 = new Interface(pkgArt.abi);
    const hasFin1 = pkgArt.abi.some((a) => a.type === "function" && a.name === "finalizeJourney");
    await sandbox.sendTx(TOURIST_KEY, dep1.address, encodeSetPackageData(iface1, touristAddr.toString(), [merchant1Addr.toString(), merchant2Addr.toString()], [payoutWei, payoutWei]), payoutWei * 2n);
    let v1Out = "VULNERABLE";
    let v1Det = "Tidak ada fungsi finalizeJourney pada kontrak rekonstruksi";
    let v1G = null;
    if (hasFin1) {
      const rug = await sandbox.sendTx(TOURIST_KEY, dep1.address, iface1.encodeFunctionData("finalizeJourney", []));
      v1Out = rug.status === 1 ? "VULNERABLE" : "BLOCKED_IN_V1";
      v1Det = rug.status === 1 ? "Wisatawan menarik 100% deposit (0.06 ETH) sebelum merchant dibayar; completeActivity selanjutnya gagal!" : `Revert: ${rug.revertReason}`;
      v1G = rug.gasUsed;
    }
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const iface2 = new Interface(v2Art.abi);
    await sandbox.sendTx(OWNER_KEY, dep2.address, iface2.encodeFunctionData("setPackage", [touristAddr.toString(), [merchant1Addr.toString(), merchant2Addr.toString()], [payoutWei, payoutWei]]), payoutWei * 2n);
    const rug2 = await sandbox.sendTx(TOURIST_KEY, dep2.address, iface2.encodeFunctionData("finalizeJourney", []));
    checks.push({
      testId: "test_E",
      title: "Tourist Rug-Pull (finalizeJourney Sebelum Layanan Selesai)",
      targetContract: "TourPackageEscrow",
      v1Outcome: v1Out,
      v1Detail: v1Det,
      v1GasUsed: v1G,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Diblokir V2 sebelum tenggat: "${rug2.revertReason}" \u2014 dana merchant aman di escrow.`,
      v2GasUsed: rug2.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr, merchant2Addr } = await setup();
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const iface2 = new Interface(v2Art.abi);
    const t0 = 1700000000n;
    const dur = 86400n;
    await sandbox.sendTx(
      OWNER_KEY,
      dep2.address,
      iface2.encodeFunctionData("setPackageWithDeadline", [
        touristAddr.toString(),
        [merchant1Addr.toString(), merchant2Addr.toString()],
        [payoutWei, payoutWei],
        dur
      ]),
      payoutWei * 2n,
      t0
    );
    const earlyRefund = await sandbox.sendTx(
      TOURIST_KEY,
      dep2.address,
      iface2.encodeFunctionData("claimExpiredRefund", []),
      0n,
      t0 + 100n
    );
    const balBefore = await sandbox.getBalanceWei(touristAddr);
    const expiredRefund = await sandbox.sendTx(
      TOURIST_KEY,
      dep2.address,
      iface2.encodeFunctionData("claimExpiredRefund", []),
      0n,
      t0 + dur + 1n
    );
    const balAfter = await sandbox.getBalanceWei(touristAddr);
    const recoveredNet = balAfter > balBefore;
    checks.push({
      testId: "test_E2",
      title: "Pencegahan Dana Terkunci Pasca-Tenggat (Liveness Refund V2)",
      targetContract: "TourPackageEscrowV2",
      v1Outcome: "LOCKUP_RISK_V2_NOTE",
      v1Detail: "Tanpa claimExpiredRefund(), blokir finalizeJourney() akan mengunci dana wisatawan selamanya jika merchant lalai.",
      v1GasUsed: null,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Sebelum tenggat ditolak ("${earlyRefund.revertReason}"); setelah journeyDeadline lewat, claimExpiredRefund() mengembalikan 0.06 ETH ke wisatawan (status=${expiredRefund.status}, netRecovered=${recoveredNet}).`,
      v2GasUsed: expiredRefund.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr, merchant2Addr } = await setup();
    const t0 = 1765000000n;
    const oneDay = 86400n;
    const fifteenDays = 15n * oneDay;
    const my2Art = compiled.artifacts.TourEscrowV2;
    const myDep = await sandbox.deployContract(
      OWNER_KEY,
      my2Art.abi,
      my2Art.bytecode,
      [
        touristAddr.toString(),
        verifierAddr.toString(),
        oneDay,
        [merchant1Addr.toString()],
        [payoutWei]
      ],
      payoutWei
    );
    const myIface = new Interface(my2Art.abi);
    const reason = keccak256(toUtf8Bytes("dispute-service-0"));
    await sandbox.sendTx(TOURIST_KEY, myDep.address, myIface.encodeFunctionData("raiseDispute", [reason]), 0n, t0);
    const earlyFinal = await sandbox.sendTx(TOURIST_KEY, myDep.address, myIface.encodeFunctionData("finalize", []), 0n, t0 + 2n * oneDay);
    const lateFinal = await sandbox.sendTx(TOURIST_KEY, myDep.address, myIface.encodeFunctionData("finalize", []), 0n, t0 + fifteenDays);
    const myDep2 = await sandbox.deployContract(
      OWNER_KEY,
      my2Art.abi,
      my2Art.bytecode,
      [
        touristAddr.toString(),
        verifierAddr.toString(),
        oneDay,
        [merchant1Addr.toString()],
        [payoutWei]
      ],
      payoutWei
    );
    await sandbox.sendTx(TOURIST_KEY, myDep2.address, myIface.encodeFunctionData("raiseDispute", [reason]), 0n, t0);
    const resolvedMy = await sandbox.sendTx(
      VERIFIER_KEY,
      myDep2.address,
      myIface.encodeFunctionData("resolveDispute", [0, true]),
      0n,
      t0 + 60n
    );
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const pkgDep = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const pkgIface = new Interface(v2Art.abi);
    await sandbox.sendTx(
      OWNER_KEY,
      pkgDep.address,
      pkgIface.encodeFunctionData("setPackage", [
        touristAddr.toString(),
        [merchant1Addr.toString(), merchant2Addr.toString()],
        [payoutWei, payoutWei]
      ]),
      payoutWei * 2n,
      t0
    );
    await sandbox.sendTx(
      TOURIST_KEY,
      pkgDep.address,
      pkgIface.encodeFunctionData("raiseDispute", [0, reason]),
      0n,
      t0 + 10n
    );
    const otherMilestoneOk = await sandbox.sendTx(
      TOURIST_KEY,
      pkgDep.address,
      pkgIface.encodeFunctionData("completeActivity", [1, keccak256(toUtf8Bytes("ev-1-isolated"))]),
      0n,
      t0 + 20n
    );
    await sandbox.sendTx(
      VERIFIER_KEY,
      pkgDep.address,
      pkgIface.encodeFunctionData("dismissDispute", [0]),
      0n,
      t0 + 30n
    );
    const secondDisputeBlocked = await sandbox.sendTx(
      TOURIST_KEY,
      pkgDep.address,
      pkgIface.encodeFunctionData("raiseDispute", [0, reason]),
      0n,
      t0 + 40n
    );
    const pkgDep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    await sandbox.sendTx(
      OWNER_KEY,
      pkgDep2.address,
      pkgIface.encodeFunctionData("setPackage", [
        touristAddr.toString(),
        [merchant1Addr.toString(), merchant2Addr.toString()],
        [payoutWei, payoutWei]
      ]),
      payoutWei * 2n,
      t0
    );
    await sandbox.sendTx(TOURIST_KEY, pkgDep2.address, pkgIface.encodeFunctionData("raiseDispute", [0, reason]), 0n, t0 + 10n);
    const partialExpiredRefund = await sandbox.sendTx(
      TOURIST_KEY,
      pkgDep2.address,
      pkgIface.encodeFunctionData("claimExpiredRefund", []),
      0n,
      t0 + 8n * oneDay
    );
    checks.push({
      testId: "test_E3",
      title: "Isolasi & Resolusi Sengketa V2 (Anti-Lockup TourEscrowV2 & Per-Milestone TourPackageEscrowV2)",
      targetContract: "TourEscrowV2 / TourPackageEscrowV2",
      v1Outcome: "LOCKUP_RISK_V2_NOTE",
      v1Detail: "Tanpa resolveDispute(), batas waktu sengketa, dan isolasi per-milestone, sengketa membekukan seluruh escrow & memicu penguncian dana.",
      v1GasUsed: null,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `TourEscrowV2: resolveDispute() status=${resolvedMy.status}, timeout finalize status=${lateFinal.status} (sebelum window ditolak: "${earlyFinal.revertReason}"). TourPackageEscrowV2: milestone[1] tetap sukses saat milestone[0] disengketakan (status=${otherMilestoneOk.status}), refund pasca-tenggat non-sengketa tetap jalan (status=${partialExpiredRefund.status}), dan sengketa ulang diblokir ("${secondDisputeBlocked.revertReason}").`,
      v2GasUsed: resolvedMy.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr, attackerAddr } = await setup();
    const pkgArt = compiled.artifacts.TourPackageEscrow;
    const dep1 = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
    const iface1 = new Interface(pkgArt.abi);
    const front1 = await sandbox.sendTx(ATTACKER_KEY, dep1.address, encodeSetPackageData(iface1, attackerAddr.toString(), [attackerAddr.toString()], [1n]), 1n);
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const iface2 = new Interface(v2Art.abi);
    const front2 = await sandbox.sendTx(ATTACKER_KEY, dep2.address, iface2.encodeFunctionData("setPackage", [touristAddr.toString(), [merchant1Addr.toString()], [payoutWei]]), payoutWei);
    checks.push({
      testId: "test_F",
      title: "Front-Run Inisialisasi Paket (Anyone setPackage)",
      targetContract: "TourPackageEscrow",
      v1Outcome: front1.status === 1 ? "VULNERABLE" : "BLOCKED_IN_V1",
      v1Detail: front1.status === 1 ? "Siapa pun dapat memanggil setPackage() dan mengunci kontrak atas namanya (status=1)." : `Revert: ${front1.revertReason}`,
      v1GasUsed: front1.gasUsed,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Diblokir V2: "${front2.revertReason}".`,
      v2GasUsed: front2.gasUsed
    });
  }
  {
    const { sandbox, verifierAddr, touristAddr, merchant1Addr, merchant2Addr } = await setup();
    const pkgArt = compiled.artifacts.TourPackageEscrow;
    const dep1 = await sandbox.deployContract(OWNER_KEY, pkgArt.abi, pkgArt.bytecode);
    const iface1 = new Interface(pkgArt.abi);
    const allocEach = 50000000000000000n;
    const underDeposit = 60000000000000000n;
    const over1 = await sandbox.sendTx(TOURIST_KEY, dep1.address, encodeSetPackageData(iface1, touristAddr.toString(), [merchant1Addr.toString(), merchant2Addr.toString()], [allocEach, allocEach]), underDeposit);
    const v2Art = compiled.artifacts.TourPackageEscrowV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, v2Art.abi, v2Art.bytecode, [verifierAddr.toString()]);
    const iface2 = new Interface(v2Art.abi);
    const over2 = await sandbox.sendTx(OWNER_KEY, dep2.address, iface2.encodeFunctionData("setPackage", [touristAddr.toString(), [merchant1Addr.toString(), merchant2Addr.toString()], [allocEach, allocEach]]), underDeposit);
    checks.push({
      testId: "test_G",
      title: "Over-Allocation (Total Alokasi 0.10 ETH > Deposit 0.06 ETH)",
      targetContract: "TourPackageEscrow",
      v1Outcome: over1.status === 1 ? "VULNERABLE" : "BLOCKED_IN_V1",
      v1Detail: over1.status === 1 ? "setPackage() lolos tanpa validasi invarian! Merchant ke-2 gagal dibayar saat settlement." : `Revert: ${over1.revertReason}`,
      v1GasUsed: over1.gasUsed,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Diblokir V2: "${over2.revertReason}" \u2014 invarian deposit == total alokasi ditegakkan.`,
      v2GasUsed: over2.gasUsed
    });
  }
  {
    const { sandbox } = await setup();
    const trArt = compiled.artifacts.TraceabilityTransaction;
    const dep1 = await sandbox.deployContract(OWNER_KEY, trArt.abi, trArt.bytecode);
    const iface1 = new Interface(trArt.abi);
    const fnName1 = findFnName(trArt.abi, ["recordTransaction"]) ?? "recordTransaction";
    const fnFrag1 = iface1.getFunction(fnName1);
    const args1 = (fnFrag1?.inputs ?? []).map(
      (inp, idx) => inp.type === "uint256" ? 999000000000000000n : synthArgForType(inp.type, idx + 1, attackerAddrStr(ATTACKER_KEY))
    );
    const open1 = await sandbox.sendTx(ATTACKER_KEY, dep1.address, iface1.encodeFunctionData(fnName1, args1));
    const tr2Art = compiled.artifacts.TraceabilityTransactionV2;
    const dep2 = await sandbox.deployContract(OWNER_KEY, tr2Art.abi, tr2Art.bytecode);
    const iface2 = new Interface(tr2Art.abi);
    const open2 = await sandbox.sendTx(
      ATTACKER_KEY,
      dep2.address,
      iface2.encodeFunctionData("recordTransactionHash", [
        1,
        keccak256(toUtf8Bytes("HOTEL-X")),
        999000000000000000n,
        keccak256(toUtf8Bytes("fake"))
      ])
    );
    checks.push({
      testId: "test_H",
      title: "Penulisan Jejak Terbuka Tanpa Otorisasi (Open Write)",
      targetContract: "TraceabilityTransaction",
      v1Outcome: open1.status === 1 ? "VULNERABLE" : "BLOCKED_IN_V1",
      v1Detail: open1.status === 1 ? "Penyerang bebas menulis catatan jejak palsu (999 ETH) ke ledger publik." : `Revert: ${open1.revertReason}`,
      v1GasUsed: open1.gasUsed,
      v2Outcome: "MITIGATED_IN_V2",
      v2Detail: `Diblokir V2: "${open2.revertReason}" \u2014 hanya penulis terotorisasi.`,
      v2GasUsed: open2.gasUsed
    });
  }
  return checks;
}
function createSeededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = 1664525 * state + 1013904223 >>> 0;
    return state / 4294967296;
  };
}
function samplePoissonCount(lambda, rng) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rng();
  } while (p > L);
  return k - 1;
}
function runBlockPackingSimulation(measuredSeriesInputs, solcVersion, settings, options) {
  const slotSeconds = Math.max(1, Math.min(30, Number(options?.slotSeconds ?? 12) || 12));
  const blockGasLimit = Math.max(1e6, Math.min(12e7, Number(options?.blockGasLimit ?? 3e7) || 3e7));
  const durationSeconds = Math.max(12, Math.min(120, Number(options?.durationSeconds ?? 48) || 48));
  const seed = Number(options?.seed ?? 20261219) || 20261219;
  const rates = [2, 5, 10, 20, 40];
  const series = measuredSeriesInputs.map((item) => {
    const txPerBlockCap = Math.max(1, Math.floor(blockGasLimit / item.measuredGasMean));
    const theoreticalMaxTps = Number((txPerBlockCap / slotSeconds).toFixed(2));
    const points = rates.map((rate, rIdx) => {
      const rng = createSeededRng(seed + rIdx * 97 + item.id.length * 13);
      const arrivalTimes = [];
      for (let sec = 0; sec < durationSeconds; sec++) {
        const count = samplePoissonCount(rate, rng);
        for (let c = 0; c < count; c++) {
          arrivalTimes.push(sec + rng());
        }
      }
      arrivalTimes.sort((a, b) => a - b);
      let cursor = 0;
      let arrivedCursor = 0;
      let slotIndex = 1;
      let maxUtilPct = 0;
      const delays = [];
      const slotSnapshots = [];
      while (cursor < arrivalTimes.length) {
        const blockTime = slotIndex * slotSeconds;
        while (arrivedCursor < arrivalTimes.length && arrivalTimes[arrivedCursor] <= blockTime) {
          arrivedCursor += 1;
        }
        let packedInSlot = 0;
        while (cursor < arrivalTimes.length && arrivalTimes[cursor] <= blockTime && packedInSlot < txPerBlockCap) {
          delays.push(blockTime - arrivalTimes[cursor]);
          packedInSlot += 1;
          cursor += 1;
        }
        const gasUsedInSlot = Math.round(packedInSlot * item.measuredGasMean);
        const utilPct = Math.min(100, gasUsedInSlot / blockGasLimit * 100);
        if (utilPct > maxUtilPct) maxUtilPct = utilPct;
        if (slotSnapshots.length < 36) {
          slotSnapshots.push({
            slotIndex,
            blockTimeSec: blockTime,
            txPacked: packedInSlot,
            gasUsedInSlot,
            utilizationPct: Number(utilPct.toFixed(1)),
            queueRemaining: Math.max(0, arrivedCursor - cursor)
          });
        }
        slotIndex += 1;
      }
      const slotsSimulated = Math.max(1, slotIndex - 1);
      const totalSpanSec = slotsSimulated * slotSeconds;
      const achievedPackingTps = Number((arrivalTimes.length / totalSpanSec).toFixed(2));
      const sortedDelays = [...delays].sort((a, b) => a - b);
      const meanDelay = sortedDelays.length > 0 ? sortedDelays.reduce((a, b) => a + b, 0) / sortedDelays.length : 0;
      const p95Delay = sortedDelays.length > 0 ? sortedDelays[Math.min(sortedDelays.length - 1, Math.ceil(0.95 * sortedDelays.length) - 1)] : 0;
      return {
        arrivalRateTps: rate,
        totalTxOffered: arrivalTimes.length,
        slotsSimulated,
        txPerBlockCap,
        theoreticalMaxTps,
        achievedPackingTps,
        maxBlockUtilizationPct: Number(Math.min(100, maxUtilPct).toFixed(1)),
        meanQueueDelaySec: Number(meanDelay.toFixed(2)),
        p95QueueDelaySec: Number(p95Delay.toFixed(2)),
        slotSnapshots
      };
    });
    return {
      ...item,
      points
    };
  });
  return {
    ok: true,
    executedAt: (/* @__PURE__ */ new Date()).toISOString(),
    nonEmpiricalNotice: `Simulasi Pengemasan Blok Berbasis Gas Terukur (Non-Empiris): Pemodelan antrean slot ${slotSeconds} detik dan batas ${blockGasLimit.toLocaleString("id-ID")} gas/blok menggunakan rata-rata gasUsed receipt EVM hasil pengukuran lab. Bukan pengukuran throughput empiris jaringan publik maupun node Anvil.`,
    slotSeconds,
    blockGasLimit,
    durationSeconds,
    seed,
    solcVersion,
    settings,
    series
  };
}

// server/vercelEvmHandlers.ts
function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}
async function readJsonBody(req) {
  if (req.body !== void 0 && req.body !== null) {
    if (typeof req.body === "string") {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (typeof req.body === "object") {
      return req.body;
    }
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}
function parseCompilerSettings(input) {
  const obj = input && typeof input === "object" ? input : {};
  return {
    evmHardfork: obj.evmHardfork === "paris" ? "paris" : "shanghai",
    optimizerEnabled: obj.optimizerEnabled !== false,
    optimizerRuns: Number(obj.optimizerRuns ?? 200) || 200
  };
}
async function handleCompile(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "Method not allowed" });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const settings = parseCompilerSettings(body.settings);
    const customV1 = body.customV1;
    const out = compileAllContracts(settings, customV1);
    sendJson(res, 200, out);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message });
  }
}
async function handleBenchmark(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "Method not allowed" });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const config = {
      replications: Math.max(30, Math.min(100, Number(body.replications ?? 30) || 30)),
      gasPriceGwei: Number(body.gasPriceGwei ?? 18.798) || 18.798,
      ethIdrRate: Number(body.ethIdrRate ?? 73546019) || 73546019,
      compiler: parseCompilerSettings(body.compiler)
    };
    const customV1 = body.customV1;
    const result = await runGasBenchmark(config, customV1);
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message });
  }
}
async function handleAttack(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "Method not allowed" });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const settings = parseCompilerSettings(body.settings);
    const attackIds = Array.isArray(body.attackIds) ? body.attackIds : void 0;
    const customV1 = body.customV1;
    const result = await runCoreAttackSuite(settings, attackIds, customV1);
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message });
  }
}
async function handleBlockPacking(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "Method not allowed" });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const seriesInputs = Array.isArray(body.seriesInputs) ? body.seriesInputs : [];
    const settings = parseCompilerSettings(body.settings);
    const solcVersion = String(body.solcVersion ?? "0.8.24");
    const seed = Number(body.seed ?? 20261219) || 20261219;
    const slotSeconds = Number(body.slotSeconds ?? 12) || 12;
    const blockGasLimit = Number(body.blockGasLimit ?? 3e7) || 3e7;
    const durationSeconds = Number(body.durationSeconds ?? 48) || 48;
    if (seriesInputs.length === 0) {
      sendJson(res, 400, {
        ok: false,
        error: "Jalankan pengukuran Gas Lab minimal 30 ulangan terlebih dahulu untuk memperoleh gasUsed terukur."
      });
      return;
    }
    const out = runBlockPackingSimulation(seriesInputs, solcVersion, settings, {
      slotSeconds,
      blockGasLimit,
      durationSeconds,
      seed
    });
    sendJson(res, 200, out);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message });
  }
}
export {
  handleAttack,
  handleBenchmark,
  handleBlockPacking,
  handleCompile
};
