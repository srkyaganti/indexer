import { type IAddress } from '../../interfaces/address'
import { httpClient } from '../../commons/http'
import { config } from '../../config'
import Web3 from 'web3'

const web3 = new Web3()
const URL = config.serviceConfig.COIN_GECKO.baseUrl

const platformNetwork: Record<string, string> = {
  ethereum: '1',
  optimism: '10',
  'binance-smart-chain': '56',
  'gnosis-safe': '100',
  'polygon-pos': '137',
  arbitrum: '42161',
  avalanche: '43114'
}

interface ICoinGeckoToken {
  id: string
  platforms: Record<string, string>
}

export const getTokens = async (): Promise<IAddress[]> => {
  const response = await httpClient.get(`${URL}/api/v3/coins/list`, {
    params: {
      include_platform: true,
      x_cg_pro_api_key: config.serviceConfig.COIN_GECKO.authConfig?.token ?? ''
    }
  })

  if (response.status !== 200) {
    throw new Error('Could not get tokens')
  }

  return (response.data as ICoinGeckoToken[])
    .map((token) => {
      return Object.entries(token.platforms ?? {})
        .map(([platform, address]) => {
          try {
            return {
              networkId: platformNetwork[platform],
              address: web3.utils.toChecksumAddress(address)
            }
          } catch (error) {
            return null
          }
        })
        .filter((address) => address !== null) as IAddress[]
    })
    .flat()
}
