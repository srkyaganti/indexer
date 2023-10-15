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

const baseGetTxs = async (request: IGetTxsRequest, action: string, event: AppEvents, depthIndex: number): Promise<void> => {
  try {
    if (depthIndex > config.depthIndexStopLimit) {
      return;
    }
    logger.info(`Getting ${action} for ${request.address} on ${request.networkId} from ${request.startBlock} to ${request.endBlock}`)

    const { networkId, address, startBlock, endBlock } = request
    const response = await blockExplorerAccessor.call<IBlockExplorerResponse<ITxItem>>({
      networkId,
      address,
      startBlock,
      endBlock,
      module: 'account',
      action,
      sort: 'desc'
    })
    logger.info(`Got ${response.result.length} ${action} for ${request.address} on ${request.networkId} from ${request.startBlock} to ${request.endBlock}`)

    const items = response.result.map((item) => ({
      address: request.address,
      chainId: request.networkId,
      type: 'INCOMING_TOKEN',
      txHash: item.hash
    }))

    await sendMessagesToQueue(config.aws.resources.sqs.COINSHIFT_CORE, items)
    logger.info(`Sent ${items.length} ${action} for ${request.address} on ${request.networkId} from ${request.startBlock} to ${request.endBlock}`)

    if (depthIndex + 1 >= config.depthIndexStopLimit) {
      return;
    }

    if (items.length === 10_000) {
      // there might be more transactions
      const newEndBlock = parseInt(response.result[response.result.length - 1].blockNumber, 10)
      await publishAppEvent(event, {
        request: {
          networkId,
          address,
          startBlock,
          endBlock: newEndBlock
        },
        depthIndex: depthIndex + 1
      })
    }
  } catch (error) {
    logger.error(error)
    throw error
  }
}

interface IRequest {
  request: IGetTxsRequest
  depthIndex: number
}

export const getNormalTxs = async ({ request, depthIndex }: IRequest): Promise<void> => {
  await baseGetTxs(request, 'txlist', AppEvents.BLOCK_EXPLORER_NORMAL_TXS, depthIndex)
}

export const getInternalTxs = async ({ request, depthIndex }: IRequest): Promise<void> => {
  await baseGetTxs(request, 'txlistinternal', AppEvents.BLOCK_EXPLORER_INTERNAL_TXS, depthIndex)
}

export const getErc20Transfers = async ({ request, depthIndex }: IRequest): Promise<void> => {
  await baseGetTxs(request, 'tokentx', AppEvents.BLOCK_EXPLORER_ERC20_TRANSFERS, depthIndex)
}

export const getErc721Transfers = async ({ request, depthIndex }: IRequest): Promise<void> => {
  await baseGetTxs(request, 'tokennfttx', AppEvents.BLOCK_EXPLORER_ERC721_TRANSFERS, depthIndex)
}

export const getErc1155Transfers = async ({ request, depthIndex }: IRequest): Promise<void> => {
  await baseGetTxs(request, 'token1155tx', AppEvents.BLOCK_EXPLORER_ERC1155_TRANSFERS, depthIndex)
}
