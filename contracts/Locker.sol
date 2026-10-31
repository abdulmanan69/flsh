// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20L {
    function transferFrom(address, address, uint256) external returns (bool);
    function transfer(address, uint256) external returns (bool);
}

/// @title Locker - time-locks LP (or any BEP-20) tokens, publicly verifiable
contract Locker {
    struct Lock {
        address token;
        address owner;
        uint256 amount;
        uint256 unlockAt;
        bool withdrawn;
    }

    mapping(uint256 => Lock) public locks;
    mapping(address => uint256[]) private _byOwner;
    uint256 public nextId;

    event Locked(uint256 indexed id, address indexed token, address indexed owner, uint256 amount, uint256 unlockAt);
    event Extended(uint256 indexed id, uint256 newUnlockAt);
    event Withdrawn(uint256 indexed id, address indexed owner, uint256 amount);

    error PastUnlock();
    error ZeroAmount();
    error NotOwner();
    error StillLocked();
    error AlreadyWithdrawn();
    error TransferFailed();
    error CannotShorten();

    uint256 private _guard = 1;
    modifier nonReentrant() {
        require(_guard == 1, "reentrant");
        _guard = 2;
        _;
        _guard = 1;
    }

    /// @notice Lock `amount` of `token` until `unlockAt` (unix seconds). Caller must approve first.
    function lock(address token, uint256 amount, uint256 unlockAt) external nonReentrant returns (uint256 id) {
        if (unlockAt <= block.timestamp) revert PastUnlock();
        if (amount == 0) revert ZeroAmount();
        if (!IERC20L(token).transferFrom(msg.sender, address(this), amount)) revert TransferFailed();

        id = nextId++;
        locks[id] = Lock(token, msg.sender, amount, unlockAt, false);
        _byOwner[msg.sender].push(id);
        emit Locked(id, token, msg.sender, amount, unlockAt);
    }

    /// @notice Push an existing lock's unlock time further out. Cannot shorten.
    function extend(uint256 id, uint256 newUnlockAt) external {
        Lock storage l = locks[id];
        if (msg.sender != l.owner) revert NotOwner();
        if (l.withdrawn) revert AlreadyWithdrawn();
        if (newUnlockAt <= l.unlockAt) revert CannotShorten();
        l.unlockAt = newUnlockAt;
        emit Extended(id, newUnlockAt);
    }

    function unlock(uint256 id) external nonReentrant {
        Lock storage l = locks[id];
        if (msg.sender != l.owner) revert NotOwner();
        if (l.withdrawn) revert AlreadyWithdrawn();
        if (block.timestamp < l.unlockAt) revert StillLocked();

        uint256 amt = l.amount;
        l.amount = 0;
        l.withdrawn = true;
        if (!IERC20L(l.token).transfer(l.owner, amt)) revert TransferFailed();
        emit Withdrawn(id, l.owner, amt);
    }

    function locksOf(address who) external view returns (uint256[] memory) {
        return _byOwner[who];
    }

    function lockCount() external view returns (uint256) {
        return nextId;
    }
}