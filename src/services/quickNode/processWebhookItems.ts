import { type ITransactionReceipt } from '../../interfaces/transactionReceipt'
import { addWebhookEvents, getWebhookEvent } from '../../repositories/webhookevents'
import { type IWebhookEvent } from '../../interfaces/webhookEvent'
import { batchPublishAppEvent } from '../../commons/eventService'
import { AppEvents } from '../../enums/events'
import { logger } from '../../commons/logger'
import { type ITransactionReceiptLog } from '../../interfaces/transactionLog'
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
import { tokenExists } from '../tokenService'
import { sendMessagesToQueue } from '../../commons/aws/sqs'
import { config } from '../../config'

interface IWebhookEventMinified {
  networkId: string
  transactionHash: string
}

const matchTransactionLog = (networkId: string, log: ITransactionReceiptLog): boolean => {
  switch (log.topics[0]) {
    case SAFE_MODULE_EXECUTION_SUCCESS:
    case SAFE_MODULE_EXECUTION_FAILURE:
    case SAFE_EXECUTION_SUCCESS:
    case SAFE_EXECUTION_FAILURE:
    case SAFE_ETH_RECEIVED:
      return accountExists(networkId, log.address)
    case ERC20_APPROVE:
      return tokenExists(networkId, log.address) && accountExists(networkId, `0x${log.topics[1].slice(-40)}`)
    case ERC20_TRANSFER:
      return (
        tokenExists(networkId, log.address) &&
        (accountExists(networkId, `0x${log.topics[1].slice(-40)}`) || accountExists(networkId, `0x${log.topics[2].slice(-40)}`))
      )
    case ERC721_TRANSFER:
      return accountExists(networkId, `0x${log.topics[1].slice(-40)}`) || accountExists(networkId, `0x${log.topics[2].slice(-40)}`)
    case ERC721_APPROVE:
    case ERC721_APPROVE_FOR_ALL:
      return accountExists(networkId, `0x${log.topics[1].slice(-40)}`)
    case ERC1155_TRANSFER_SINGLE:
    case ERC1155_TRANSFER_BATCH:
      return accountExists(networkId, `0x${log.topics[2].slice(-40)}`) || accountExists(networkId, `0x${log.topics[3].slice(-40)}`)
    case ERC1155_APPROVE_FOR_ALL:
      return accountExists(networkId, `0x${log.topics[1].slice(-40)}`)
    default:
      return false
  }
}

const filterWebhookRequests = (networkId: string, request: ITransactionReceipt[]): ITransactionReceipt[] => {
  return request.filter((item) => item.logs.some((log) => matchTransactionLog(networkId, log)))
}

export const consumeWebhookRequests = async (networkId: string, request: ITransactionReceipt[]): Promise<void> => {
  // TODO: only unnecessary fields in receipts

  logger.info(`Received ${request.length} webhook requests for network ${networkId}`)
  request = filterWebhookRequests(networkId, request)
  logger.info(`Only ${request.length} webhook requests are eligible for network ${networkId}`)

  if (request.length === 0) {
    logger.info(`No webhook requests are eligible for network ${networkId}. Skipping...`)
    return
  }

  const items: IWebhookEvent[] = request.map((receipt) => ({
    networkId,
    transactionHash: receipt.transactionHash,
    receipt
  }))

  // save to keyspace
  await addWebhookEvents(items)

  const eventItems: IWebhookEventMinified[] = items.map((item) => ({ networkId: item.networkId, transactionHash: item.transactionHash }))
  await batchPublishAppEvent(AppEvents.WEBHOOK_EVENTS, eventItems)
}

export const processWebhookItems = async (request: IWebhookEventMinified): Promise<void> => {
  const { networkId, transactionHash } = request

  // get from keyspace
  const event = await getWebhookEvent(networkId, transactionHash)

  const { receipt } = event

  logger.info({
    receipt
  })

  const accountsInvolved = new Set<string>()
  receipt.logs.forEach((log) => {
    switch (log.topics[0]) {
      case SAFE_MODULE_EXECUTION_SUCCESS:
      case SAFE_MODULE_EXECUTION_FAILURE:
      case SAFE_EXECUTION_SUCCESS:
      case SAFE_EXECUTION_FAILURE:
        accountsInvolved.add(log.address)
        break
      case ERC20_APPROVE:
        accountsInvolved.add(`0x${log.topics[1].slice(-40)}`)
        break
      case ERC20_TRANSFER:
        accountsInvolved.add(`0x${log.topics[1].slice(-40)}`)
        accountsInvolved.add(`0x${log.topics[2].slice(-40)}`)
        break
      case ERC721_TRANSFER:
        accountsInvolved.add(`0x${log.topics[1].slice(-40)}`)
        accountsInvolved.add(`0x${log.topics[2].slice(-40)}`)
        break
      case ERC721_APPROVE:
      case ERC721_APPROVE_FOR_ALL:
        accountsInvolved.add(`0x${log.topics[1].slice(-40)}`)
        break
      case ERC1155_TRANSFER_SINGLE:
      case ERC1155_TRANSFER_BATCH:
        accountsInvolved.add(`0x${log.topics[2].slice(-40)}`)
        accountsInvolved.add(`0x${log.topics[3].slice(-40)}`)
        break
      case ERC1155_APPROVE_FOR_ALL:
        accountsInvolved.add(`0x${log.topics[1].slice(-40)}`)
        break
    }
  })

  // const eligibleAccounts = Array.from(accountsInvolved).filter((account) => accountExists(networkId, account))
  const eligibleAccounts = Array.from(accountsInvolved)

  const messages = eligibleAccounts.map((account) => ({
    chainId: networkId,
    address: account,
    type: 'INCOMING_TOKEN',
    txHash: receipt.transactionHash
  }))

  await sendMessagesToQueue(config.aws.resources.sqs.COINSHIFT_CORE, messages)
}
