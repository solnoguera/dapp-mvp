import { ethers } from "ethers";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

// Multiples RPCs for BSC Testnet (fallbacks)
const BSC_TESTNET_RPCS = [
    "https://data-seed-prebsc-1-s1.binance.org:8545/",
    "https://data-seed-prebsc-2-s1.binance.org:8545/",
    "https://data-seed-prebsc-1-s2.binance.org:8545/",
    "https://data-seed-prebsc-2-s2.binance.org:8545/",
    "https://data-seed-prebsc-1-s3.binance.org:8545/",
    "https://bsc-testnet.public.blastapi.io",
    "https://bsc-testnet-rpc.publicnode.com"
];
// Multiples RPCs for BSC Mainnet (fallbacks)
const BSC_MAINNET_RPCS = [
    "https://bsc-dataseed.binance.org/",
    "https://bsc-dataseed1.defibit.io/",
    "https://bsc-dataseed1.ninicoin.io/",
    "https://bsc-dataseed2.defibit.io/",
    "https://bsc-dataseed3.defibit.io/",
    "https://bsc-dataseed4.defibit.io/"
];

const TEST_NETWORK_CONFIG = {
    chain_id: "0x61",
    error_msg: "Please select Binance Testnet",
    rpcs: BSC_TESTNET_RPCS
};

const MAIN_NETWORK_CONFIG = {
    chain_id: "0x38",
    error_msg: "Please select Binance Mainnet",
    rpcs: BSC_MAINNET_RPCS
};

const NETWORK_CONFIG = process.env.NODE_ENV === "production" ? MAIN_NETWORK_CONFIG : TEST_NETWORK_CONFIG;
const USDT_ADDRESS = "0x55d398326f99059fF775485246999027B3197955"; // USDT in BSC Mainnet
const USDT_TESTNET = "0x337610d27c682E347C9cD60BD4b3b107C9d34dDd"; // USDT in BSC Testnet
const USDT_ABI = [
    "function balanceOf(address owner) external view returns (uint256)",
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) external view returns (uint256)",
    "function decimals() external view returns (uint8)",
    "function transfer(address to, uint256 amount) external returns (bool)"
];

const customState = {
    CONNECTED: "CONNECTED",
    DISCONNECTED: "DISCONNECTED",
    CONNECTING: "CONNECTING",
    DISCONNECTING: "DISCONNECTING",
}

