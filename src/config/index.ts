import { configDotenv } from 'dotenv'
import { type Environments } from '../enums/environments'
import { type AwsSqsResources } from '../enums/awsSqsResources'
import { ServiceNames } from '../enums/services'
import { AwsDynamodbResources } from '../enums/awsDynamodbResources'
import { AwsKeyspacesResources } from '../enums/awsKeyspacesResources'
import { Networks } from '../enums/networks'

configDotenv()

export interface IServiceConfig {
  baseUrl: string
  authConfig?: Record<string, string>
}

export interface IDynamoDbConfig {
  tableName: string
}

export interface IKeyspacesConfig {
  keyspaceName: string
  tableName: string
  serviceUsername: string
  servicePassword: string
}

export interface AppConfig {
  env: Environments
  port: number
  webhookBaseUrl: string
  depthIndexStopLimit: number
  networkIds: Record<Networks, string>
  rpcUrls: Record<string, string>
  etherscanApiKey: string
  serviceConfig: Record<ServiceNames, IServiceConfig>
  quickNode: {
    apiKey: string
  }
  aws: {
    region: string
    accessKeyId: string
    accessKeySecret: string
    resources: {
      sqs: Record<AwsSqsResources, string>
      dynamodb: Record<AwsDynamodbResources, IDynamoDbConfig>
      keyspaces: Record<AwsKeyspacesResources, IKeyspacesConfig>
    }
  }
}

const requiredArg = (name: string, value: string | undefined): string => {
  if (value === '' || value === undefined || value === null) {
    throw new Error(`Missing required argument ${name}`)
  }
  return value
}

const networkIds = {
  [Networks.MAINNET]: '1',
  [Networks.OPTIMISM]: '10',
  [Networks.BNB_SMART_CHAIN]: '56',
  [Networks.GNOSIS_CHAIN]: '100',
  [Networks.POLYGON]: '137',
  [Networks.POLYGON_ZKEVM]: '1101',
  [Networks.BASE]: '8453',
  [Networks.ARBITRUM]: '42161',
  [Networks.CELO]: '42220',
  [Networks.AVALANCHE]: '43114'
}

