interface HumanLayerConnectorOptions {
    /** Minimum Human Score required (0–144). Default: 20 */
    minScore?: number;
    /** Minimum tier required: 1=Newcomer, 2=Verified, 3=Builder, 4=Elite, 5=Core */
    minTier?: number;
    /** Block wallets with anomaly flag (Guardian Score >= 50). Default: true */
    blockAnomalous?: boolean;
    /** Custom error message shown to unverified users */
    errorMessage?: string;
    /** Your HumanLayer app ID */
    appId?: string;
}
interface HumanLayerResult {
    verified: boolean;
    score: number;
    tier: number;
    tierName: string;
    isGenesis: boolean;
    anomalyFlag: boolean;
    guardianScore: number;
    wallet: string;
}
declare class HumanLayerError extends Error {
    code: string;
    result: HumanLayerResult;
    constructor(message: string, code: string, result: HumanLayerResult);
}
declare function humanlayerConnector(options?: HumanLayerConnectorOptions): {
    id: string;
    name: string;
    type: "humanlayer";
    icon: string;
    setup(): Promise<void>;
    connect(): Promise<{
        accounts: `0x${string}`[];
        chainId: number;
    }>;
    disconnect(): Promise<void>;
    getAccounts(): Promise<readonly `0x${string}`[]>;
    getChainId(): Promise<number>;
    getProvider(): Promise<any>;
    isAuthorized(): Promise<boolean>;
    onAccountsChanged(): void;
    onChainChanged(): void;
    onDisconnect(): void;
};
declare function verifyHuman(wallet: string): Promise<HumanLayerResult>;

export { type HumanLayerConnectorOptions, HumanLayerError, type HumanLayerResult, humanlayerConnector, verifyHuman };
