import { httpClient } from '../../commons/http'
import { config } from '../../config'
import { ServiceNames } from '../../enums/services'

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

const call = async <T>(request: IBlockExplorerRequest): Promise<T> => {
  const url = `${config.serviceConfig[ServiceNames.BLOCK_EXPLORER_GATEWAY].baseUrl}/api/v1/block-explorer/${request.networkId}`

  const response = await httpClient.get(url, {
    headers: {
      Authorization: config.serviceConfig[ServiceNames.BLOCK_EXPLORER_GATEWAY].authConfig?.token
    },
    params: {
      module: request.module,
      action: request.action,
      address: request.address,
      page: request.page,
      offset: request.offset,
      sort: request.sort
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
