// @humanlayerlabs/wagmi-connector
// v0.1.0 — HumanLayer wagmi connector
// Gates Web3 apps to verified humans only

const HUMANLAYER_API = 'https://humanlayer-backend-production.up.railway.app'

export interface HumanLayerConnectorOptions {
  /** Minimum Human Score required (0–144). Default: 20 */
  minScore?: number
  /** Minimum tier required: 1=Newcomer, 2=Verified, 3=Builder, 4=Elite, 5=Core */
  minTier?: number
  /** Block wallets with anomaly flag (Guardian Score >= 50). Default: true */
  blockAnomalous?: boolean
  /** Custom error message shown to unverified users */
  errorMessage?: string
  /** Your HumanLayer app ID */
  appId?: string
}

export interface HumanLayerResult {
  verified: boolean
  score: number
  tier: number
  tierName: string
  isGenesis: boolean
  anomalyFlag: boolean
  guardianScore: number
  wallet: string
}

export class HumanLayerError extends Error {
  code: string
  result: HumanLayerResult

  constructor(message: string, code: string, result: HumanLayerResult) {
    super(message)
    this.name = 'HumanLayerError'
    this.code = code
    this.result = result
  }
}

const TIER_NAMES = ['', 'Newcomer', 'Verified', 'Builder', 'Elite', 'Core Human']

async function checkHumanScore(wallet: string): Promise<HumanLayerResult> {
  try {
    const [verifyRes, rankRes] = await Promise.allSettled([
      fetch(`${HUMANLAYER_API}/v1/verify/${wallet.toLowerCase()}`).then((r) => r.json()),
      fetch(`${HUMANLAYER_API}/api/identity/${wallet.toLowerCase()}/rank`).then((r) => r.json()),
    ])

    const verify = verifyRes.status === 'fulfilled' ? verifyRes.value : null
    const rank = rankRes.status === 'fulfilled' ? rankRes.value : null

    if (!verify?.verified) {
      return {
        verified: false,
        score: 0,
        tier: 0,
        tierName: 'Unverified',
        isGenesis: false,
        anomalyFlag: false,
        guardianScore: 0,
        wallet,
      }
    }

    return {
      verified: true,
      score: rank?.score ?? 0,
      tier: rank?.tier ?? 1,
      tierName: TIER_NAMES[rank?.tier ?? 1] ?? 'Verified',
      isGenesis: verify.is_genesis ?? false,
      anomalyFlag: (rank?.guardianScore ?? 0) >= 50,
      guardianScore: rank?.guardianScore ?? 0,
      wallet,
    }
  } catch {
    return {
      verified: false,
      score: 0,
      tier: 0,
      tierName: 'Unverified',
      isGenesis: false,
      anomalyFlag: false,
      guardianScore: 0,
      wallet,
    }
  }
}

export function humanlayerConnector(options: HumanLayerConnectorOptions = {}) {
  const {
    minScore = 20,
    minTier = 1,
    blockAnomalous = true,
    errorMessage,
  } = options

  return {
    id: 'humanlayer',
    name: 'HumanLayer',
    type: 'humanlayer' as const,
    icon: 'https://humanlayer.network/images/humarlayer-logo.jpg',

    async setup() {},

    async connect() {
      if (typeof window === 'undefined') throw new Error('No window')
      const provider = (window as any).ethereum
      if (!provider) throw new Error('No injected provider found. Please install MetaMask.')

      const accounts: string[] = await provider.request({ method: 'eth_requestAccounts' })
      const wallet = accounts[0]

      if (!wallet) throw new Error('No wallet connected')

      const result = await checkHumanScore(wallet)

      if (!result.verified) {
        throw new HumanLayerError(
          errorMessage ?? 'Verification required. Get your Human Score at humanlayer.network',
          'NOT_VERIFIED',
          result
        )
      }

      if (result.score < minScore) {
        throw new HumanLayerError(
          errorMessage ??
            `Human Score too low. Required: ${minScore}. Your score: ${result.score}. Improve at humanlayer.network`,
          'SCORE_TOO_LOW',
          result
        )
      }

      if (result.tier < minTier) {
        throw new HumanLayerError(
          errorMessage ??
            `Tier too low. Required: ${TIER_NAMES[minTier]}. Your tier: ${result.tierName}`,
          'TIER_TOO_LOW',
          result
        )
      }

      if (blockAnomalous && result.anomalyFlag) {
        throw new HumanLayerError(
          errorMessage ?? 'Account flagged as suspicious. Contact support at humanlayer.network',
          'ANOMALY_DETECTED',
          result
        )
      }

      const chainIdHex: string = await provider.request({ method: 'eth_chainId' })
      const chainId = parseInt(chainIdHex, 16)

      return {
        accounts: [wallet as `0x${string}`],
        chainId,
      }
    },

    async disconnect() {},

    async getAccounts(): Promise<readonly `0x${string}`[]> {
      if (typeof window === 'undefined') return []
      const provider = (window as any).ethereum
      if (!provider) return []
      const accounts: string[] = await provider.request({ method: 'eth_accounts' })
      return accounts as `0x${string}`[]
    },

    async getChainId(): Promise<number> {
      if (typeof window === 'undefined') return 8453
      const provider = (window as any).ethereum
      if (!provider) return 8453
      const chainId: string = await provider.request({ method: 'eth_chainId' })
      return parseInt(chainId, 16)
    },

    async getProvider() {
      if (typeof window === 'undefined') throw new Error('No window')
      const provider = (window as any).ethereum
      if (!provider) throw new Error('No injected provider found')
      return provider
    },

    async isAuthorized(): Promise<boolean> {
      try {
        const accounts = await this.getAccounts()
        if (!accounts[0]) return false
        const result = await checkHumanScore(accounts[0])
        return result.verified && result.score >= minScore
      } catch {
        return false
      }
    },

    onAccountsChanged() {},
    onChainChanged() {},
    onDisconnect() {},
  }
}

export async function verifyHuman(wallet: string): Promise<HumanLayerResult> {
  return checkHumanScore(wallet)
}