export const config: AppConfig = {
  env: requiredArg('ENV', process.env.ENV) as Environments,
  port: parseInt(requiredArg('PORT', process.env.PORT), 10),
  webhookBaseUrl: requiredArg('WEBHOOK_BASE_URL', process.env.WEBHOOK_BASE_URL),
  depthIndexStopLimit: parseInt(requiredArg('DEPTH_INDEX_STOP_LIMIT', process.env.DEPTH_INDEX_STOP_LIMIT), 10),
  networkIds,
  rpcUrls: {
    [networkIds[Networks.MAINNET]]: requiredArg('MAINNET_RPC_URL', process.env.MAINNET_RPC_URL),
    [networkIds[Networks.OPTIMISM]]: requiredArg('OPTIMISM_RPC_URL', process.env.OPTIMISM_RPC_URL),
    [networkIds[Networks.BNB_SMART_CHAIN]]: requiredArg('BNB_SMART_CHAIN_RPC_URL', process.env.BNB_SMART_CHAIN_RPC_URL),
    [networkIds[Networks.GNOSIS_CHAIN]]: requiredArg('GNOSIS_CHAIN_RPC_URL', process.env.GNOSIS_CHAIN_RPC_URL),
    [networkIds[Networks.POLYGON]]: requiredArg('POLYGON_RPC_URL', process.env.POLYGON_RPC_URL),
    [networkIds[Networks.POLYGON_ZKEVM]]: requiredArg('POLYGON_ZK_RPC_URL', process.env.POLYGON_ZK_RPC_URL),
    [networkIds[Networks.BASE]]: requiredArg('BASE_RPC_URL', process.env.BASE_RPC_URL),
    [networkIds[Networks.ARBITRUM]]: requiredArg('ARBITRUM_RPC_URL', process.env.ARBITRUM_RPC_URL),
    [networkIds[Networks.CELO]]: requiredArg('CELO_RPC_URL', process.env.CELO_RPC_URL),
    [networkIds[Networks.AVALANCHE]]: requiredArg('AVALANCHE_RPC_URL', process.env.AVALANCHE_RPC_URL)
  },
  etherscanApiKey: requiredArg('ETHERSCAN_API_KEY', process.env.ETHERSCAN_API_KEY),
  quickNode: {
    apiKey: requiredArg('QUICKNODE_API_KEY', process.env.QUICKNODE_API_KEY)
  },
  serviceConfig: {
    [ServiceNames.COINSHIFT_CORE]: {
      baseUrl: requiredArg('COINSHIFT_CORE_BASE_URL', process.env.COINSHIFT_CORE_BASE_URL),
      authConfig: {
        token: requiredArg('COINSHIFT_CORE_AUTH_TOKEN', process.env.COINSHIFT_CORE_AUTH_TOKEN)
      }
    },
    [ServiceNames.RPC_GATEWAY]: {
      baseUrl: requiredArg('INDEXER_NETWORK_BASE_URL', process.env.INDEXER_NETWORK_BASE_URL),
      authConfig: {
        token: requiredArg('INDEXER_NETWORK_AUTH_TOKEN', process.env.INDEXER_NETWORK_AUTH_TOKEN)
      }
    },
    [ServiceNames.BLOCK_EXPLORER_GATEWAY]: {
      baseUrl: requiredArg('INDEXER_NETWORK_BASE_URL', process.env.INDEXER_NETWORK_BASE_URL),
      authConfig: {
        token: requiredArg('INDEXER_NETWORK_AUTH_TOKEN', process.env.INDEXER_NETWORK_AUTH_TOKEN)
      }
    },
    [ServiceNames.COIN_GECKO]: {
      baseUrl: requiredArg('COIN_GECKO_BASE_URL', process.env.COIN_GECKO_BASE_URL),
      authConfig: {
        token: requiredArg('COIN_GECKO_AUTH_TOKEN', process.env.COIN_GECKO_AUTH_TOKEN)
      }
    }
  },
  aws: {
    region: requiredArg('AWS_REGION', process.env.AWS_REGION),
    accessKeyId: requiredArg('AWS_ACCESS_KEY_ID', process.env.AWS_ACCESS_KEY_ID),
    accessKeySecret: requiredArg('AWS_ACCESS_KEY_SECRET', process.env.AWS_ACCESS_KEY_SECRET),
    resources: {
      sqs: {
        EVENT_PROCESSING: requiredArg('EVENT_PROCESSING_QUEUE_URL', process.env.EVENT_PROCESSING_QUEUE_URL),
        COINSHIFT_CORE: requiredArg('COINSHIFT_CORE_QUEUE_URL', process.env.COINSHIFT_CORE_QUEUE_URL)
      },
      dynamodb: {
        [AwsDynamodbResources.QUICKNODE_DESTINATIONS]: {
          tableName: requiredArg('QUICKNODE_DESTINATIONS_TABLE', process.env.QUICKNODE_DESTINATIONS_TABLE)
        },
        [AwsDynamodbResources.QUICKNODE_NOTIFICATIONS]: {
          tableName: requiredArg('QUICKNODE_NOTIFICATIONS_TABLE', process.env.QUICKNODE_NOTIFICATIONS_TABLE)
        }
      },
      keyspaces: {
        [AwsKeyspacesResources.WEBHOOK_EVENTS]: {
          keyspaceName: requiredArg('WEBHOOK_EVENTS_KEYSPACE', process.env.WEBHOOK_EVENTS_KEYSPACE),
          tableName: requiredArg('WEBHOOK_EVENTS_TABLE', process.env.WEBHOOK_EVENTS_TABLE),
          serviceUsername: requiredArg('WEBHOOK_EVENTS_SERVICE_USERNAME', process.env.WEBHOOK_EVENTS_SERVICE_USERNAME),
          servicePassword: requiredArg('WEBHOOK_EVENTS_SERVICE_PASSWORD', process.env.WEBHOOK_EVENTS_SERVICE_PASSWORD)
        }
      }
    }
  }
}
