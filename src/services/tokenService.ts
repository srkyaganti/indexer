import * as accessor from '../accessors/coinGecko'
import { logger } from '../commons/logger'
import { groupBy } from 'lodash'
import Web3 from 'web3'

const web3 = new Web3()
const tokens = new Map<string, string[]>()

const loadTokens = async (): Promise<void> => {
  const tokenList = await accessor.getTokens()
  const networkTokens = groupBy(tokenList, 'networkId')
  for (const networkId in networkTokens) {
    tokens.set(
      networkId,
      networkTokens[networkId].map((token) => web3.utils.toChecksumAddress(token.address))
    )
  }
}

export const tokenExists = (networkId: string, address: string): boolean => {
  return tokens.get(networkId)?.includes(address) ?? false
}

export const initTokenCache = async (): Promise<void> => {
  await loadTokens()
  setInterval(() => {
    loadTokens()
      .then(() => {
        logger.info('Token cache updated')
      })
      .catch((error) => {
        logger.error(error)
      })
  }, 3_600_000) // 1 hour, move to config
}