const useWeb3 = () => {
    const userAddress = localStorage.getItem("userAddress");
    const balanceBNB = localStorage.getItem("balanceBNB");
    const balanceUSDT = localStorage.getItem("balanceUSDT");
    const [state, setState] = useState(userAddress ? customState.CONNECTED : customState.DISCONNECTED);


    const approveNetwork = async () => {
        return new Promise(async (resolve) => {
            const chainId = NETWORK_CONFIG.chain_id;
            const networks = {
                "0x61": {
                    chainName: "Binance Test Network",
                    rpcUrls: ["https://data-seed-prebsc-1-s1.binance.org:8545/"],
                    blockExplorerUrls: ["https://testnet.bscscan.com/"],
                },
                "0x38": {
                    chainName: "Binance Mainnet",
                    rpcUrls: ["https://bsc-dataseed.binance.org/"],
                    blockExplorerUrls: ["https://bscscan.com/"],
                },
            };

            try {
                await window.ethereum.request({
                    method: "wallet_switchEthereumChain",
                    params: [{ chainId }],
                });
                return resolve(true);
            } catch (error) {
                if (error.code === 4902 && networks[chainId]) {
                    try {
                        await window.ethereum.request({
                            method: "wallet_addEthereumChain",
                            params: [
                                {
                                    chainId,
                                    ...networks[chainId],
                                    iconUrls: ["https://www.logo.wine/a/logo/Binance/Binance-Icon-Logo.wine.svg"],
                                    nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
                                },
                            ],
                        });
                        return resolve(true);
                    } catch (addError) {
                        console.error(addError);
                    }
                }
            }
            resolve(false);
        });
    };

    // Function to create provider with automatic fallback
    // Uses multiple BSC RPCs for greater reliability
    // IMPORTANT: Only for READ operations (balances, contract info, etc.)
    // For TRANSACTIONS always use MetaMask provider with signer
    const createRobustProvider = async () => {
        const isMainnet = process.env.NODE_ENV === "production";
        const rpcUrls = isMainnet ? BSC_MAINNET_RPCS : BSC_TESTNET_RPCS;

        for (let i = 0; i < rpcUrls.length; i++) {
            try {
                const provider = new ethers.JsonRpcProvider(rpcUrls[i]);
                // Test the connection
                await provider.getBlockNumber();
                return provider;
            } catch (error) {
                console.warn(`❌ RPC ${i + 1}/${rpcUrls.length} failed:`, rpcUrls[i], error.message);
                if (i === rpcUrls.length - 1) {
                    throw new Error("All RPC providers are failing. Try again later.");
                }
            }
        }
    }

    const getUSDTContract = async () => {
        const provider = await createRobustProvider();
        const network = await provider.getNetwork();

        // Select USDT address according to the network (56 for Mainnet, 97 for Testnet)
        const usdtAddress = Number(network.chainId) === 56 ? USDT_ADDRESS : USDT_TESTNET;

        return new ethers.Contract(usdtAddress, USDT_ABI, provider);
    }

    // Function to get USDT balance of the user
    const getUSDTBalance = async (userAddress: string) => {
        try {
            const usdt = await getUSDTContract();
            const balance = await usdt.balanceOf(userAddress);
            const decimals = await usdt.decimals();

            return ethers.formatUnits(balance, decimals);
        } catch (error) {
            console.error("Error getting USDT balance:", error);
            throw error;
        }
    }

    // Function to get BNB balance of the user
    const getBNBBalance = async (userAddress: string) => {
        try {
            const provider = await createRobustProvider();
            const balance = await provider.getBalance(userAddress);

            return ethers.formatEther(balance);
        } catch (error) {
            console.error("Error getting BNB balance:", error);
            throw error;
        }
    }

    const handleConnectWallet = async () => {
        if (typeof window.ethereum === "undefined") {
            toast({ title: "Please install MetaMask" });
            return;
        }

        try {
            setState(customState.CONNECTING);
            await approveNetwork();
            const provider = new ethers.BrowserProvider(window.ethereum);
            const accounts = await provider.send("eth_requestAccounts", []);
            const account = accounts[0];
            const balance = await getBNBBalance(account);
            const balanceUSDT = await getUSDTBalance(account);
            toast({ title: `Connected to MetaMask: ${account}. Balance BNB: ${balance}. Balance USDT: ${balanceUSDT}` });
            // save to local storage
            localStorage.setItem("userAddress", account);
            localStorage.setItem("balanceBNB", balance);
            localStorage.setItem("balanceUSDT", balanceUSDT);
            setState(customState.CONNECTED);
            setWalletListeners();
        } catch (error) {
            console.error("Error connecting to MetaMask:", error);
            const errorMessage =
                error.code === -32002
                    ? "Processing connection with the wallet, open Metamask."
                    : error.code === 4001
                        ? "Connection with Metamask rejected"
                        : error.message;
            toast({
                title: `Error MetaMask: \n${errorMessage}`
            });
            handleDisconnectWallet();
            setState(customState.DISCONNECTED);
        }
    }

    const handleDisconnectWallet = async () => {
        setState(customState.DISCONNECTING);
        localStorage.removeItem("userAddress");
        localStorage.removeItem("balanceBNB");
        localStorage.removeItem("balanceUSDT");
        setState(customState.DISCONNECTED);
    }

    const setWalletListeners = async () => {
        if (typeof window.ethereum === "undefined" || !userAddress) {
            return;
        }
        // We force the network to be the correct one
        await approveNetwork();

        // Add the accountsChanged listener
        window.ethereum.on("accountsChanged", async (accounts: string[]) => {
            if (!accounts || accounts.length === 0) {
                localStorage.removeItem("userAddress");
                localStorage.removeItem("balanceBNB");
                localStorage.removeItem("balanceUSDT");
                toast({ title: "Disconnected from MetaMask" });
                setTimeout(() => {
                    window.location.reload();
                }, 2000);
            } else {
                const newAccount = accounts[0];
                try {
                    const newBalance = await getBNBBalance(newAccount);
                    const balanceUSDT = await getUSDTBalance(newAccount);
                    localStorage.setItem("userAddress", newAccount);
                    localStorage.setItem("balanceBNB", newBalance);
                    localStorage.setItem("balanceUSDT", balanceUSDT);
                    toast({ title: `Connected to a new account in MetaMask: ${newAccount}` });
                    setTimeout(() => {
                        window.location.reload();
                    }, 2000);
                } catch (error) {
                    console.error("Error getting new balance:", error);
                }
            }
        });

        // Add error handler for the event
        window.ethereum.on("error", (error) => {
            console.error("MetaMask error:", error);
        });

        window.ethereum.on("chainChanged", async () => {
            window.location.reload();
        });
    };

    return {
        isConnecting: state === customState.CONNECTING,
        isConnected: state === customState.CONNECTED,
        isDisconnecting: state === customState.DISCONNECTING,
        isDisconnected: state === customState.DISCONNECTED,
        userAddress,
        shortAddress: userAddress ? `${userAddress.slice(0, 6)}...${userAddress.slice(-4)}` : "",
        balanceBNB,
        balanceUSDT,
        handleConnectWallet,
        handleDisconnectWallet,
        setWalletListeners
    };
};

export default useWeb3;
