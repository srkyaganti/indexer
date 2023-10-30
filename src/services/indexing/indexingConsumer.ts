import Web3 from 'web3'
import Web3HttpProvider from 'web3-providers-http'
import { config } from '../../config'
import { publishAppEvent } from '../../commons/eventService'
import { AppEvents } from '../../enums/events'
import { ServiceNames } from '../../enums/services'
import { type IAddress } from '../../interfaces/address'

const TEN_MINUTES = 600000
const MAX_BLOCK_NUMBER = Number.MAX_SAFE_INTEGER.toString(10)

export const bulkCreateIndexingRequests = async (accounts: IAddress[]): Promise<void> => {
  await Promise.all(accounts.map(async account => { await createIndexingRequest(account.networkId, account.address); }))
}

export const createIndexingRequest = async (networkId: string, address: string): Promise<void> => {
  if (['4', '5'].includes(networkId.toString())) {
    return
  }

  const url = `${config.serviceConfig[ServiceNames.RPC_GATEWAY].baseUrl}/api/v1/rpc/${networkId}`
  const web3Provider = new Web3HttpProvider(url, {
    providerOptions: {
      headers: {
        Authorization: config.serviceConfig[ServiceNames.RPC_GATEWAY].authConfig?.token ?? ''
      }
    }
  })
  const web3 = new Web3(web3Provider)
  const blockNumber = (await web3.eth.getBlockNumber()).toString()

  const payload = {
    request: {
      networkId,
      address,
      startBlock: '0',
      endBlock: blockNumber
    },
    depthIndex: 0
  };

  const delayedPayload = {
    request: {
      networkId,
      address,
      startBlock: blockNumber,
      endBlock: MAX_BLOCK_NUMBER
    },
    depthIndex: 0
  }

  await Promise.all([
    // instant sync
    publishAppEvent(AppEvents.BLOCK_EXPLORER_NORMAL_TXS, payload),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_INTERNAL_TXS, payload),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC20_TRANSFERS, payload),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC721_TRANSFERS, payload),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC1155_TRANSFERS, payload),

    // 10 minutes sync
    publishAppEvent(AppEvents.BLOCK_EXPLORER_NORMAL_TXS, delayedPayload, TEN_MINUTES),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_INTERNAL_TXS, delayedPayload, TEN_MINUTES),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC20_TRANSFERS, delayedPayload, TEN_MINUTES),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC721_TRANSFERS, delayedPayload, TEN_MINUTES),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC1155_TRANSFERS, delayedPayload, TEN_MINUTES),
  ])
}
