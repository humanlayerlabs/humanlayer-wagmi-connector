\# @humanlayerlabs/wagmi-connector



Gate your Web3 app to verified humans only. Drop-in wagmi connector powered by \[HumanLayer](https://humanlayer.network).



\## Install



```bash

npm install @humanlayerlabs/wagmi-connector

```



\## Usage



```ts

import { createConfig } from 'wagmi'

import { base } from 'wagmi/chains'

import { injected, walletConnect } from 'wagmi/connectors'

import { humanlayerConnector } from '@humanlayerlabs/wagmi-connector'



export const config = createConfig({

&#x20; chains: \[base],

&#x20; connectors: \[

&#x20;   injected(),

&#x20;   walletConnect({ projectId: 'YOUR\_PROJECT\_ID' }),

&#x20;   humanlayerConnector({

&#x20;     minScore: 60,         // Require Builder tier (0-144)

&#x20;     blockAnomalous: true  // Block Guardian-flagged accounts

&#x20;   }),

&#x20; ],

})

```



\## How it works



1\. User connects their wallet as normal

2\. HumanLayer silently checks their Human Score (\~200ms)

3\. Score meets threshold → connection succeeds

4\. Score fails → `HumanLayerError` thrown with redirect to humanlayer.network



\## Options



| Option | Type | Default | Description |

|--------|------|---------|-------------|

| `minScore` | number | 20 | Minimum Human Score (0–144) |

| `minTier` | number | 1 | Minimum tier (1=Newcomer, 2=Verified, 3=Builder, 4=Elite, 5=Core) |

| `blockAnomalous` | boolean | true | Block accounts flagged by AI Guardian |

| `errorMessage` | string | — | Custom error message for blocked users |

| `appId` | string | — | Your HumanLayer app ID |



\## Error handling



```ts

import { HumanLayerError } from '@humanlayerlabs/wagmi-connector'



const { connect } = useConnect({

&#x20; mutation: {

&#x20;   onError(error) {

&#x20;     if (error instanceof HumanLayerError) {

&#x20;       switch (error.code) {

&#x20;         case 'NOT\_VERIFIED':

&#x20;           // Redirect to humanlayer.network

&#x20;           break

&#x20;         case 'SCORE\_TOO\_LOW':

&#x20;           // Show score requirement

&#x20;           console.log(error.result.score) // current score

&#x20;           break

&#x20;         case 'ANOMALY\_DETECTED':

&#x20;           // Account flagged as suspicious

&#x20;           break

&#x20;         case 'TIER\_TOO\_LOW':

&#x20;           // Tier requirement not met

&#x20;           break

&#x20;       }

&#x20;     }

&#x20;   }

&#x20; }

})

```



\## Tier reference



| Score | Tier | Use case |

|-------|------|----------|

| 0–19 | Newcomer | Basic access, block bots |

| 20–59 | Verified | Standard communities |

| 60–89 | Builder | DAOs, dev tools |

| 90–119 | Elite | High-value governance |

| 120–144 | Core Human | Maximum trust |



\## Links



\- \[HumanLayer](https://humanlayer.network)

\- \[Docs](https://docs.humanlayer.network)

\- \[GitHub](https://github.com/humanlayerlabs)



\## License



MIT

