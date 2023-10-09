import * as coinshiftCoreAccessor from '../accessors/coinshiftCore'
import { groupBy } from 'lodash'
import Web3 from 'web3'

const web3 = new Web3()
const accounts = new Map<string, string[]>()

export const hydrateAccounts = async (): Promise<void> => {
  const accountsFromDB = await coinshiftCoreAccessor.getAccounts()
  const networkAccounts = groupBy(accountsFromDB, 'networkId')
  for (const networkId in networkAccounts) {
    accounts.set(
      networkId,
      networkAccounts[networkId].map((account) => web3.utils.toChecksumAddress(account.address))
    )
  }
}

export const accountExists = (networkId: string, address: string): boolean => {
  return accounts.get(networkId)?.includes(address) ?? false
}
