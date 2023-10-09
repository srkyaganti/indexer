import { httpClient } from '../../commons/http'
import { type IAddress } from '../../interfaces/address'
import { config } from '../../config'
import { ServiceNames } from '../../enums/services'

interface ICoinshiftCoreAccount {
  networkId: number
  accountAddress: string
}

interface ICoinshiftCoreAccountsResponse {
  data: ICoinshiftCoreAccount[]
}

export const getAccounts = async (): Promise<IAddress[]> => {
  const serviceConfig = config.serviceConfig[ServiceNames.COINSHIFT_CORE]
  const response = await httpClient.get(`${serviceConfig.baseUrl}/api/v1/accounts/admin`, {
    headers: {
      Authorization: serviceConfig.authConfig?.token
    }
  })

  if (response.status !== 200) {
    throw new Error('Could not get active accounts')
  }

  const { data } = response.data as ICoinshiftCoreAccountsResponse

  return data.map(({ networkId, accountAddress }) => ({
    networkId: networkId.toString(),
    address: accountAddress
  }))
}
