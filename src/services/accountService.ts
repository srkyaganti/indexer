import * as coinshiftCoreAccessor from '../accessors/coinshiftCore'
import { groupBy } from 'lodash'
import Web3 from 'web3'
import {logger} from "../commons/logger";

const web3 = new Web3()
const accounts = new Map<string, string[]>()

const _hydrateAccounts = async (): Promise<void> => {
  const accountsFromDB = await coinshiftCoreAccessor.getAccounts()
  const networkAccounts = groupBy(accountsFromDB, 'networkId')
  for (const networkId in networkAccounts) {
    accounts.set(
        networkId,
        networkAccounts[networkId].map((account) => web3.utils.toChecksumAddress(account.address))
    )
  }
}

export const hydrateAccounts = async (): Promise<void> => {
  await _hydrateAccounts()
    setInterval(() => {
        _hydrateAccounts()
            .then(() => {
              logger.info('Account cache updated')
            })
            .catch((error) => {
              logger.error(error)
            })
    }, 300000); // 5 minutes, move to config
}

export const accountExists = (networkId: string, address: string): boolean => {
  return accounts.get(networkId)?.includes(web3.utils.toChecksumAddress(address)) ?? false
}
