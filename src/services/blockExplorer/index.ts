import blockExplorerAccessor from '../../accessors/blockExplorer'
import { sendMessagesToQueue } from '../../commons/aws/sqs'
import { config } from '../../config'
import { publishAppEvent } from '../../commons/eventService'
import { AppEvents } from '../../enums/events'
import { logger } from '../../commons/logger'

export interface IGetTxsRequest {
  networkId: string
  address: string
  startBlock: number
  endBlock: number
}

export interface IBlockExplorerResponse<T> {
  status: string
  message: string
  result: T[]
}

export interface ITxItem {
  hash: string
  blockNumber: string
}

const baseGetTxs = async (request: IGetTxsRequest, action: string, event: AppEvents): Promise<void> => {
  try {
    const response = await blockExplorerAccessor.call<IBlockExplorerResponse<ITxItem>>({
      networkId: request.networkId,
      address: request.address,
      startBlock: request.startBlock,
      endBlock: request.endBlock,
      module: 'account',
      action,
      sort: 'desc'
    })

    const items = response.result.map((item) => ({
      address: request.address,
      chainId: request.networkId,
      type: 'INCOMING_TOKEN',
      txHash: item.hash
    }))

    await sendMessagesToQueue(config.aws.resources.sqs.COINSHIFT_CORE, items)
    if (items.length === 10_000) {
      // there might be more transactions
      const endBlock = parseInt(response.result[response.result.length - 1].blockNumber, 10)
      await publishAppEvent(event, {
        networkId: request.networkId,
        address: request.address,
        startBlock: '0',
        endBlock
      })
    }
  } catch (error) {
    logger.error(error)
    throw error
  }
}

export const getNormalTxs = async (request: IGetTxsRequest): Promise<void> => {
  await baseGetTxs(request, 'txlist', AppEvents.BLOCK_EXPLORER_NORMAL_TXS)
}

export const getInternalTxs = async (request: IGetTxsRequest): Promise<void> => {
  await baseGetTxs(request, 'txlistinternal', AppEvents.BLOCK_EXPLORER_INTERNAL_TXS)
}

export const getErc20Transfers = async (request: IGetTxsRequest): Promise<void> => {
  await baseGetTxs(request, 'tokentx', AppEvents.BLOCK_EXPLORER_ERC20_TRANSFERS)
}

export const getErc721Transfers = async (request: IGetTxsRequest): Promise<void> => {
  await baseGetTxs(request, 'tokennfttx', AppEvents.BLOCK_EXPLORER_ERC721_TRANSFERS)
}

export const getErc1155Transfers = async (request: IGetTxsRequest): Promise<void> => {
  await baseGetTxs(request, 'token1155tx', AppEvents.BLOCK_EXPLORER_ERC1155_TRANSFERS)
}
