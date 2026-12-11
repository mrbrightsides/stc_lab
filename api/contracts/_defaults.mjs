globalThis.__STC_BUNDLED_SOL__ = {"SmartReservation.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.20;\r\n\r\ncontract SmartReservation {\r\n    address public owner;\r\n\r\n    struct Booking {\r\n        address user;\r\n        string nama;\r\n        string tanggal;\r\n        string hotel;\r\n        uint256 timestamp;\r\n        bool verified;\r\n    }\r\n\r\n    mapping(string => Booking) public bookingsById;\r\n    mapping(address => string[]) public myBookingIds;\r\n\r\n    event Booked(string bookingId, address indexed user, string nama, string tanggal, string hotel);\r\n    event Verified(string bookingId);\r\n\r\n    constructor() {\r\n        owner = msg.sender;\r\n    }\r\n\r\n    function makeReservation(\r\n        string memory bookingId,\r\n        string memory nama,\r\n        string memory tanggal,\r\n        string memory hotel\r\n    ) public {\r\n        require(bookingsById[bookingId].timestamp == 0, \"Booking ID already exists\");\r\n\r\n        bookingsById[bookingId] = Booking({\r\n            user: msg.sender,\r\n            nama: nama,\r\n            tanggal: tanggal,\r\n            hotel: hotel,\r\n            timestamp: block.timestamp,\r\n            verified: false\r\n        });\r\n\r\n        myBookingIds[msg.sender].push(bookingId);\r\n\r\n        emit Booked(bookingId, msg.sender, nama, tanggal, hotel);\r\n    }\r\n\r\n    function verifyBooking(string memory bookingId) public {\r\n        require(msg.sender == owner, \"Only owner can verify booking\");\r\n        require(bookingsById[bookingId].timestamp != 0, \"Booking not found\");\r\n\r\n        bookingsById[bookingId].verified = true;\r\n\r\n        emit Verified(bookingId);\r\n    }\r\n\r\n    function getMyBookings() public view returns (Booking[] memory) {\r\n        string[] memory ids = myBookingIds[msg.sender];\r\n        Booking[] memory result = new Booking[](ids.length);\r\n\r\n        for (uint i = 0; i < ids.length; i++) {\r\n            result[i] = bookingsById[ids[i]];\r\n        }\r\n\r\n        return result;\r\n    }\r\n\r\n    function getBookingById(string memory bookingId) public view returns (Booking memory) {\r\n        return bookingsById[bookingId];\r\n    }\r\n}","TourEscrow.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.0;\r\n\r\nabstract contract TourEscrow {\r\n    struct Service { address merchant; uint amount; bool paid; }\r\n    mapping(uint => Service) public services;\r\n    address public tourist;\r\n    uint public totalPaid;\r\n    uint public maxServices;  // <-- Added missing variable\r\n    uint public tripEndTime;  // <-- Added missing variable\r\n\r\n    // Mark functions as `virtual` for overriding\r\n    function triggerEvent(uint serviceIdx) public virtual {\r\n        require(serviceIdx < maxServices, \"Invalid service index\");\r\n        Service storage service = services[serviceIdx];\r\n        require(!service.paid, \"Already paid\");\r\n        service.paid = true;\r\n        payable(service.merchant).transfer(service.amount);\r\n    }\r\n\r\n    function finalize() public virtual {\r\n        require(block.timestamp > tripEndTime, \"Too early to finalize\");\r\n        payable(tourist).transfer(address(this).balance);\r\n    }\r\n\r\n    // Optional: Mark unimplemented functions as `abstract` (if needed)\r\n    // function bookPackage(...) public payable virtual;\r\n}\r\n\r\ncontract MyTourEscrow is TourEscrow {\r\n    // Override with `override` keyword\r\n    function triggerEvent(uint serviceIdx) public override {\r\n        // Custom implementation\r\n        super.triggerEvent(serviceIdx); // Optional: Call parent logic\r\n    }\r\n\r\n    function finalize() public override {\r\n        // Custom implementation\r\n        super.finalize(); // Optional: Call parent logic\r\n    }\r\n}","TourPackageEscrow.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.0;\r\n\r\ncontract TourPackageEscrow {\r\n    // State variables must be inside the contract\r\n    address public owner;\r\n    address public tourist;\r\n\r\n    struct Service {\r\n        address payable merchant;\r\n        uint256 paymentAmount;\r\n        bool paid;\r\n        bool completed;\r\n    }\r\n\r\n    Service[] public services;\r\n    uint256 public totalDeposit;\r\n    bool public initialized;\r\n    bool public finalized;\r\n\r\n    constructor() {\r\n        owner = msg.sender;\r\n    }\r\n    \r\n    // Initialize contract with merchant addresses and nominal payment\r\n    function setPackage(address[] memory _merchants, uint256[] memory _amounts, address _tourist) public payable {\r\n        require(!initialized, \"Already initialized\");\r\n        require(msg.value > 0, \"Deposit required\");\r\n        require(_merchants.length == _amounts.length, \"Invalid input\");\r\n        totalDeposit = msg.value;\r\n        tourist = _tourist;\r\n        for(uint i=0; i<_merchants.length; i++){\r\n            services.push(Service(payable(_merchants[i]), _amounts[i], false, false));\r\n        }\r\n        initialized = true;\r\n    }\r\n    \r\n    // Handler to simulate event, mark as completed, then pay merchant\r\n    function completeActivity(uint serviceIdx) public {\r\n        require(msg.sender == tourist, \"Only tourist can trigger\");\r\n        require(serviceIdx < services.length, \"Invalid service\");\r\n        Service storage svc = services[serviceIdx];\r\n        require(!svc.completed, \"Already completed\");\r\n        svc.completed = true;\r\n        svc.paid = true;\r\n        (bool sent, ) = svc.merchant.call{value: svc.paymentAmount}(\"\");\r\n        require(sent, \"Failed to send\");\r\n    }\r\n    \r\n    // Finalize: tourist finishes journey; reward logic or refund left over\r\n    function finalizeJourney() public {\r\n        require(msg.sender == tourist, \"Only tourist\");\r\n        finalized = true;\r\n        // Optionally send remaining funds if ada\r\n        uint256 remain = address(this).balance;\r\n        if(remain > 0) {\r\n            (bool sent, ) = tourist.call{value: remain}(\"\");\r\n            require(sent, \"Refund failed\");\r\n        }\r\n    }\r\n    \r\n    // Lihat layanan & status untuk check via dApp\r\n    function getService(uint idx) public view returns (address merchant, uint amt, bool paid, bool done) {\r\n        Service storage svc = services[idx];\r\n        return (svc.merchant, svc.paymentAmount, svc.paid, svc.completed);\r\n    }\r\n}\r\n","TraceabilityTransaction.sol":"// SPDX-License-Identifier: MIT\r\npragma solidity ^0.8.20;\r\n\r\ncontract TraceabilityTransaction {\r\n\r\n    struct TransactionRecord {\r\n        uint256 id;\r\n        address sender;\r\n        string transactionType;\r\n        string referenceNode;\r\n        uint256 amount;\r\n        string metadataHash;\r\n        uint256 timestamp;\r\n    }\r\n\r\n    uint256 public transactionCount;\r\n\r\n    mapping(uint256 => TransactionRecord) public transactions;\r\n\r\n    event TransactionRecorded(\r\n        uint256 indexed id,\r\n        address indexed sender,\r\n        string transactionType,\r\n        string referenceNode,\r\n        uint256 amount\r\n    );\r\n\r\n    function recordTransaction(\r\n        string memory _transactionType,\r\n        string memory _referenceNode,\r\n        uint256 _amount,\r\n        string memory _metadataHash\r\n    ) public {\r\n\r\n        transactionCount++;\r\n\r\n        transactions[transactionCount] = TransactionRecord({\r\n            id: transactionCount,\r\n            sender: msg.sender,\r\n            transactionType: _transactionType,\r\n            referenceNode: _referenceNode,\r\n            amount: _amount,\r\n            metadataHash: _metadataHash,\r\n            timestamp: block.timestamp\r\n        });\r\n\r\n        emit TransactionRecorded(\r\n            transactionCount,\r\n            msg.sender,\r\n            _transactionType,\r\n            _referenceNode,\r\n            _amount\r\n        );\r\n    }\r\n\r\n    function getTransaction(uint256 _id)\r\n        public\r\n        view\r\n        returns (\r\n            uint256,\r\n            address,\r\n            string memory,\r\n            string memory,\r\n            uint256,\r\n            string memory,\r\n            uint256\r\n        )\r\n    {\r\n        TransactionRecord memory trx = transactions[_id];\r\n\r\n        return (\r\n            trx.id,\r\n            trx.sender,\r\n            trx.transactionType,\r\n            trx.referenceNode,\r\n            trx.amount,\r\n            trx.metadataHash,\r\n            trx.timestamp\r\n        );\r\n    }\r\n}\r\n"};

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
function getV2SourceFiles() {
  return [
    {
      key: "SmartReservationV2",
      fileName: "SmartReservationV2.sol",
      source: HARDENED_V2_SOURCES.SmartReservationV2
    },
    {
      key: "TourEscrowV2",
      fileName: "TourEscrowV2.sol",
      source: HARDENED_V2_SOURCES.TourEscrowV2
    },
    {
      key: "TourPackageEscrowV2",
      fileName: "TourPackageEscrowV2.sol",
      source: HARDENED_V2_SOURCES.TourPackageEscrowV2
    },
    {
      key: "TraceabilityTransactionV2",
      fileName: "TraceabilityTransactionV2.sol",
      source: HARDENED_V2_SOURCES.TraceabilityTransactionV2
    }
  ];
}

// server/vercelDefaultsHandler.ts
function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}
function handleDefaults(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method && req.method !== "GET") {
    sendJson(res, 405, { ok: false, error: "Method not allowed" });
    return;
  }
  try {
    sendJson(res, 200, {
      ok: true,
      contracts: Object.values(getDefaultV1Contracts()),
      reconstructed: Object.values(RECONSTRUCTED_V1_CONTRACTS),
      v2Sources: getV2SourceFiles()
    });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message });
  }
}
export {
  handleDefaults
};
