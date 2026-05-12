"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  HumanLayerError: () => HumanLayerError,
  humanlayerConnector: () => humanlayerConnector,
  verifyHuman: () => verifyHuman
});
module.exports = __toCommonJS(index_exports);
var HUMANLAYER_API = "https://humanlayer-backend-production.up.railway.app";
var HumanLayerError = class extends Error {
  constructor(message, code, result) {
    super(message);
    this.name = "HumanLayerError";
    this.code = code;
    this.result = result;
  }
};
var TIER_NAMES = ["", "Newcomer", "Verified", "Builder", "Elite", "Core Human"];
async function checkHumanScore(wallet) {
  try {
    const [verifyRes, rankRes] = await Promise.allSettled([
      fetch(`${HUMANLAYER_API}/v1/verify/${wallet.toLowerCase()}`).then((r) => r.json()),
      fetch(`${HUMANLAYER_API}/api/identity/${wallet.toLowerCase()}/rank`).then((r) => r.json())
    ]);
    const verify = verifyRes.status === "fulfilled" ? verifyRes.value : null;
    const rank = rankRes.status === "fulfilled" ? rankRes.value : null;
    if (!verify?.verified) {
      return {
        verified: false,
        score: 0,
        tier: 0,
        tierName: "Unverified",
        isGenesis: false,
        anomalyFlag: false,
        guardianScore: 0,
        wallet
      };
    }
    return {
      verified: true,
      score: rank?.score ?? 0,
      tier: rank?.tier ?? 1,
      tierName: TIER_NAMES[rank?.tier ?? 1] ?? "Verified",
      isGenesis: verify.is_genesis ?? false,
      anomalyFlag: (rank?.guardianScore ?? 0) >= 50,
      guardianScore: rank?.guardianScore ?? 0,
      wallet
    };
  } catch {
    return {
      verified: false,
      score: 0,
      tier: 0,
      tierName: "Unverified",
      isGenesis: false,
      anomalyFlag: false,
      guardianScore: 0,
      wallet
    };
  }
}
function humanlayerConnector(options = {}) {
  const {
    minScore = 20,
    minTier = 1,
    blockAnomalous = true,
    errorMessage
  } = options;
  return {
    id: "humanlayer",
    name: "HumanLayer",
    type: "humanlayer",
    icon: "https://humanlayer.network/images/humarlayer-logo.jpg",
    async setup() {
    },
    async connect() {
      if (typeof window === "undefined") throw new Error("No window");
      const provider = window.ethereum;
      if (!provider) throw new Error("No injected provider found. Please install MetaMask.");
      const accounts = await provider.request({ method: "eth_requestAccounts" });
      const wallet = accounts[0];
      if (!wallet) throw new Error("No wallet connected");
      const result = await checkHumanScore(wallet);
      if (!result.verified) {
        throw new HumanLayerError(
          errorMessage ?? "Verification required. Get your Human Score at humanlayer.network",
          "NOT_VERIFIED",
          result
        );
      }
      if (result.score < minScore) {
        throw new HumanLayerError(
          errorMessage ?? `Human Score too low. Required: ${minScore}. Your score: ${result.score}. Improve at humanlayer.network`,
          "SCORE_TOO_LOW",
          result
        );
      }
      if (result.tier < minTier) {
        throw new HumanLayerError(
          errorMessage ?? `Tier too low. Required: ${TIER_NAMES[minTier]}. Your tier: ${result.tierName}`,
          "TIER_TOO_LOW",
          result
        );
      }
      if (blockAnomalous && result.anomalyFlag) {
        throw new HumanLayerError(
          errorMessage ?? "Account flagged as suspicious. Contact support at humanlayer.network",
          "ANOMALY_DETECTED",
          result
        );
      }
      const chainIdHex = await provider.request({ method: "eth_chainId" });
      const chainId = parseInt(chainIdHex, 16);
      return {
        accounts: [wallet],
        chainId
      };
    },
    async disconnect() {
    },
    async getAccounts() {
      if (typeof window === "undefined") return [];
      const provider = window.ethereum;
      if (!provider) return [];
      const accounts = await provider.request({ method: "eth_accounts" });
      return accounts;
    },
    async getChainId() {
      if (typeof window === "undefined") return 8453;
      const provider = window.ethereum;
      if (!provider) return 8453;
      const chainId = await provider.request({ method: "eth_chainId" });
      return parseInt(chainId, 16);
    },
    async getProvider() {
      if (typeof window === "undefined") throw new Error("No window");
      const provider = window.ethereum;
      if (!provider) throw new Error("No injected provider found");
      return provider;
    },
    async isAuthorized() {
      try {
        const accounts = await this.getAccounts();
        if (!accounts[0]) return false;
        const result = await checkHumanScore(accounts[0]);
        return result.verified && result.score >= minScore;
      } catch {
        return false;
      }
    },
    onAccountsChanged() {
    },
    onChainChanged() {
    },
    onDisconnect() {
    }
  };
}
async function verifyHuman(wallet) {
  return checkHumanScore(wallet);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  HumanLayerError,
  humanlayerConnector,
  verifyHuman
});
