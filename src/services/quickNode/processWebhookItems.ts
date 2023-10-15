import { getWebhookEvent } from '../../repositories/webhookevents'
// import { logger } from '../../commons/logger'
// import { type ITransactionReceiptLog } from '../../interfaces/transactionLog'
import {
  ERC1155_APPROVE_FOR_ALL,
  ERC1155_TRANSFER_BATCH,
  ERC1155_TRANSFER_SINGLE,
  ERC20_APPROVE,
  ERC20_TRANSFER,
  ERC721_APPROVE,
  ERC721_APPROVE_FOR_ALL,
  ERC721_TRANSFER,
  SAFE_ETH_RECEIVED,
  SAFE_EXECUTION_FAILURE,
  SAFE_EXECUTION_SUCCESS,
  SAFE_MODULE_EXECUTION_FAILURE,
  SAFE_MODULE_EXECUTION_SUCCESS
} from '../../constants/events'
import { accountExists } from '../accountService'
// import { tokenExists } from '../tokenService'
import { sendMessagesToQueue } from '../../commons/aws/sqs'
import { config } from '../../config'
import { logger } from '../../commons/logger'

interface IWebhookEventMinified {
  networkId: string
  transactionHash: string
}

export const processWebhookItems = async (request: IWebhookEventMinified): Promise<void> => {
  try {
    const { networkId, transactionHash } = request

    // get from keyspace
    const event = await getWebhookEvent(networkId, transactionHash)

    const { receipt } = event

    const accountsInvolved = new Set<string>()
    receipt.logs.forEach((log) => {
      switch (log.topics[0]) {
        case SAFE_MODULE_EXECUTION_SUCCESS:
        case SAFE_MODULE_EXECUTION_FAILURE:
        case SAFE_EXECUTION_SUCCESS:
        case SAFE_EXECUTION_FAILURE:
        case SAFE_ETH_RECEIVED:
          accountsInvolved.add(log.address)
          break
        case ERC20_APPROVE:
        case ERC721_APPROVE:
        case ERC721_APPROVE_FOR_ALL:
        case ERC1155_APPROVE_FOR_ALL:
          if (log.topics.length < 2) {
            break
          }
          accountsInvolved.add(`0x${log.topics[1].slice(-40)}`)
          break
        case ERC20_TRANSFER:
        case ERC721_TRANSFER:
          if (log.topics.length < 3) {
            break
          }
          accountsInvolved.add(`0x${log.topics[1].slice(-40)}`)
          accountsInvolved.add(`0x${log.topics[2].slice(-40)}`)
          break
        case ERC1155_TRANSFER_SINGLE:
        case ERC1155_TRANSFER_BATCH:
          if (log.topics.length < 4) {
            break
          }
          accountsInvolved.add(`0x${log.topics[2].slice(-40)}`)
          accountsInvolved.add(`0x${log.topics[3].slice(-40)}`)
          break
      }
    })

    const eligibleAccounts = Array.from(accountsInvolved).filter((account) => accountExists(networkId, account))

    const messages = eligibleAccounts.map((account) => ({
      chainId: networkId,
      address: account,
      type: 'INCOMING_TOKEN',
      txHash: receipt.transactionHash
    }))

    await sendMessagesToQueue(config.aws.resources.sqs.COINSHIFT_CORE, messages)
  } catch (error) {
    logger.error(error)
    throw error
  }
}
