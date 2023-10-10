import Web3 from 'web3'
import Web3HttpProvider from 'web3-providers-http'
import { config } from '../../config'
import { publishAppEvent } from '../../commons/eventService'
import { AppEvents } from '../../enums/events'
import { ServiceNames } from '../../enums/services'
import { hydrateAccounts } from '../accountService'
// import {sendMessagesToQueue} from "../../commons/aws/sqs";

export const createIndexingRequest = async (networkId: string, address: string): Promise<void> => {
  const url = `${config.serviceConfig[ServiceNames.BLOCK_EXPLORER_GATEWAY].baseUrl}/api/v1/rpc/${networkId}`
  const web3Provider = new Web3HttpProvider(url, {
    providerOptions: {
      headers: {
        Authorization: config.serviceConfig[ServiceNames.BLOCK_EXPLORER_GATEWAY].authConfig?.token ?? ''
      }
    }
  })
  const web3 = new Web3(web3Provider)
  const blockNumber = (await web3.eth.getBlockNumber()).toString()

  await Promise.all([
    hydrateAccounts(),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_NORMAL_TXS, {
      networkId,
      address,
      startBlock: '0',
      endBlock: blockNumber
    }),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_INTERNAL_TXS, {
      networkId,
      address,
      startBlock: '0',
      endBlock: blockNumber
    }),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC20_TRANSFERS, {
      networkId,
      address,
      startBlock: '0',
      endBlock: blockNumber
    }),
    publishAppEvent(AppEvents.BLOCK_EXPLORER_ERC721_TRANSFERS, {
      networkId,
      address,
      startBlock: '0',
      endBlock: blockNumber
    }),
  ])
}
