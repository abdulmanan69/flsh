// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title FlashUSD - a deployable 6-decimal BEP-20 that renders like USDT in wallets
contract FlashUSD {
    string public name;
    string public symbol;
    uint8 public immutable decimals;
    uint256 public totalSupply;

    address public owner;
    address public feeTo;
    uint16 public taxBps;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => bool) public isExcludedFromTax;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event OwnershipTransferred(address indexed from, address indexed to);
    event TaxUpdated(uint16 bps);
    event FeeToUpdated(address indexed to);
    event ExcludedFromTax(address indexed account, bool excluded);

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    constructor(
        string memory n,
        string memory s,
        uint256 supply,
        address to,
        uint16 tax,
        uint8 dec
    ) {
        require(to != address(0), "mint to zero");
        require(tax <= 1000, "tax over 10%");
        require(dec <= 18, "decimals over 18");
        name = n;
        symbol = s;
        decimals = dec;
        owner = msg.sender;
        feeTo = msg.sender;
        taxBps = tax;
        isExcludedFromTax[msg.sender] = true;
        isExcludedFromTax[to] = true;
        _mint(to, supply);
    }

    function _mint(address to, uint256 amt) internal {
        require(to != address(0), "mint to zero");
        totalSupply += amt;
        balanceOf[to] += amt;
        emit Transfer(address(0), to, amt);
    }

    function mint(address to, uint256 amt) external onlyOwner {
        _mint(to, amt);
    }

    function burn(uint256 amt) external {
        require(balanceOf[msg.sender] >= amt, "balance");
        balanceOf[msg.sender] -= amt;
        totalSupply -= amt;
        emit Transfer(msg.sender, address(0), amt);
    }

    function setTax(uint16 bps) external onlyOwner {
        require(bps <= 1000, "max 10%");
        taxBps = bps;
        emit TaxUpdated(bps);
    }

    function setFeeTo(address f) external onlyOwner {
        require(f != address(0), "zero");
        feeTo = f;
        emit FeeToUpdated(f);
    }

    function setExcludedFromTax(address a, bool v) external onlyOwner {
        isExcludedFromTax[a] = v;
        emit ExcludedFromTax(a, v);
    }

    function renounce() external onlyOwner {
        emit OwnershipTransferred(owner, address(0));
        owner = address(0);
    }

    function transferOwnership(address n) external onlyOwner {
        require(n != address(0), "zero");
        emit OwnershipTransferred(owner, n);
        owner = n;
    }

    function transfer(address to, uint256 amt) external returns (bool) {
        _transfer(msg.sender, to, amt);
        return true;
    }

    function _transfer(address f, address t, uint256 amt) internal {
        require(t != address(0), "transfer to zero");
        require(balanceOf[f] >= amt, "balance");
        uint256 fee;
        if (taxBps > 0 && !isExcludedFromTax[f] && !isExcludedFromTax[t]) {
            fee = (amt * taxBps) / 10000;
        }
        balanceOf[f] -= amt;
        balanceOf[t] += amt - fee;
        emit Transfer(f, t, amt - fee);
        if (fee > 0) {
            balanceOf[feeTo] += fee;
            emit Transfer(f, feeTo, fee);
        }
    }

    function approve(address sp, uint256 amt) external returns (bool) {
        allowance[msg.sender][sp] = amt;
        emit Approval(msg.sender, sp, amt);
        return true;
    }

    function transferFrom(address f, address t, uint256 amt) external returns (bool) {
        uint256 a = allowance[f][msg.sender];
        require(a >= amt, "allowance");
        if (a != type(uint256).max) {
            allowance[f][msg.sender] = a - amt;
        }
        _transfer(f, t, amt);
        return true;
    }
}