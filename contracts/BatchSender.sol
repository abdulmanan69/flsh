// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20B {
    function transferFrom(address, address, uint256) external returns (bool);
    function balanceOf(address) external view returns (uint256);
}

/// @title BatchSender - disperse tokens or native coin to many addresses in one tx
contract BatchSender {
    event Dispersed(address indexed token, address indexed from, uint256 count);
    event DispersedNative(address indexed from, uint256 count);

    error LengthMismatch();
    error TransferFailed(uint256 index);
    error NativeFailed(uint256 index);
    error NoValue();

    /// @notice Pull `amt[i]` of `token` from caller to each `to[i]`. Caller must approve first.
    function disperseToken(address token, address[] calldata to, uint256[] calldata amt) external {
        uint256 n = to.length;
        if (n != amt.length) revert LengthMismatch();
        for (uint256 i; i < n; ) {
            if (!IERC20B(token).transferFrom(msg.sender, to[i], amt[i])) {
                revert TransferFailed(i);
            }
            unchecked { ++i; }
        }
        emit Dispersed(token, msg.sender, n);
    }

    /// @notice Send `amt[i]` native coin to each `to[i]`. msg.value must cover the sum.
    function disperseEther(address[] calldata to, uint256[] calldata amt) external payable {
        uint256 n = to.length;
        if (n != amt.length) revert LengthMismatch();
        if (msg.value == 0) revert NoValue();
        for (uint256 i; i < n; ) {
            (bool ok, ) = payable(to[i]).call{value: amt[i]}("");
            if (!ok) revert NativeFailed(i);
            unchecked { ++i; }
        }
        emit DispersedNative(msg.sender, n);
    }

    /// @notice Same amounts to every address. Convenience for gas funding.
    function disperseEtherEqual(address[] calldata to, uint256 amt) external payable {
        uint256 n = to.length;
        if (msg.value < amt * n) revert NoValue();
        for (uint256 i; i < n; ) {
            (bool ok, ) = payable(to[i]).call{value: amt}("");
            if (!ok) revert NativeFailed(i);
            unchecked { ++i; }
        }
        emit DispersedNative(msg.sender, n);
    }

    receive() external payable {}
}