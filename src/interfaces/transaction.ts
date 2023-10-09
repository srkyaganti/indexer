export interface ITransaction {
  chainId: string // hex string
  from: string
  hash: string
  input: string
  value: string // hex string
}
