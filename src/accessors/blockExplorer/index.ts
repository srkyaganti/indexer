import { httpClient } from '../../commons/http'
import { config } from '../../config'

export interface IBlockExplorerRequest {
  networkId: string
  address: string
  startBlock: number
  endBlock: number
  module: string
  action: string
  page?: number
  offset?: number
  sort?: string
}

const ETHERSCAN_URL = 'https://api.etherscan.io/v2/api'

const call = async <T>(request: IBlockExplorerRequest): Promise<T> => {
  const response = await httpClient.get(ETHERSCAN_URL, {
    params: {
      chainid: request.networkId,
      module: request.module,
      action: request.action,
      address: request.address,
      page: request.page,
      offset: request.offset,
      sort: request.sort,
      apikey: config.etherscanApiKey
    }
  })

  if (response.status !== 200) {
    throw new Error('Could not get active accounts')
  }

  return response.data as T
}

export default {
  call
}
